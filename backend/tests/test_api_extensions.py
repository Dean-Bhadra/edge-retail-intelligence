import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.core.config import settings

client = TestClient(app)

def test_get_config():
    response = client.get("/api/system/config")
    assert response.status_code == 200
    data = response.json()
    assert "confidence_threshold" in data
    assert "occupancy_log_interval_seconds" in data

def test_patch_config():
    response = client.patch("/api/system/config", json={
        "confidence_threshold": 0.5,
        "theft_review_window_seconds": 120
    })
    assert response.status_code == 200
    data = response.json()
    assert data["confidence_threshold"] == 0.5
    assert data["theft_review_window_seconds"] == 120
    
    # Reset back to original
    client.patch("/api/system/config", json={"confidence_threshold": 0.3})

def test_invalid_config():
    response = client.patch("/api/system/config", json={
        "confidence_threshold": 1.5 # Should be <= 1.0
    })
    assert response.status_code == 422

def test_analytics_footfall():
    response = client.get("/api/analytics/footfall")
    assert response.status_code == 200
    assert "data" in response.json()

def test_analytics_occupancy():
    response = client.get("/api/analytics/occupancy")
    assert response.status_code == 200
    assert "data" in response.json()

def test_analytics_heatmap():
    response = client.get("/api/analytics/heatmap")
    assert response.status_code == 200
    assert "data" in response.json()

def test_analytics_sales():
    response = client.get("/api/analytics/sales")
    assert response.status_code == 200
    data = response.json()
    assert "timeseries" in data
    assert "totals" in data
    assert "top_products" in data

def test_analytics_zones():
    response = client.get("/api/analytics/zones")
    assert response.status_code == 200
    assert "data" in response.json()
