from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

try:
    from dotenv import load_dotenv
except ImportError:  # pragma: no cover
    load_dotenv = None

if load_dotenv:
    load_dotenv()

ROOT_DIR = Path(__file__).resolve().parents[2]


def env_bool(name: str, default: bool = False) -> bool:
    value = os.getenv(name)
    return default if value is None else value.strip().lower() in {"1", "true", "yes", "on"}


@dataclass
class Settings:
    app_name: str = os.getenv("RETAILSENSE_APP_NAME", "RetailSense")
    environment: str = os.getenv("RETAILSENSE_ENV", "local")
    host: str = os.getenv("RETAILSENSE_HOST", "0.0.0.0")
    port: int = int(os.getenv("RETAILSENSE_PORT", "8000"))
    log_level: str = os.getenv("RETAILSENSE_LOG_LEVEL", "INFO")
    db_path: Path = Path(os.getenv("RETAILSENSE_DB_PATH", str(ROOT_DIR / "database" / "retailsense.db")))
    model_path: Path = Path(os.getenv("RETAILSENSE_MODEL_PATH", str(ROOT_DIR / "models" / "yolov8n.pt")))
    camera_enabled: bool = env_bool("RETAILSENSE_CAMERA_ENABLED", False)
    camera_source: str = os.getenv("RETAILSENSE_CAMERA_SOURCE", "0")
    display_window: bool = env_bool("RETAILSENSE_DISPLAY_WINDOW", False)
    confidence_threshold: float = float(os.getenv("RETAILSENSE_CONFIDENCE", "0.30"))
    iou_threshold: float = float(os.getenv("RETAILSENSE_IOU", "0.45"))
    inference_size: int = int(os.getenv("RETAILSENSE_INFERENCE_SIZE", "320"))
    frame_skip: int = int(os.getenv("RETAILSENSE_FRAME_SKIP", "2"))
    processing_max_dimension: int = int(os.getenv("RETAILSENSE_MAX_DIM", "640"))
    line_start_x: float = float(os.getenv("RETAILSENSE_LINE_X1", "0.0"))
    line_start_y: float = float(os.getenv("RETAILSENSE_LINE_Y1", "0.5"))
    line_end_x: float = float(os.getenv("RETAILSENSE_LINE_X2", "1.0"))
    line_end_y: float = float(os.getenv("RETAILSENSE_LINE_Y2", "0.5"))
    line_margin_fraction: float = float(os.getenv("RETAILSENSE_LINE_MARGIN", "0.015"))
    queue_enabled: bool = env_bool("RETAILSENSE_QUEUE_ENABLED", True)
    queue_x1: float = float(os.getenv("RETAILSENSE_QUEUE_X1", "0.0"))
    queue_y1: float = float(os.getenv("RETAILSENSE_QUEUE_Y1", "0.0"))
    queue_x2: float = float(os.getenv("RETAILSENSE_QUEUE_X2", "0.35"))
    queue_y2: float = float(os.getenv("RETAILSENSE_QUEUE_Y2", "1.0"))
    queue_arrival_window: float = float(os.getenv("RETAILSENSE_QUEUE_ARRIVAL_WINDOW", "60"))
    queue_service_window: float = float(os.getenv("RETAILSENSE_QUEUE_SERVICE_WINDOW", "60"))
    queue_min_service_rate: float = float(os.getenv("RETAILSENSE_QUEUE_MIN_SERVICE_RATE", str(1 / 300)))
    theft_review_window_seconds: int = int(os.getenv("RETAILSENSE_THEFT_WINDOW", "60"))
    position_log_every_frames: int = int(os.getenv("RETAILSENSE_POSITION_LOG_FRAMES", "5"))
    occupancy_log_interval_seconds: float = float(os.getenv("RETAILSENSE_OCCUPANCY_LOG_INTERVAL", "10"))
    alert_webhook_url: str = os.getenv("RETAILSENSE_ALERT_WEBHOOK_URL", "")
    webhook_timeout_seconds: float = float(os.getenv("RETAILSENSE_WEBHOOK_TIMEOUT", "3.0"))


settings = Settings()
