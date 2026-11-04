from __future__ import annotations

import sqlite3
from pathlib import Path
import pytest
from fastapi.testclient import TestClient


@pytest.fixture()
def client(tmp_path, monkeypatch):
    db_path = tmp_path / "retailsense-test.db"
    schema = Path("database/schema.sql").read_text(encoding="utf-8")
    seed = Path("database/seed.sql").read_text(encoding="utf-8")
    import app.core.database as db
    original = db.DB_PATH
    monkeypatch.setattr(db, "DB_PATH", db_path)
    with sqlite3.connect(db_path) as conn:
        conn.execute("PRAGMA foreign_keys = ON")
        conn.execute("PRAGMA journal_mode = WAL")
        conn.executescript(schema)
        conn.executescript(seed)
    from app.main import app
    with TestClient(app) as tc:
        yield tc
    monkeypatch.setattr(db, "DB_PATH", original)


def test_root(client):
    r = client.get("/")
    assert r.status_code == 200
    assert r.json()["service"] == "RetailSense"


def test_health(client):
    r = client.get("/api/health")
    assert r.status_code == 200
    assert r.json()["database_ok"] is True


def test_seed_inventory(client):
    r = client.get("/api/inventory")
    assert r.status_code == 200
    assert len(r.json()) == 5


def test_shelf_observation_low_stock(client):
    r = client.post("/api/observations/shelf", json={
        "product_id": 1,
        "zone_id": 3,
        "detected_qty": 4,
        "confidence": 0.95,
    })
    assert r.status_code == 200
    assert r.json()["inventory"]["status"] == "low"


def test_shelf_observation_oos(client):
    r = client.post("/api/observations/shelf", json={
        "product_id": 1,
        "zone_id": 3,
        "detected_qty": 0,
        "confidence": 0.95,
    })
    assert r.status_code == 200
    assert r.json()["inventory"]["status"] == "out"


def test_training_endpoint(client):
    r = client.get("/api/predictive/stock-depletion/1")
    assert r.status_code == 200
    assert "trend_metrics" in r.json()


def test_alerts_endpoints(client):
    # Trigger an alert by making stock out
    client.post("/api/observations/shelf", json={
        "product_id": 1,
        "zone_id": 3,
        "detected_qty": 0,
        "confidence": 0.95,
    })
    
    r = client.get("/api/alerts")
    assert r.status_code == 200
    alerts = r.json()
    assert len(alerts) > 0
    alert_id = alerts[0]["event_id"]
    assert alerts[0]["alert_status"] == "active"
    
    # Acknowledge
    r = client.patch(f"/api/alerts/{alert_id}/acknowledge")
    assert r.status_code == 200
    assert r.json()["alert_status"] == "acknowledged"
    
    # Resolve
    r = client.patch(f"/api/alerts/{alert_id}/resolve")
    assert r.status_code == 200
    assert r.json()["alert_status"] == "resolved"
    
    # Check active filter
    r = client.get("/api/alerts/active")
    assert r.status_code == 200
    active_alerts = r.json()
    assert not any(a["event_id"] == alert_id for a in active_alerts)
    
    # Invalid ID
    r = client.patch("/api/alerts/9999/acknowledge")
    assert r.status_code == 404
