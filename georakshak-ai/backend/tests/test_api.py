"""Automated API tests for GeoRakshak AI backend."""

import os
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

os.environ.setdefault("API_KEY", "georakshak-sih-2026-secret-key")
os.environ.setdefault("ENABLE_API_KEY_AUTH", "true")

from app.database import Base, get_db  # noqa: E402
from app.main import app  # noqa: E402
from app.seed import seed_initial_data  # noqa: E402

TEST_ENGINE = create_engine(
    "sqlite:///:memory:",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=TEST_ENGINE)

Base.metadata.create_all(bind=TEST_ENGINE)
with TestingSessionLocal() as session:
    seed_initial_data(session)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db
client = TestClient(app)
VALID_HEADERS = {"X-API-Key": "georakshak-sih-2026-secret-key"}


def test_health_endpoint():
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert data["api_key_required"] is True
    assert data["database"]["connected"] is True


def test_api_key_enforced():
    unauthorized = client.get("/api/zones")
    assert unauthorized.status_code == 401

    wrong_key = client.get("/api/zones", headers={"X-API-Key": "wrong-key"})
    assert wrong_key.status_code == 401

    authorized = client.get("/api/zones", headers=VALID_HEADERS)
    assert authorized.status_code == 200
    zones = authorized.json()
    assert len(zones) >= 5


def test_analyze_prediction_and_impact():
    payload = {
        "location_label": "Sinhagad-Khadakwasla Ridge, Pune",
        "latitude": 18.5462,
        "longitude": 73.8231,
        "rainfall_mm": 168.0,
        "soil_moisture_pct": 86.0,
        "slope_angle_deg": 38.5,
        "ground_movement_mm": 14.2,
        "historical_landslides": 4,
        "pore_pressure_kpa": 34.0,
        "use_ground_sensors": True,
    }
    response = client.post("/api/predictions/analyze", json=payload, headers=VALID_HEADERS)
    assert response.status_code == 201
    data = response.json()
    assert data["risk_probability"] >= 80
    assert data["risk_level"] == "CRITICAL"
    assert data["predicted_area_ha"] > 0
    assert len(data["xai_contributions"]) == 5
    assert data["impact"]["households_affected"] > 0
    assert len(data["risk_polygon_geojson"]["features"]) == 3


def test_dispatch_and_acknowledge_alert():
    dispatch_resp = client.post(
        "/api/alerts/dispatch",
        json={
            "zone_name": "Sinhagad-Khadakwasla Ridge, Pune",
            "risk_level": "CRITICAL",
            "distance_m": 500,
            "channels": ["Mobile App", "SMS", "Authority Dashboard"],
            "recipients": ["Citizens (nearby residents)", "SDRF / NDRF"],
        },
        headers=VALID_HEADERS,
    )
    assert dispatch_resp.status_code == 201
    alert = dispatch_resp.json()
    assert alert["status"] == "DISPATCHED"

    ack_resp = client.patch(
        f"/api/alerts/{alert['id']}/acknowledge",
        json={"acknowledged_by": "Pune District Collector", "status": "ACKNOWLEDGED"},
        headers=VALID_HEADERS,
    )
    assert ack_resp.status_code == 200
    acked = ack_resp.json()
    assert acked["status"] == "ACKNOWLEDGED"
    assert acked["acknowledged_by"] == "Pune District Collector"
