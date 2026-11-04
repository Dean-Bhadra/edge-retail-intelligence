import time
import requests
import random

BASE_URL = "http://localhost:8000/api"

def send_event(event_type, zone_id=None, metadata=None):
    payload = {
        "event_type": event_type,
        "zone_id": zone_id,
        "metadata": metadata or {}
    }
    print(f"Sending {event_type} event...")
    response = requests.post(f"{BASE_URL}/events", json=payload)
    print(f"Response: {response.status_code} - {response.json()}")
    time.sleep(1)

def send_positions():
    payload = [
        {"anonymous_track_id": 1, "x": random.uniform(0.1, 0.9), "y": random.uniform(0.1, 0.9)},
        {"anonymous_track_id": 2, "x": random.uniform(0.1, 0.9), "y": random.uniform(0.1, 0.9)}
    ]
    print("Sending positions...")
    response = requests.post(f"{BASE_URL}/events/positions", json=payload)
    print(f"Response: {response.status_code} - {response.json()}")
    time.sleep(1)

def send_stock_update():
    payload = {
        "product_id": 1,
        "zone_id": 3,
        "detected_qty": random.randint(0, 5), # Trigger low stock alerts if low
        "confidence": 0.95,
        "observation_type": "vision"
    }
    print("Sending stock update...")
    response = requests.post(f"{BASE_URL}/observations/shelf", json=payload)
    print(f"Response: {response.status_code} - {response.json()}")
    time.sleep(1)

if __name__ == "__main__":
    print("Starting CV Simulation Flow...")
    time.sleep(2)

    # 1. ENTRY
    send_event("entry", metadata={"track_id": 1, "x": 0.1, "y": 0.5})
    
    # 2. ENTRY
    send_event("entry", metadata={"track_id": 2, "x": 0.1, "y": 0.6})
    
    # 3. DWELL
    send_event("dwell", metadata={"track_id": 1, "dwell_time": 45})
    
    # 4. QUEUE_COUNT
    send_event("queue_count", zone_id=2, metadata={"queue_length": 2, "estimated_wait_time": 15})
    
    # 5. POSITION
    send_positions()
    
    # 6. STOCK_UPDATE (May return 404 if product 1 doesn't exist or isn't assigned to zone 1)
    # The database has seed data, product 1 and zone 1 should exist.
    send_stock_update()
    
    # 7. QUEUE_COUNT
    send_event("queue_count", zone_id=2, metadata={"queue_length": 1, "estimated_wait_time": 5})
    
    # 8. EXIT
    send_event("exit", metadata={"track_id": 1, "x": 0.9, "y": 0.5})

    print("CV Simulation Complete.")
