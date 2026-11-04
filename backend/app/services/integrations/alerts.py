from __future__ import annotations
from typing import Any
from app.core.config import settings
from app.services.integrations.webhook import send_alert_webhook


def dispatch_alert(event: dict[str, Any]) -> dict[str, bool]:
    return {
        "local": True,
        "webhook_configured": bool(settings.alert_webhook_url),
        "webhook_sent": send_alert_webhook(event),
    }
