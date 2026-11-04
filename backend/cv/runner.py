import cv2
import time
import argparse
import logging
import threading
import numpy as np
from http.server import BaseHTTPRequestHandler, HTTPServer
from socketserver import ThreadingMixIn
from queue import Queue

from cv.event_adapter import EventAdapter
from edge.detector import PersonDetector
from edge.tracker import Tracker
from edge.counter import LineCounter
from edge.heatmap import HeatmapGenerator
from edge.queue_predictor import QueuePredictor

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("cv_runner")

# Global queue for MJPEG frames
frame_queue = Queue(maxsize=2)

class ThreadedHTTPServer(ThreadingMixIn, HTTPServer):
    pass

class MJPEGHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path.startswith('/stream'):
            self.send_response(200)
            self.send_header('Content-type', 'multipart/x-mixed-replace; boundary=--jpgboundary')
            self.end_headers()
            while True:
                try:
                    import queue
                    try:
                        frame = frame_queue.get(timeout=2.0)
                        print("Got frame from queue", flush=True)
                    except queue.Empty:
                        print("Queue empty timeout", flush=True)
                        continue
                        
                    ret, jpeg = cv2.imencode('.jpg', frame)
                    if not ret:
                        print("imencode failed", flush=True)
                        continue
                    self.wfile.write(b'--jpgboundary\r\n')
                    self.send_header('Content-type', 'image/jpeg')
                    self.send_header('Content-length', str(len(jpeg.tobytes())))
                    self.end_headers()
                    self.wfile.write(jpeg.tobytes())
                    self.wfile.write(b'\r\n')
                    print("Sent frame to browser", flush=True)
                except Exception as e:
                    print(f"Exception in MJPEG loop: {e}", flush=True)
                    break
        else:
            self.send_response(404)
            self.end_headers()

def start_mjpeg_server(port=8001):
    server = ThreadedHTTPServer(('0.0.0.0', port), MJPEGHandler)
    t = threading.Thread(target=server.serve_forever, daemon=True)
    t.start()
    logger.info(f"MJPEG server started on port {port}")
    return server

def _processing_size(w: int, h: int, max_dim: int) -> tuple[int, int]:
    scale = min(1.0, max_dim / max(w, h))
    pw = max(2, int(round(w * scale)) // 2 * 2)
    ph = max(2, int(round(h * scale)) // 2 * 2)
    return pw, ph

def run(source_val: str, fps_override: int = None):
    adapter = EventAdapter()
    config = adapter.get_config()
    
    if not config:
        logger.error("Failed to load config from backend. Exiting.")
        return

    # Extract configs
    processing_max_dimension = config.get("processing_max_dimension", 640)
    conf_threshold = config.get("confidence_threshold", 0.3)
    iou_threshold = config.get("iou_threshold", 0.45)
    model_path = config.get("model_path", "models/yolov8n.pt")
    inference_size = config.get("inference_size", 640)
    frame_skip = config.get("frame_skip", 2)
    
    # Counter settings
    line_start_x = config.get("line_start_x", 0.1)
    line_start_y = config.get("line_start_y", 0.5)
    line_end_x = config.get("line_end_x", 0.9)
    line_end_y = config.get("line_end_y", 0.5)
    line_margin_fraction = config.get("line_margin_fraction", 0.1)
    
    position_log_every_frames = config.get("position_log_every_frames", 30)

    # Initialize video capture
    source = int(source_val) if source_val.isdigit() else source_val
    cap = cv2.VideoCapture(source)
    if not cap.isOpened():
        logger.error(f"Failed to open source {source}")
        return

    fps_native = cap.get(cv2.CAP_PROP_FPS) or 30.0
    fps = float(fps_override) if fps_override else fps_native
        
    ok, frame = cap.read()
    if not ok:
        logger.error("Failed to read initial frame")
        return

    native_h, native_w = frame.shape[:2]
    width, height = _processing_size(native_w, native_h, processing_max_dimension)
    
    # Zones Setup
    all_zones = adapter.get_zones()
    dwell_zones = []
    zone_polygons = {}
    
    # Queue Settings defaults
    queue_enabled = config.get("queue_enabled", True)
    queue_x1, queue_y1, queue_x2, queue_y2 = 0.2, 0.2, 0.8, 0.8
    
    for z in all_zones:
        if z.get("zone_type") == "dwell":
            dwell_zones.append(z)
            coords = z.get("roi_coordinates")
            if isinstance(coords, list) and len(coords) >= 3:
                pts = np.array([[int(p[0] * width), int(p[1] * height)] for p in coords], np.int32)
                pts = pts.reshape((-1, 1, 2))
                zone_polygons[z["zone_id"]] = pts
        elif z.get("zone_type") == "checkout":
            coords = z.get("roi_coordinates")
            if isinstance(coords, list) and len(coords) >= 4:
                # bounding box fallback for old ROI format
                pass

    # Initialize edge components
    detector = PersonDetector(
        model_path=model_path,
        conf_threshold=conf_threshold,
        iou_threshold=iou_threshold,
        imgsz=inference_size,
        device="cpu",
        person_class_id=0,
    )
    
    tracker = Tracker(
        max_age=90, min_hits=3, iou_threshold=0.3,
        max_missed_for_display=4, reacquire_window=10, reacquire_iou_ratio=0.5
    )
    
    line_start = (line_start_x * width, line_start_y * height)
    line_end = (line_end_x * width, line_end_y * height)
    margin = line_margin_fraction * min(width, height)
    counter = LineCounter(line_start, line_end, margin)
    
    queue_roi = (queue_x1 * width, queue_y1 * height, queue_x2 * width, queue_y2 * height)
    queue_predictor = QueuePredictor(
        queue_roi,
        config.get("queue_arrival_window", 300),
        config.get("queue_service_window", 300),
        config.get("queue_min_service_rate", 0.05),
    ) if queue_enabled else None
    
    heatmap = HeatmapGenerator(width, height, 25, 15, 0.0)

    frame_index = 0
    events_generated = 0
    last_queue_log = time.time()
    last_telemetry_time = time.time()
    
    start_time = time.time()
    
    # Dwell Tracking State
    # dict mapping track_id -> {"zone_id": id, "start_time": time.time(), "zone_name": str}
    dwell_state = {}
    
    start_mjpeg_server(8001)

    while True:
        loop_start = time.time()
        
        if frame is None:
            ok, frame = cap.read()
            if not ok:
                if isinstance(source, str) and not source.startswith(("rtsp://", "http://", "https://")):
                    # End of sample video: finish
                    logger.info("End of video. Cleaning up dwells.")
                    now = time.time()
                    for tid, dstate in dwell_state.items():
                        duration = now - dstate["start_time"]
                        if duration >= 1.0:
                            adapter.send_event("dwell", metadata={"track_id": str(tid), "duration_seconds": duration}, value=duration)
                            events_generated += 1
                    break
                else:
                    break
                    
        frame_index += 1
        working = cv2.resize(frame, (width, height))
        display_frame = working.copy()
        frame = None
        
        if frame_index % max(1, frame_skip) == 0:
            detections = detector.detect(working)
            tracks = tracker.update(detections)
            centroids = [((t["bbox"][0] + t["bbox"][2]) / 2, (t["bbox"][1] + t["bbox"][3]) / 2) for t in tracks]
            heatmap.update(centroids)
            line_events = counter.update(tracks)
            
            queue_stats = queue_predictor.update(tracks, frame_index / fps) if queue_predictor else None
            
            # Send counter events (Entry/Exit)
            for event in line_events:
                adapter.send_event(
                    event_type=event["event_type"],
                    metadata={"track_id": event["track_id"], "x": event["x"], "y": event["y"], "source": "pc_cv"}
                )
                events_generated += 1
            
            # Send position events
            if frame_index % max(1, position_log_every_frames) == 0:
                positions = []
                for track in tracks:
                    x1, y1, x2, y2 = track["bbox"]
                    positions.append({
                        "anonymous_track_id": int(track["id"]),
                        "x": float((x1 + x2) / 2.0),
                        "y": float((y1 + y2) / 2.0),
                    })
                adapter.send_positions(positions)
                
            # Dwell Logic
            active_track_ids = set()
            now = time.time()
            active_zone_name = None
            
            for track in tracks:
                tid = track["id"]
                active_track_ids.add(tid)
                cx = (track["bbox"][0] + track["bbox"][2]) / 2.0
                cy = (track["bbox"][1] + track["bbox"][3]) / 2.0
                
                # Find which zone centroid is in
                current_zone_id = None
                current_zone_name = None
                for z in dwell_zones:
                    zid = z["zone_id"]
                    poly = zone_polygons.get(zid)
                    if poly is not None:
                        if cv2.pointPolygonTest(poly, (float(cx), float(cy)), False) >= 0:
                            current_zone_id = zid
                            current_zone_name = z["zone_name"]
                            active_zone_name = current_zone_name
                            break
                            
                track["current_zone_name"] = current_zone_name
                
                # State transition
                prev_state = dwell_state.get(tid)
                
                if current_zone_id:
                    if prev_state is None:
                        dwell_state[tid] = {"zone_id": current_zone_id, "start_time": now, "zone_name": current_zone_name}
                    elif prev_state["zone_id"] != current_zone_id:
                        # Left previous zone, entered new one
                        duration = now - prev_state["start_time"]
                        if duration >= 1.0:
                            adapter.send_event("dwell", metadata={"track_id": str(tid), "duration_seconds": duration}, value=duration)
                            events_generated += 1
                        dwell_state[tid] = {"zone_id": current_zone_id, "start_time": now, "zone_name": current_zone_name}
                else:
                    # Not in any zone
                    if prev_state is not None:
                        duration = now - prev_state["start_time"]
                        if duration >= 1.0:
                            adapter.send_event("dwell", metadata={"track_id": str(tid), "duration_seconds": duration}, value=duration)
                            events_generated += 1
                        del dwell_state[tid]
            
            # Handle tracks completely lost
            lost_tids = list(set(dwell_state.keys()) - active_track_ids)
            for tid in lost_tids:
                # Check if tracker actually dropped it (age > max_missed)
                # Or we can just check if time_since_update > some limit
                # Simplest: if not in tracks this frame, don't close immediately. 
                # Wait, tracker.py drops tracks after max_age frames.
                pass 
                
            # A more accurate way: check tracker.trackers list
            all_tracker_ids = set(t.id for t in tracker.trackers)
            truly_lost_tids = list(set(dwell_state.keys()) - all_tracker_ids)
            for tid in truly_lost_tids:
                prev_state = dwell_state[tid]
                duration = now - prev_state["start_time"]
                if duration >= 1.0:
                    adapter.send_event("dwell", metadata={"track_id": str(tid), "duration_seconds": duration}, value=duration)
                    events_generated += 1
                del dwell_state[tid]
                
            # Send queue stats (1Hz)
            if queue_stats and now - last_queue_log >= 1.0:
                adapter.send_event(
                    event_type="queue_count",
                    value=float(queue_stats["queue_length"]),
                    metadata=queue_stats
                )
                events_generated += 1
                last_queue_log = now
                
            # Send Telemetry (1Hz)
            if now - last_telemetry_time >= 1.0:
                calc_fps = frame_index / (now - start_time) if (now - start_time) > 0 else 0
                payload = {
                    "fps": round(calc_fps, 1),
                    "people_detected": len(detections),
                    "tracked_count": len(tracks),
                    "active_zone": active_zone_name,
                    "processing_state": "running",
                    "events_generated": events_generated
                }
                adapter.send_telemetry(payload)
                last_telemetry_time = now

            # Draw annotations
            cv2.line(display_frame, (int(line_start[0]), int(line_start[1])), (int(line_end[0]), int(line_end[1])), (255, 0, 0), 2)
            cv2.rectangle(display_frame, (int(queue_roi[0]), int(queue_roi[1])), (int(queue_roi[2]), int(queue_roi[3])), (0, 255, 255), 2)
            
            for z in dwell_zones:
                poly = zone_polygons.get(z["zone_id"])
                if poly is not None:
                    cv2.polylines(display_frame, [poly], True, (255, 100, 0), 2)
            
            for track in tracks:
                x1, y1, x2, y2 = map(int, track["bbox"])
                cv2.rectangle(display_frame, (x1, y1), (x2, y2), (0, 255, 0), 2)
                label = f"Person #{track['id']}"
                if track.get("current_zone_name"):
                    label += f" | {track['current_zone_name']}"
                cv2.putText(display_frame, label, (x1, y1 - 10), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 2)

            if not frame_queue.full():
                frame_queue.put(display_frame)
            else:
                try:
                    frame_queue.get_nowait()
                    frame_queue.put(display_frame)
                except:
                    pass
            
        # Optional sleep to roughly match target FPS
        elapsed = time.time() - loop_start
        sleep_time = max(0, (1.0 / fps) - elapsed)
        time.sleep(sleep_time)

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", required=True)
    parser.add_argument("--fps", type=int, default=30)
    args = parser.parse_args()
    
    try:
        run(args.source, args.fps)
    except KeyboardInterrupt:
        logger.info("CV Runner stopped")
