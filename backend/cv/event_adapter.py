import httpx
import logging
from typing import Any, List, Dict

logger = logging.getLogger(__name__)

class EventAdapter:
    def __init__(self, base_url: str = "http://127.0.0.1:8000/api"):
        self.base_url = base_url
        self.client = httpx.Client(timeout=5.0)

    def send_event(self, event_type: str, metadata: dict = None, value: float = None):
        payload = {
            "event_type": event_type,
            "metadata": metadata or {}
        }
        if value is not None:
            payload["value"] = value

        try:
            res = self.client.post(f"{self.base_url}/events", json=payload)
            res.raise_for_status()
        except Exception as e:
            logger.error(f"Failed to send event {event_type}: {e}")

    def send_positions(self, positions: List[Dict[str, Any]]):
        """
        positions is a list of {"anonymous_track_id": int, "x": float, "y": float}
        """
        if not positions:
            return
            
        try:
            res = self.client.post(f"{self.base_url}/events/positions", json=positions)
            res.raise_for_status()
        except Exception as e:
            logger.error(f"Failed to send positions: {e}")

    def get_config(self) -> dict:
        try:
            res = self.client.get(f"{self.base_url}/system/config")
            res.raise_for_status()
            return res.json()
        except Exception as e:
            logger.error(f"Failed to fetch config: {e}")
            return {}

    def get_zones(self) -> list:
        try:
            res = self.client.get(f"{self.base_url}/zones?active_only=true")
            res.raise_for_status()
            return res.json()
        except Exception as e:
            logger.error(f"Failed to fetch zones: {e}")
            return []

    def send_telemetry(self, payload: dict):
        try:
            res = self.client.post(f"{self.base_url}/vision/telemetry", json=payload)
            res.raise_for_status()
        except Exception as e:
            logger.error(f"Failed to send telemetry: {e}")
