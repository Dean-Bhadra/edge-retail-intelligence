import os
import shutil
import subprocess
import signal
from pathlib import Path
from fastapi import APIRouter, UploadFile, File, HTTPException, Form
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime
from app.core.database import db_session

router = APIRouter(prefix="/api/vision", tags=["Vision"])

VIDEOS_DIR = Path("data/videos")
VIDEOS_DIR.mkdir(parents=True, exist_ok=True)

# Global state to track the CV subprocess
cv_process = None

class VideoMetadata(BaseModel):
    filename: str
    size: int
    category: str
    created_at: str

class StartVisionRequest(BaseModel):
    source: str
    category: Optional[str] = None
    fps: Optional[int] = 30

@router.post("/videos")
async def upload_video(
    file: UploadFile = File(...),
    category: str = Form("general")
):
    if not file.filename.lower().endswith((".mp4", ".avi", ".mov")):
        raise HTTPException(status_code=400, detail="Invalid video format")
    
    safe_filename = file.filename.replace("/", "").replace("\\", "")
    file_path = VIDEOS_DIR / safe_filename
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    return {
        "filename": safe_filename,
        "category": category,
        "size": os.path.getsize(file_path)
    }

@router.get("/videos", response_model=List[VideoMetadata])
def list_videos():
    videos = []
    for file_path in VIDEOS_DIR.glob("*"):
        if file_path.is_file() and file_path.suffix.lower() in [".mp4", ".avi", ".mov"]:
            stats = file_path.stat()
            videos.append(VideoMetadata(
                filename=file_path.name,
                size=stats.st_size,
                category="general", # Could be extracted from metadata file or DB if we used one
                created_at=datetime.fromtimestamp(stats.st_ctime).isoformat()
            ))
    return videos

@router.delete("/videos/{filename}")
def delete_video(filename: str):
    safe_filename = filename.replace("/", "").replace("\\", "")
    file_path = VIDEOS_DIR / safe_filename
    if file_path.exists():
        file_path.unlink()
        return {"status": "ok"}
    raise HTTPException(status_code=404, detail="Video not found")

@router.post("/start")
def start_vision(req: StartVisionRequest):
    global cv_process
    
    if cv_process is not None and cv_process.poll() is None:
        return {"status": "running", "message": "Vision process already running"}
        
    # Prevent concurrent simulator running if it exists in edge_runtime
    # Assuming the frontend handles stopping simulator via another route if needed
    
    import sys
    
    source = req.source
    if not source.isdigit() and not source.startswith(("rtsp://", "http://", "https://")):
        safe_filename = source.replace("/", "").replace("\\", "")
        file_path = VIDEOS_DIR / safe_filename
        if file_path.exists():
            source = str(file_path.absolute())
            
    cmd = [sys.executable, "-m", "cv.runner", "--source", source]
    if req.fps:
        cmd.extend(["--fps", str(req.fps)])
        
    cv_process = subprocess.Popen(cmd)
    
    return {"status": "started", "source": req.source}

@router.post("/stop")
def stop_vision():
    global cv_process
    if cv_process is not None and cv_process.poll() is None:
        cv_process.send_signal(signal.SIGTERM)
        try:
            cv_process.wait(timeout=5)
        except subprocess.TimeoutExpired:
            cv_process.kill()
        cv_process = None
        return {"status": "stopped"}
    return {"status": "not_running"}

@router.get("/status")
def get_status():
    global cv_process
    running = cv_process is not None and cv_process.poll() is None
    return {"running": running}

from app.api.ws import manager

class CVTelemetry(BaseModel):
    fps: float
    people_detected: int
    tracked_count: int
    active_zone: Optional[str] = None
    processing_state: str
    events_generated: int

@router.post("/telemetry")
def submit_telemetry(payload: CVTelemetry):
    manager.broadcast_from_thread({"type": "cv_telemetry", "data": payload.model_dump()})
    return {"status": "ok"}

@router.post("/reset")
def reset_demo():
    """
    Resets analytics, events, and alerts. Leaves products, inventory, config alone.
    """
    with db_session() as conn:
        conn.execute("DELETE FROM events")
        conn.execute("DELETE FROM movement_positions")
        conn.execute("DELETE FROM occupancy_snapshots")
        conn.execute("DELETE FROM alerts")
        # Sales events might be part of the demo, but let's clear them too for a clean slate
        conn.execute("DELETE FROM sales_events")
        conn.execute("DELETE FROM zone_analytics") # if exists
        
    return {"status": "ok", "message": "Demo data reset successfully"}
