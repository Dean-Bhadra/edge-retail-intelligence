# ESP32 + Ultrasonic Sensor → RetailSense Integration Guide

> Complete step-by-step guide to connect your ESP32 ultrasonic sensors to the RetailSense backend and see real-time inventory updates on the dashboard.

---

## Architecture Overview

```mermaid
graph LR
    US1["🔊 US Sensor 1<br/>Coca Cola"] --> ESP32["⚡ ESP32"]
    US2["🔊 US Sensor 2<br/>Parle-G"] --> ESP32
    US3["🔊 US Sensor 3<br/>Dove Soap"] --> ESP32
    US4["🔊 US Sensor 4<br/>Tata Salt"] --> ESP32
    ESP32 -->|Serial USB| RPI["🍓 Raspberry Pi"]
    RPI -->|HTTP POST<br/>/api/sensors/ultrasonic| PC["💻 PC Backend<br/>:8000"]
    PC -->|WebSocket<br/>inventory_update| DASH["🖥️ Dashboard<br/>:5173"]
```

**Flow**: Sensor detects product → ESP32 reads distance → Raspberry Pi sends HTTP POST → Backend updates DB → WebSocket pushes to dashboard → Inventory page updates in real-time.

---

## What You Already Have ✅

- [x] `sensor_stream.py` created on the Raspberry Pi
- [x] Ultrasonic sensors wired to ESP32
- [x] Backend API endpoint `/api/sensors/ultrasonic` ready ([sensors.py](file:///c:/retail/RetailSense/backend/app/api/routes/sensors.py))
- [x] Frontend Inventory page listening for WebSocket updates ([Inventory.tsx](file:///c:/retail/RetailSense/frontend/src/pages/Inventory.tsx#L15-L23))
- [x] Backend registered sensors route ([router.py](file:///c:/retail/RetailSense/backend/app/api/router.py))

---

## Step 1: Know Your Database IDs

The sensor data must reference **existing product IDs and zone IDs** from the database. Here's what the seed data created:

### Zones (from [seed.sql](file:///c:/retail/RetailSense/backend/database/seed.sql))

| zone_id | zone_name  | zone_type |
|---------|-----------|-----------|
| 1       | Entrance  | entry     |
| 2       | Checkout  | checkout  |
| **3**   | **Shelf A1** | **shelf** |
| **4**   | **Shelf A2** | **shelf** |

> [!IMPORTANT]
> Use **zone_id 3** (Shelf A1) and **zone_id 4** (Shelf A2) for your sensors. These are the shelf zones.

### Products (from [seed.sql](file:///c:/retail/RetailSense/backend/database/seed.sql))

| product_id | SKU     | Product Name           | Shelf Zone |
|-----------|---------|------------------------|------------|
| **1**     | SKU001  | Coca Cola 500ml        | Shelf A1 (zone 3) |
| **2**     | SKU002  | Parle-G Biscuit        | Shelf A1 (zone 3) |
| **3**     | SKU003  | Dove Soap              | Shelf A2 (zone 4) |
| **4**     | SKU004  | Tata Salt 1kg          | Shelf A1 (zone 3) |
| **5**     | SKU005  | Maggi 2-Minute Noodles | Shelf A1 (zone 3) |

### Inventory Records

| Inventory Mapping | product_id | shelf_zone_id |
|-------------------|-----------|---------------|
| Coca Cola on Shelf A1 | 1 | 3 |
| Parle-G on Shelf A1 | 2 | 3 |
| Dove Soap on Shelf A2 | 3 | 4 |
| Tata Salt on Shelf A1 | 4 | 3 |
| Maggi on Shelf A1 | 5 | 3 |

---

## Step 2: ESP32 Arduino Code

Upload this sketch to your ESP32. It reads the ultrasonic sensors and sends the distances over **Serial** to the Raspberry Pi.

> [!NOTE]
> Adjust the pin numbers to match your actual wiring.

```cpp
// ESP32 Ultrasonic Sensor Reader
// Sends distance data over Serial to Raspberry Pi

// Sensor 1 - Coca Cola (product_id=1, zone=3)
#define TRIG1 5
#define ECHO1 18

// Sensor 2 - Parle-G Biscuit (product_id=2, zone=3)
#define TRIG2 19
#define ECHO2 21

// Sensor 3 - Dove Soap (product_id=3, zone=4)
#define TRIG3 22
#define ECHO3 23

// Sensor 4 - Tata Salt (product_id=4, zone=3)
#define TRIG4 14
#define ECHO4 13

void setup() {
  Serial.begin(9600);

  pinMode(TRIG1, OUTPUT);
  pinMode(ECHO1, INPUT);

  pinMode(TRIG2, OUTPUT);
  pinMode(ECHO2, INPUT);

  pinMode(TRIG3, OUTPUT);
  pinMode(ECHO3, INPUT);

  pinMode(TRIG4, OUTPUT);
  pinMode(ECHO4, INPUT);

  delay(2000);

  Serial.println("ESP32 Sensor Hub Ready");
}

float getDistance(int trigPin, int echoPin) {
  // Ensure trigger is LOW
  digitalWrite(trigPin, LOW);
  delayMicroseconds(2);

  // Send 10 microsecond trigger pulse
  digitalWrite(trigPin, HIGH);
  delayMicroseconds(10);
  digitalWrite(trigPin, LOW);

  // Read echo duration
  long duration = pulseIn(echoPin, HIGH, 30000);

  // Timeout = no reading
  if (duration == 0) {
    return -1;
  }

  // Calculate distance in centimeters
  float distance = (duration * 0.0343) / 2.0;

  return distance;
}

void loop() {
  float d1 = getDistance(TRIG1, ECHO1);
  delay(50);

  float d2 = getDistance(TRIG2, ECHO2);
  delay(50);

  float d3 = getDistance(TRIG3, ECHO3);
  delay(50);

  float d4 = getDistance(TRIG4, ECHO4);

  // Format:
  // SENSOR,<id>,<distance_cm>

  Serial.print("SENSOR,1,");
  Serial.println(d1, 1);

  Serial.print("SENSOR,2,");
  Serial.println(d2, 1);

  Serial.print("SENSOR,3,");
  Serial.println(d3, 1);

  Serial.print("SENSOR,4,");
  Serial.println(d4, 1);

  delay(500);
}
```

### What the Serial Output Looks Like
```
SENSOR,1,5.2      ← Coca Cola is present (close distance)
SENSOR,2,45.3     ← Parle-G is taken (far distance)
SENSOR,3,8.1      ← Dove Soap is present
SENSOR,4,6.5      ← Tata Salt is present
```

---

## Step 3: Update `sensor_stream.py` on Raspberry Pi

Since your sensors are on the ESP32 (not directly on Pi GPIO), update `sensor_stream.py` to **read Serial data from ESP32** instead of using RPi.GPIO.

> [!IMPORTANT]
> Replace the existing `sensor_stream.py` on your Raspberry Pi with this version.

```python
#!/usr/bin/env python3
"""
sensor_stream.py — Reads ultrasonic sensor data from ESP32 via Serial
and sends HTTP POST updates to RetailSense backend.
"""

import serial
import time
import requests
import json

# ============================================================
# CONFIGURATION — UPDATE THESE VALUES
# ============================================================

# Serial port where ESP32 is connected
# Run `ls /dev/ttyUSB*` or `ls /dev/ttyACM*` on Pi to find it
SERIAL_PORT = "/dev/ttyUSB0"
BAUD_RATE = 9600

# Your PC's IP address on the local network
# Find it by running `ipconfig` on your Windows PC
# Look for "IPv4 Address" under your Wi-Fi adapter
PC_IP = "192.168.117.XXX"  # ← CHANGE THIS to your PC's IP

BACKEND_URL = f"http://{PC_IP}:8000/api/sensors/ultrasonic"

# Sensor → Product mapping
# Matches the database IDs from seed.sql
SENSOR_MAP = {
    "1": {
        "sensor_id": "us_1",
        "product_id": 1,        # Coca Cola 500ml
        "shelf_zone_id": 3,     # Shelf A1
        "threshold_cm": 20.0    # Product detected if distance < 20cm
    },
    "2": {
        "sensor_id": "us_2",
        "product_id": 2,        # Parle-G Biscuit
        "shelf_zone_id": 3,     # Shelf A1
        "threshold_cm": 20.0
    },
    "3": {
        "sensor_id": "us_3",
        "product_id": 3,        # Dove Soap
        "shelf_zone_id": 4,     # Shelf A2
        "threshold_cm": 20.0
    },
    "4": {
        "sensor_id": "us_4",
        "product_id": 4,        # Tata Salt 1kg
        "shelf_zone_id": 3,     # Shelf A1
        "threshold_cm": 20.0
    }
}

# ============================================================
# MAIN LOGIC — DO NOT MODIFY BELOW
# ============================================================

def main():
    print(f"Connecting to ESP32 on {SERIAL_PORT}...")
    
    try:
        ser = serial.Serial(SERIAL_PORT, BAUD_RATE, timeout=2)
    except serial.SerialException as e:
        print(f"ERROR: Cannot open {SERIAL_PORT}: {e}")
        print("TIP: Run 'ls /dev/ttyUSB*' to find the correct port")
        print("TIP: Run 'sudo chmod 666 /dev/ttyUSB0' if permission denied")
        return
    
    time.sleep(2)  # Wait for ESP32 to reset after serial connect
    print(f"Connected! Sending data to {BACKEND_URL}")
    print("-" * 50)
    
    # Track previous states to avoid spamming backend
    last_states = {}
    
    try:
        while True:
            line = ser.readline().decode('utf-8', errors='ignore').strip()
            
            if not line or not line.startswith("SENSOR,"):
                continue
            
            parts = line.split(",")
            if len(parts) != 3:
                continue
            
            _, sensor_num, distance_str = parts
            
            try:
                distance = float(distance_str)
            except ValueError:
                continue
            
            if distance < 0:  # Timeout reading
                continue
            
            if sensor_num not in SENSOR_MAP:
                continue
            
            config = SENSOR_MAP[sensor_num]
            is_present = distance < config["threshold_cm"]
            
            # Only send if state changed
            if last_states.get(sensor_num) == is_present:
                continue
            
            status = "PRESENT ✅" if is_present else "TAKEN ❌"
            print(f"[Sensor {sensor_num}] {status} (distance: {distance:.1f} cm)")
            
            payload = {
                "sensor_id": config["sensor_id"],
                "product_id": config["product_id"],
                "shelf_zone_id": config["shelf_zone_id"],
                "is_present": is_present
            }
            
            try:
                res = requests.post(BACKEND_URL, json=payload, timeout=2)
                if res.status_code == 200:
                    last_states[sensor_num] = is_present
                    result = res.json()
                    print(f"  → Backend: {result.get('message', 'OK')}")
                else:
                    print(f"  → Backend error: {res.status_code} {res.text}")
            except requests.exceptions.ConnectionError:
                print(f"  → Cannot reach backend at {BACKEND_URL}")
                print(f"     Is the backend running on your PC?")
            except requests.exceptions.RequestException as e:
                print(f"  → Request failed: {e}")
                
    except KeyboardInterrupt:
        print("\nStopped by user")
    finally:
        ser.close()
        print("Serial port closed")


if __name__ == "__main__":
    main()
```

---

## Step 4: Find Your PC's IP Address

On your **Windows PC**, open PowerShell and run:

```powershell
ipconfig
```

Look for your **Wi-Fi adapter's IPv4 Address**, e.g.:
```
Wireless LAN adapter Wi-Fi:
   IPv4 Address. . . . . . . . . : 10.144.113.33
```

Update the `PC_IP` variable in `sensor_stream.py`:
```python
PC_IP = "10.144.113.33"  # Your actual PC IP
```

---

## Step 5: Find the ESP32 Serial Port

On the **Raspberry Pi**, plug in the ESP32 via USB and run:

```bash
ls /dev/ttyUSB*
# or
ls /dev/ttyACM*
```

You should see something like `/dev/ttyUSB0` or `/dev/ttyACM0`.

Update `sensor_stream.py` if it's different from `/dev/ttyUSB0`:
```python
SERIAL_PORT = "/dev/ttyUSB0"  # or /dev/ttyACM0
```

If you get a **permission denied** error:
```bash
sudo chmod 666 /dev/ttyUSB0
# or add yourself to the dialout group (permanent fix):
sudo usermod -a -G dialout $USER
# then log out and log back in
```

---

## Step 6: Install Dependencies on Pi

```bash
pip install pyserial requests
```

> [!WARNING]
> The package name is `pyserial`, NOT `serial`. If you get an import error, run:
> ```bash
> pip uninstall serial
> pip install pyserial
> ```

---

## Step 7: Run Everything

### On your PC (already done):
```powershell
# Terminal 1 — Backend
cd c:\retail\RetailSense\backend
.\.venv\Scripts\Activate.ps1
python run.py

# Terminal 2 — Frontend
cd c:\retail\RetailSense\frontend
npm run dev
```

### On the Raspberry Pi:

```bash
# Terminal 1 — Camera stream (if not already running)
mjpg_streamer -i "input_uvc.so -d /dev/video0 -r 640x480 -f 15" -o "output_http.so -w ./www -p 8080"

# Terminal 2 — Sensor stream
python sensor_stream.py
```

---

## Step 8: Test It!

### Quick Test from Pi (without ESP32)
You can test the backend endpoint directly with `curl`:

```bash
# Simulate: Coca Cola TAKEN from shelf
curl -X POST http://<PC_IP>:8000/api/sensors/ultrasonic \
  -H "Content-Type: application/json" \
  -d '{"sensor_id": "us_1", "product_id": 1, "shelf_zone_id": 3, "is_present": false}'

# Simulate: Coca Cola PUT BACK on shelf  
curl -X POST http://<PC_IP>:8000/api/sensors/ultrasonic \
  -H "Content-Type: application/json" \
  -d '{"sensor_id": "us_1", "product_id": 1, "shelf_zone_id": 3, "is_present": true}'
```

### Quick Test from PC (PowerShell)
```powershell
# Simulate: Parle-G TAKEN from shelf
Invoke-RestMethod -Method POST -Uri "http://localhost:8000/api/sensors/ultrasonic" -ContentType "application/json" -Body '{"sensor_id": "us_2", "product_id": 2, "shelf_zone_id": 3, "is_present": false}'

# Simulate: Parle-G PUT BACK on shelf
Invoke-RestMethod -Method POST -Uri "http://localhost:8000/api/sensors/ultrasonic" -ContentType "application/json" -Body '{"sensor_id": "us_2", "product_id": 2, "shelf_zone_id": 3, "is_present": true}'
```

### What You Should See

1. **Terminal Output** on the Pi:
   ```
   [Sensor 1] TAKEN ❌ (distance: 45.3 cm)
     → Backend: Inventory updated
   [Sensor 1] PRESENT ✅ (distance: 5.2 cm)
     → Backend: Inventory updated
   ```

2. **Dashboard** at `http://localhost:5173/inventory`:
   - The **current quantity** column updates from `10 → 0` when product is taken
   - The **status** changes from `In Stock` → `Out of Stock`
   - Updates happen **instantly** via WebSocket — no page refresh needed!

---

## Step 9: Hackathon Demo Checklist

| # | Action | Status |
|---|--------|--------|
| 1 | ESP32 uploaded with Arduino sketch | ⬜ |
| 2 | ESP32 connected to Pi via USB | ⬜ |
| 3 | `sensor_stream.py` updated with correct `PC_IP` and `SERIAL_PORT` | ⬜ |
| 4 | Backend running on PC (`python run.py`) | ⬜ |
| 5 | Frontend running on PC (`npm run dev`) | ⬜ |
| 6 | Camera stream running on Pi (`mjpg_streamer ...`) | ⬜ |
| 7 | Sensor stream running on Pi (`python sensor_stream.py`) | ⬜ |
| 8 | Test: Remove product → Dashboard shows "Out of Stock" | ⬜ |
| 9 | Test: Put product back → Dashboard shows "In Stock" | ⬜ |

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| `Cannot open /dev/ttyUSB0` | Run `sudo chmod 666 /dev/ttyUSB0` or check if ESP32 is plugged in |
| `Cannot reach backend` | Check PC IP is correct, backend is running, and both devices are on same Wi-Fi |
| `404 Inventory record not found` | The `product_id` + `shelf_zone_id` combo doesn't exist in the database. Check the mapping table in Step 1 |
| `Connection refused` | Backend isn't running, or PC firewall is blocking port 8000 |
| No serial output | Check ESP32 baud rate matches (9600), try a different USB cable |
| Dashboard not updating | Check browser console for WebSocket errors, ensure frontend is connected |

> [!TIP]
> **Firewall**: If the Pi can't reach your PC, temporarily disable Windows Firewall or add an inbound rule for port 8000:
> ```powershell
> # Run as Administrator on PC
> New-NetFirewallRule -DisplayName "RetailSense Backend" -Direction Inbound -Port 8000 -Protocol TCP -Action Allow
> ```
