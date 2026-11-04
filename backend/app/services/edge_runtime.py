from __future__ import annotations

import logging
import threading
import time
from typing import Any

from app.api.ws import manager
from app.core.config import settings
from app.core.database import db_session
from app.services.runtime_state import runtime_state
from app.services.stock_service import create_event

logger = logging.getLogger(__name__)
_stop = threading.Event()
_thread: threading.Thread | None = None


def _source(value: str):
    return int(value) if value.isdigit() else value


def _processing_size(w: int, h: int) -> tuple[int, int]:
    scale = min(1.0, settings.processing_max_dimension / max(w, h))
    pw = max(2, int(round(w * scale)) // 2 * 2)
    ph = max(2, int(round(h * scale)) // 2 * 2)
    return pw, ph


def _persist(
    line_events: list[dict[str, Any]],
    queue_stats: dict[str, Any] | None,
    tracks: list[dict[str, Any]],
    stats: dict[str, Any],
    frame_index: int,
    last_occupancy_log: float,
) -> float:
    with db_session() as conn:
        for event in line_events:
            create_event(
                conn,
                event_type=event["event_type"],
                zone_id=None,
                product_id=None,
                value=None,
                metadata={"track_id": event["track_id"], "x": event["x"], "y": event["y"], "source": "edge_cv"},
            )
        if frame_index % max(1, settings.position_log_every_frames) == 0:
            now = time.time()
            for track in tracks:
                x1, y1, x2, y2 = track["bbox"]
                conn.execute(
                    "INSERT INTO movement_positions (anonymous_track_id, x, y, timestamp) VALUES (?, ?, ?, ?)",
                    (track["id"], (x1 + x2) / 2.0, (y1 + y2) / 2.0, time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(now))),
                )

        if time.time() - last_occupancy_log >= settings.occupancy_log_interval_seconds:
            conn.execute(
                "INSERT INTO occupancy_snapshots (occupancy, total_entries, total_exits, timestamp) VALUES (?, ?, ?, ?)",
                (stats["occupancy"], stats["entries"], stats["exits"], time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())),
            )
            last_occupancy_log = time.time()

        if queue_stats is not None:
            create_event(
                conn,
                event_type="queue_count",
                zone_id=None,
                product_id=None,
                value=float(queue_stats["queue_length"]),
                metadata=queue_stats,
            )

    return last_occupancy_log


def _run() -> None:
    # Heavy computer-vision dependencies are loaded only when the pipeline is enabled.
    import cv2
    from edge.counter import LineCounter
    from edge.detector import PersonDetector
    from edge.heatmap import HeatmapGenerator
    from edge.queue_predictor import QueuePredictor
    from edge.tracker import Tracker

    runtime_state.pipeline_running = True
    runtime_state.pipeline_error = None
    cap = cv2.VideoCapture(_source(settings.camera_source))
    if not cap.isOpened():
        runtime_state.pipeline_error = f"Unable to open source: {settings.camera_source}"
        runtime_state.pipeline_running = False
        logger.error(runtime_state.pipeline_error)
        return

    try:
        fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
        ok, frame = cap.read()
        if not ok:
            raise RuntimeError("Unable to read first camera frame")
        native_h, native_w = frame.shape[:2]
        width, height = _processing_size(native_w, native_h)
        line_start = (settings.line_start_x * width, settings.line_start_y * height)
        line_end = (settings.line_end_x * width, settings.line_end_y * height)
        margin = settings.line_margin_fraction * min(width, height)
        queue_roi = (settings.queue_x1 * width, settings.queue_y1 * height,
                     settings.queue_x2 * width, settings.queue_y2 * height)

        detector = PersonDetector(
            model_path=str(settings.model_path),
            conf_threshold=settings.confidence_threshold,
            iou_threshold=settings.iou_threshold,
            imgsz=settings.inference_size,
            device="cpu",
            person_class_id=0,
        )
        tracker = Tracker(
            max_age=90,
            min_hits=3,
            iou_threshold=0.3,
            max_missed_for_display=4,
            reacquire_window=10,
            reacquire_iou_ratio=0.5,
        )
        counter = LineCounter(line_start, line_end, margin)
        queue_predictor = QueuePredictor(
            queue_roi,
            settings.queue_arrival_window,
            settings.queue_service_window,
            settings.queue_min_service_rate,
        ) if settings.queue_enabled else None
        heatmap = HeatmapGenerator(width, height, 25, 15, 0.0)

        frame_index = 0
        last_occupancy_log = 0.0
        while not _stop.is_set():
            if frame is None:
                ok, frame = cap.read()
                if not ok:
                    # Recorded files loop for demonstration; RTSP/camera failure stops.
                    source = _source(settings.camera_source)
                    if isinstance(source, str) and not source.startswith(("rtsp://", "http://", "https://")):
                        cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
                        ok, frame = cap.read()
                    if not ok:
                        raise RuntimeError("Camera/video source ended")
            frame_index += 1
            working = cv2.resize(frame, (width, height))
            frame = None

            if frame_index % max(1, settings.frame_skip) != 0:
                continue

            detections = detector.detect(working)
            tracks = tracker.update(detections)
            centroids = [((t["bbox"][0] + t["bbox"][2]) / 2,
                          (t["bbox"][1] + t["bbox"][3]) / 2) for t in tracks]
            heatmap.update(centroids)
            line_events = counter.update(tracks)
            queue_stats = queue_predictor.update(tracks, frame_index / fps) if queue_predictor else None
            stats = counter.get_stats()
            last_occupancy_log = _persist(
                line_events, queue_stats, tracks, stats, frame_index, last_occupancy_log
            )

            runtime_state.latest = {
                "customers_present": len(tracks),
                "entries": stats["entries"],
                "exits": stats["exits"],
                "occupancy": stats["occupancy"],
                "active_tracks": len(tracks),
                "queue": queue_stats,
                "timestamp": time.time(),
            }
            manager.broadcast_from_thread({"type": "analytics", "data": runtime_state.latest})

    except Exception as exc:
        runtime_state.pipeline_error = str(exc)
        logger.exception("Edge pipeline stopped")
    finally:
        cap.release()
        runtime_state.pipeline_running = False


def start_pipeline() -> None:
    global _thread
    if runtime_state.pipeline_running:
        return
    _stop.clear()
    _thread = threading.Thread(target=_run, name="retailsense-edge", daemon=True)
    _thread.start()


def stop_pipeline() -> None:
    _stop.set()
    if _thread and _thread.is_alive():
        _thread.join(timeout=5)
    runtime_state.pipeline_running = False
