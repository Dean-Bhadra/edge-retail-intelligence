# Raspberry Pi Edge Controller Setup

This guide walks you through setting up your Raspberry Pi to stream camera feed and send ultrasonic sensor data to the PC backend.

## Prerequisites
- Raspberry Pi 3B connected to the same local network as the PC.
- Python 3 installed on the Raspberry Pi.
- A USB Camera or Pi Camera Module connected.
- HC-SR04 Ultrasonic sensor wired to the GPIO pins.

## 1. Camera Streaming
The PC needs to access the camera feed over the network to run the Heavy CV Model.

**Option A: Using `mjpg-streamer` (Recommended for low latency)**
1. On the Pi, install `mjpg-streamer`:
   ```bash
   sudo apt-get update
   sudo apt-get install cmake libjpeg8-dev gcc g++
   git clone https://github.com/jacksonliam/mjpg-streamer.git
   cd mjpg-streamer/mjpg-streamer-experimental
   make
   sudo make install
   ```
2. Start the stream:
   ```bash
   mjpg_streamer -i "input_uvc.so -d /dev/video0 -r 640x480 -f 15" -o "output_http.so -w ./www -p 8080"
   ```
3. On your **PC**, update the `.env` file in the `backend/` directory:
   ```env
   RETAILSENSE_CAMERA_SOURCE=http://<RASPBERRY_PI_IP>:8080/?action=stream
   ```

## 2. Ultrasonic Sensor Script
Create a Python script on the Raspberry Pi to read the sensor and send HTTP POST requests to the PC.

1. Install dependencies on the Pi:
   ```bash
   pip install requests RPi.GPIO
   ```
2. Create a file named `sensor_stream.py`:
   ```python
   import RPi.GPIO as GPIO
   import time
   import requests

   # PC Backend Configuration
   # Replace with the actual IP address of your PC on the local network
   BACKEND_URL = "http://10.144.113.33:8000/api/sensors/ultrasonic"

   # Sensor Mapping Configuration
   # Each sensor maps to a product ID and shelf zone ID
   SENSORS = {
       "us_1": {
           "trigger_pin": 18,
           "echo_pin": 24,
           "product_id": 1,      # Example Product ID from SQLite
           "shelf_zone_id": 1,   # Example Zone ID from SQLite
           "threshold_cm": 20.0  # Detection threshold (distance to shelf edge)
       }
   }

   def setup():
       GPIO.setmode(GPIO.BCM)
       for config in SENSORS.values():
           GPIO.setup(config["trigger_pin"], GPIO.OUT)
           GPIO.setup(config["echo_pin"], GPIO.IN)
           GPIO.output(config["trigger_pin"], False)
       print("Waiting for sensors to settle...")
       time.sleep(2)

   def get_distance(trigger_pin, echo_pin):
       # Send 10us pulse
       GPIO.output(trigger_pin, True)
       time.sleep(0.00001)
       GPIO.output(trigger_pin, False)

       start_time = time.time()
       stop_time = time.time()

       # Save StartTime
       while GPIO.input(echo_pin) == 0:
           start_time = time.time()

       # Save time of arrival
       while GPIO.input(echo_pin) == 1:
           stop_time = time.time()

       # Time difference between start and arrival
       time_elapsed = stop_time - start_time
       # Multiply with the sonic speed (34300 cm/s) and divide by 2
       distance = (time_elapsed * 34300) / 2
       return distance

   def loop():
       # Keep track of previous state to avoid spamming the backend
       last_states = {sensor_id: None for sensor_id in SENSORS.keys()}

       try:
           while True:
               for sensor_id, config in SENSORS.items():
                   dist = get_distance(config["trigger_pin"], config["echo_pin"])
                   
                   # If distance is less than threshold, product is present
                   is_present = dist < config["threshold_cm"]
                   
                   if is_present != last_states[sensor_id]:
                       print(f"[{sensor_id}] State changed: {'Present' if is_present else 'Taken'} (Distance: {dist:.1f} cm)")
                       
                       payload = {
                           "sensor_id": sensor_id,
                           "product_id": config["product_id"],
                           "shelf_zone_id": config["shelf_zone_id"],
                           "is_present": is_present
                       }
                       
                       try:
                           res = requests.post(BACKEND_URL, json=payload, timeout=2)
                           if res.status_code == 200:
                               last_states[sensor_id] = is_present
                           else:
                               print(f"Backend returned error: {res.status_code}")
                       except requests.exceptions.RequestException as e:
                           print(f"Failed to connect to backend: {e}")
                           
               time.sleep(0.5) # Poll twice a second
       except KeyboardInterrupt:
           print("Measurement stopped by User")
           GPIO.cleanup()

   if __name__ == '__main__':
       setup()
       loop()
   ```

3. Run the script on the Pi:
   ```bash
   python sensor_stream.py
   ```
