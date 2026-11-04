<p align="center">
  <img src="frontend/public/favicon.png" width="80" alt="RetailSense Logo"/>
</p>

<h1 align="center">🛒 RetailSense</h1>

<p align="center">
  <b>AI-Powered Smart Retail Shelf Monitoring & Analytics System</b><br/>
  Real-time inventory tracking using Computer Vision, IoT sensors, and Edge AI
</p>

<p align="center">
  <img src="https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI"/>
  <img src="https://img.shields.io/badge/React_19-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React"/>
  <img src="https://img.shields.io/badge/YOLOv8-FF6F00?style=for-the-badge&logo=pytorch&logoColor=white" alt="YOLO"/>
  <img src="https://img.shields.io/badge/ESP32-E7352C?style=for-the-badge&logo=espressif&logoColor=white" alt="ESP32"/>
  <img src="https://img.shields.io/badge/Raspberry_Pi-A22846?style=for-the-badge&logo=raspberrypi&logoColor=white" alt="Raspberry Pi"/>
  <img src="https://img.shields.io/badge/SQLite-003B57?style=for-the-badge&logo=sqlite&logoColor=white" alt="SQLite"/>
</p>

---

## 🎯 Problem Statement

Retail stores lose **billions annually** due to:
- **Out-of-stock shelves** — customers walk away when products aren't available
- **Inventory blind spots** — manual shelf audits are slow, infrequent, and error-prone
- **Shrinkage & theft** — hard to detect without constant monitoring
- **Long checkout queues** — leads to customer frustration and abandoned carts

**RetailSense** solves this by combining **ultrasonic IoT sensors**, **computer vision**, and a **real-time analytics dashboard** into a single edge-first system that runs entirely on local hardware — no cloud dependency.

---

## ✨ Key Features

| Feature | Description |
|---|---|
| 📡 **Real-Time Shelf Monitoring** | 4× ultrasonic sensors (ESP32) detect stock levels with centimeter precision, streaming data via serial to Raspberry Pi |
| 👁️ **Computer Vision Pipeline** | YOLOv8 object detection for people counting, queue monitoring, and shelf occupancy analysis |
| 📊 **Live Dashboard** | React 19 dashboard with WebSocket-powered real-time updates — inventory, alerts, analytics, floorplan heatmaps |
| 🏬 **Zone Management** | Configurable store zones (entry, exit, checkout, shelf, dwell) with custom ROI coordinates |
| 🔔 **Smart Alerts** | Automatic low-stock warnings, theft flags, queue congestion alerts with configurable thresholds |
| 🛒 **Mock POS System** | Demo-ready point-of-sale terminal for simulating transactions (isolated from sensor data) |
| 📈 **Analytics Engine** | Footfall trends, sales velocity, stock depletion predictions, and hourly/daily breakdowns |
| 🔒 **Edge-First Architecture** | Runs 100% locally — SQLite database, no cloud API calls, data stays on-premise |

---

## 🏗️ System Architecture

```
┌──────────────────────────────────────────────────────────────────┐
│                        STORE FLOOR                               │
│                                                                  │
│  ┌──────────────┐     ┌──────────────┐     ┌──────────────┐     │
│  │  Ultrasonic   │     │  Ultrasonic   │     │  USB Camera   │     │
│  │  Sensor ×4    │     │  Sensor ×4    │     │  (Pi Camera)  │     │
│  └──────┬───────┘     └──────┬───────┘     └──────┬───────┘     │
│         │ GPIO                │ GPIO               │ USB/CSI     │
│  ┌──────▼───────────────────▼──────────────────────▼───────┐    │
│  │                    ESP32 MCU                              │    │
│  │          Reads sensors → Serial output                    │    │
│  └──────────────────────┬───────────────────────────────────┘    │
│                          │ USB Serial (9600 baud)                 │
│  ┌──────────────────────▼───────────────────────────────────┐    │
│  │               Raspberry Pi 4/5                            │    │
│  │  ┌─────────────────┐  ┌──────────────────┐               │    │
│  │  │ sensor_stream.py │  │ camera_server.py │               │    │
│  │  │ Reads serial,    │  │ MJPEG stream     │               │    │
│  │  │ POSTs to backend │  │ over HTTP        │               │    │
│  │  └────────┬─────────┘  └────────┬─────────┘               │    │
│  └───────────┼─────────────────────┼─────────────────────────┘    │
└──────────────┼─────────────────────┼──────────────────────────────┘
               │ HTTP POST /api/sensors  │ MJPEG stream
               │                         │
┌──────────────▼─────────────────────────▼──────────────────────────┐
│                       PC / Server                                  │
│                                                                    │
│  ┌─────────────────────────────────────────────────────────┐      │
│  │             FastAPI Backend (:8000)                       │      │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌───────────┐  │      │
│  │  │ Inventory │ │ Sensors  │ │Analytics │ │ CV Runner │  │      │
│  │  │ Service   │ │ API      │ │ Engine   │ │ (YOLOv8)  │  │      │
│  │  └──────────┘ └──────────┘ └──────────┘ └───────────┘  │      │
│  │                    │ SQLite DB │ WebSocket               │      │
│  └────────────────────┼──────────┼──────────────────────────┘      │
│                        │          │                                  │
│  ┌─────────────────────▼──────────▼─────────────────────────┐      │
│  │            React 19 Frontend (:5173)                      │      │
│  │  Dashboard │ Inventory │ Alerts │ Analytics │ Mock POS    │      │
│  └───────────────────────────────────────────────────────────┘      │
└────────────────────────────────────────────────────────────────────┘
```

---

## 🚀 Quick Start

### Prerequisites

- **Python** 3.10+ 
- **Node.js** 18+
- **Git**

### 1. Clone the Repository

```bash
git clone https://github.com/Dean-Bhadra/RetailSense.git
cd RetailSense
```

### 2. Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv .venv

# Activate (Windows)
.\.venv\Scripts\Activate.ps1
# Activate (Linux/Mac)
# source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt pyserial requests

# Start the backend
python run.py
```

The backend starts on **http://localhost:8000**. API docs available at **/docs**.

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

The frontend starts on **http://localhost:5173**.

---

## 🔌 Hardware Setup (Optional)

RetailSense works in **software-only demo mode** out of the box. For full hardware integration:

### ESP32 Ultrasonic Sensors

Flash the ESP32 with the provided Arduino sketch. It reads 4 ultrasonic sensors and outputs serial data:

```
SENSOR,1,12.5
SENSOR,2,8.3
SENSOR,3,15.0
SENSOR,4,6.7
```

See the full wiring guide and code in [`esp32_sensor_integration_guide.md`](esp32_sensor_integration_guide.md).

**Pin Configuration:**

| Sensor | Product | TRIG | ECHO |
|--------|---------|------|------|
| 1 | Coca Cola 500ml | GPIO 5 | GPIO 18 |
| 2 | Parle-G Biscuit | GPIO 19 | GPIO 21 |
| 3 | Dove Soap | GPIO 22 | GPIO 23 |
| 4 | Tata Salt 1kg | GPIO 14 | GPIO 13 |

### Raspberry Pi

The Pi acts as the bridge between sensors and the backend:

1. **`sensor_stream.py`** — reads serial data from ESP32, POSTs to the backend API
2. **`camera_server.py`** — streams MJPEG video for the Live Vision page

See [`raspberry_pi_setup.md`](raspberry_pi_setup.md) for full setup instructions.

---

## 📁 Project Structure

```
RetailSense/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   ├── routes/
│   │   │   │   ├── inventory.py      # Stock CRUD & sensor updates
│   │   │   │   ├── sensors.py        # Ultrasonic sensor endpoint
│   │   │   │   ├── analytics.py      # Sales & footfall analytics
│   │   │   │   ├── alerts.py         # Smart alert system
│   │   │   │   ├── vision.py         # CV pipeline control
│   │   │   │   ├── mock_pos.py       # Demo POS terminal
│   │   │   │   ├── zones.py          # Store zone management
│   │   │   │   ├── products.py       # Product catalog
│   │   │   │   ├── sales.py          # Sales event tracking
│   │   │   │   ├── observations.py   # Shelf observation log
│   │   │   │   ├── predictive.py     # Predictive analytics
│   │   │   │   ├── training.py       # ML training data export
│   │   │   │   └── system.py         # Health & config
│   │   │   ├── router.py             # Central API router
│   │   │   └── ws.py                 # WebSocket endpoint
│   │   ├── core/
│   │   │   ├── config.py             # App settings & env vars
│   │   │   ├── database.py           # SQLite connection manager
│   │   │   └── logging.py            # Structured logging
│   │   ├── services/
│   │   │   ├── stock_service.py      # Inventory business logic
│   │   │   ├── theft_service.py      # Shrinkage detection
│   │   │   ├── config_service.py     # Dynamic thresholds
│   │   │   └── edge_runtime.py       # CV pipeline manager
│   │   └── ws/
│   │       └── manager.py            # WebSocket connection manager
│   ├── cv/                            # Computer vision modules
│   │   ├── runner.py                  # Main CV pipeline loop
│   │   └── event_adapter.py          # CV → API event bridge
│   ├── edge/                          # Edge AI modules
│   │   ├── detector.py                # YOLOv8 object detector
│   │   ├── tracker.py                 # Object tracking
│   │   ├── counter.py                 # People counting
│   │   ├── heatmap.py                 # Movement heatmaps
│   │   └── queue_predictor.py         # Queue wait estimation
│   ├── database/
│   │   ├── schema.sql                 # Full DB schema
│   │   ├── seed.sql                   # Demo data
│   │   └── init_db.py                 # DB initialization
│   ├── models/
│   │   └── yolov8n.pt                 # Pre-trained YOLO model
│   └── run.py                         # Server entry point
│
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   │   ├── Dashboard.tsx          # Main dashboard
│   │   │   ├── Inventory.tsx          # Stock management
│   │   │   ├── Alerts.tsx             # Alert feed
│   │   │   ├── Analytics.tsx          # Charts & trends
│   │   │   ├── LiveVision.tsx         # Camera feed & CV
│   │   │   ├── Zones.tsx              # Zone configuration
│   │   │   ├── MockPOS.tsx            # Demo POS terminal
│   │   │   └── Settings.tsx           # System settings
│   │   ├── components/
│   │   │   ├── dashboard/             # Dashboard widgets
│   │   │   └── layout/                # Sidebar, Header, Layout
│   │   ├── services/
│   │   │   ├── api.ts                 # REST API client
│   │   │   └── websocket.ts           # WebSocket client
│   │   └── hooks/
│   │       └── useWebSocket.ts        # React WebSocket hook
│   └── index.html
│
├── esp32_sensor_integration_guide.md  # Hardware wiring guide
├── raspberry_pi_setup.md             # Pi deployment guide
└── README.md
```

---

## 🖥️ Dashboard Pages

| Page | Route | Description |
|------|-------|-------------|
| **Dashboard** | `/` | Live store overview — occupancy, alerts, inventory status, footfall chart |
| **Inventory** | `/inventory` | Real-time stock levels from ultrasonic sensors with status badges |
| **Alerts** | `/alerts` | Smart alert feed — low stock, theft flags, queue warnings |
| **Analytics** | `/analytics` | Sales velocity, footfall trends, hourly breakdowns |
| **Live Vision** | `/vision` | Camera feed with YOLOv8 object detection overlay |
| **Zones** | `/zones` | Store zone configuration and ROI mapping |
| **Mock POS** | `/pos` | Demo POS terminal (doesn't affect real inventory) |
| **Settings** | `/settings` | System configuration and thresholds |

---

## 🔧 API Reference

All endpoints are documented at **http://localhost:8000/docs** (Swagger UI).

### Core Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | System health check |
| `GET` | `/api/inventory` | All inventory records with product details |
| `POST` | `/api/sensors/ultrasonic` | Receive sensor readings from Raspberry Pi |
| `GET` | `/api/products` | Product catalog |
| `GET` | `/api/analytics/footfall` | Hourly footfall data |
| `GET` | `/api/analytics/sales-velocity` | Sales rate per product |
| `GET` | `/api/events` | Event log (entries, exits, alerts) |
| `GET` | `/api/alerts` | Active alerts |
| `POST` | `/api/mock-pos/checkout` | Process a demo POS transaction |
| `WS` | `/ws/live` | Real-time WebSocket feed |

---

## ⚙️ Configuration

Create `backend/.env` (or copy from `.env.example`):

```env
APP_NAME=RetailSense
LOG_LEVEL=INFO
DATABASE_PATH=database/retail.db
CAMERA_ENABLED=false
CAMERA_SOURCE=0
PI_CAMERA_URL=http://<raspberry-pi-ip>:8080/video_feed
```

Set `CAMERA_ENABLED=true` and provide `PI_CAMERA_URL` to enable the live vision pipeline.

---

## 🧪 Testing

```bash
cd backend
.\.venv\Scripts\Activate.ps1
pytest tests/ -v
```

---

## 🏆 Hackathon Highlights

- **100% Local** — No cloud APIs, no subscriptions. Runs on a laptop + \$15 in hardware.
- **Real Hardware** — Working prototype with ESP32 + 4 ultrasonic sensors + Raspberry Pi.
- **Sub-second Updates** — WebSocket-powered dashboard refreshes inventory in real-time.
- **Production Architecture** — Proper schema migrations, service layers, typed APIs, structured logging.
- **Extensible** — Add new sensors, zones, or ML models without touching existing code.

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 19, TypeScript, Vite, Recharts, Lucide Icons, CSS Modules |
| **Backend** | FastAPI, Pydantic v2, Uvicorn, SQLite |
| **Computer Vision** | YOLOv8 (Ultralytics), OpenCV |
| **IoT Hardware** | ESP32 (Arduino), HC-SR04 Ultrasonic Sensors |
| **Edge Gateway** | Raspberry Pi 4, Python serial + HTTP bridge |
| **Real-time** | WebSocket (native), Server-Sent Events |
| **Database** | SQLite with WAL mode, foreign keys, indexes |

---

## 👥 Team

Built with ❤️ for hackathon by **Dean Bhadra**

---

## 📜 License

This project is built for educational and hackathon demonstration purposes.
