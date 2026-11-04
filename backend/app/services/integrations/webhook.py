from __future__ import annotations
import json
import logging
from urllib.request import Request, urlopen
from app.core.config import settings

logger = logging.getLogger(__name__)


def send_alert_webhook(payload: dict) -> bool:
    if not settings.alert_webhook_url:
        return False
    request = Request(
        settings.alert_webhook_url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urlopen(request, timeout=settings.webhook_timeout_seconds) as response:
            return 200 <= response.status < 300
    except Exception as exc:
        logger.warning("Alert webhook delivery failed: %s", exc)
        return False
