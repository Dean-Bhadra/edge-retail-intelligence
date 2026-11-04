# RetailSense PC CV Testing Guide

This guide explains how to test the RetailSense Computer Vision pipeline using a PC webcam or sample video file, acting as a stand-in for the future Raspberry Pi hardware.

## Architecture
The PC testing architecture is designed to mimic the exact event-driven contract of the final edge device:
1. **Source**: Local Webcam or MP4 video.
2. **PC CV Runner**: A detached Python process (`cv/runner.py`) using the existing `edge` components (Detector, Tracker, Counter).
3. **Event Adapter**: The runner emits HTTP POSTs (`/api/events`) directly to FastAPI.
4. **FastAPI & WebSocket**: The backend updates SQLite and broadcasts state to the React Dashboard.

The React frontend NEVER derives analytics from the video stream directly. The video shown in the "Live Vision" tab is purely for visual debugging and is sourced via an MJPEG stream (`http://localhost:8001/stream`) from the `cv/runner.py` process.

## Getting Started

### 1. Uploading a Sample Video
1. Open the **Live Vision** page in the RetailSense Dashboard.
2. Select the **Sample Video** input source.
3. Click **Upload** to add a `.mp4`, `.avi`, or `.mov` file to your local library. (Files are stored securely in `backend/data/videos/`).

### 2. Running Analysis
- Choose your input source (**Webcam** or **Video**).
- Click **Start Analysis**. 
- The backend will spawn the CV runner in the background. You will see annotated video (bounding boxes, queues, lines) appear in the video player.
- Ensure your YOLO model (`models/yolov8n.pt`) is present and configured.

### 3. Simulator Mode
- RetailSense also includes an **Event Simulator** that randomly generates traffic.
- Only run one active CV source at a time (e.g., stop the video before starting the simulator) to prevent duplicate telemetry.

### 4. Resetting a Demo Session
Use the **Reset Demo Session** button at the top of the Live Vision page to clear all temporary telemetry (`events`, `alerts`, `occupancy`, `positions`) without deleting your permanent products, zones, or configuration.

## Transitioning to Raspberry Pi
When the Raspberry Pi is available:
1. The `cv/runner.py` and `cv/event_adapter.py` scripts will be deployed to the Pi.
2. The Pi will execute `cv/runner.py --source 0` on boot.
3. The Pi's `EventAdapter` will be configured to point to the local network IP of the store server (e.g., `http://192.168.1.100:8000/api`).
4. The PC Live Vision video stream will no longer be necessary, as edge computing ensures video frames never leave the device.
