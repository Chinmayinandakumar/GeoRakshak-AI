"""Pydantic request and response schemas for GeoRakshak AI API."""

from datetime import datetime
from typing import Literal
from pydantic import BaseModel, ConfigDict, Field


RiskLevel = Literal["NORMAL", "WATCH", "WARNING", "CRITICAL"]


class XAIContribution(BaseModel):
    """Feature attribution entry for Explainable AI breakdown."""

    factor: str
    contribution_pct: int
    raw_value: str


class MonitoringZoneOut(BaseModel):
    """Monitoring zone response schema."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    region: str
    state: str
    latitude: float
    longitude: float
    elevation_m: float
    slope_deg: float
    baseline_susceptibility: str
    is_active: bool
    created_at: datetime


class MonitoringZoneCreate(BaseModel):
    """Create a custom landslide monitoring zone."""

    name: str = Field(..., min_length=2, max_length=150)
    region: str = Field(..., min_length=2, max_length=150)
    state: str = Field(..., min_length=2, max_length=100)
    latitude: float = Field(..., ge=-90.0, le=90.0)
    longitude: float = Field(..., ge=-180.0, le=180.0)
    elevation_m: float = Field(default=650.0, ge=0.0, le=8850.0)
    slope_deg: float = Field(default=30.0, ge=0.0, le=90.0)
    baseline_susceptibility: str = Field(default="HIGH")


class PredictionRequest(BaseModel):
    """Input payload for hyperlocal AI landslide prediction."""

    zone_id: int | None = None
    location_label: str = Field(default="Sinhagad-Khadakwasla Ridge, Pune", min_length=2, max_length=180)
    latitude: float = Field(default=18.5462, ge=-90.0, le=90.0)
    longitude: float = Field(default=73.8231, ge=-180.0, le=180.0)
    rainfall_mm: float = Field(default=168.0, ge=0.0, le=600.0, description="24h cumulative rainfall in mm")
    soil_moisture_pct: float = Field(default=86.0, ge=0.0, le=100.0, description="Volumetric soil saturation %")
    slope_angle_deg: float = Field(default=38.5, ge=0.0, le=85.0, description="Terrain slope angle in degrees")
    ground_movement_mm: float = Field(default=14.2, ge=0.0, le=200.0, description="InSAR / tiltmeter displacement in mm")
    historical_landslides: int = Field(default=4, ge=0, le=50, description="ISRO/GSI historical events within 5 km")
    temperature_c: float = Field(default=23.5, ge=-20.0, le=55.0)
    pore_pressure_kpa: float = Field(default=34.0, ge=0.0, le=200.0)
    use_ground_sensors: bool = Field(default=True)


class ImpactAssessmentOut(BaseModel):
    """Hyperlocal impact analysis response schema."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    prediction_id: int
    households_affected: int
    schools_affected: int
    hospitals_affected: int
    road_segment_km: float
    nearest_road_m: int
    critical_infrastructure: str
    estimated_population: int
    assets_geojson: dict
    created_at: datetime


class PredictionOut(BaseModel):
    """Full AI prediction response including impact assessment and GeoJSON."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    zone_id: int | None
    location_label: str
    latitude: float
    longitude: float
    rainfall_mm: float
    soil_moisture_pct: float
    slope_angle_deg: float
    ground_movement_mm: float
    historical_landslides: int
    temperature_c: float
    pore_pressure_kpa: float
    risk_probability: int
    confidence_score: float
    risk_level: RiskLevel
    predicted_area_ha: float
    trigger_summary: str
    xai_contributions: list[XAIContribution]
    risk_polygon_geojson: dict
    impact: ImpactAssessmentOut | None = None
    created_at: datetime


class AlertDispatchRequest(BaseModel):
    """Request payload to dispatch an early warning alert."""

    prediction_id: int | None = None
    zone_name: str = Field(..., min_length=2, max_length=180)
    risk_level: RiskLevel
    distance_m: int = Field(default=500, ge=10, le=50000)
    channels: list[str] = Field(
        default_factory=lambda: [
            "Mobile App",
            "SMS",
            "Push Notification",
            "Authority Dashboard",
            "GIS Command Centre",
        ]
    )
    recipients: list[str] = Field(
        default_factory=lambda: [
            "Citizens (nearby residents)",
            "District Administration",
            "SDRF / NDRF",
            "Highway Department",
            "Emergency Services",
            "Command Centre",
        ]
    )
    custom_message: str | None = None


class AlertAcknowledgeRequest(BaseModel):
    """Acknowledge or resolve an active alert."""

    acknowledged_by: str = Field(default="District Command Centre", min_length=2, max_length=120)
    status: Literal["ACKNOWLEDGED", "RESOLVED"] = "ACKNOWLEDGED"


class AlertOut(BaseModel):
    """Dispatched alert record."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    prediction_id: int | None
    zone_name: str
    risk_level: RiskLevel
    title: str
    message: str
    recommended_action: str
    distance_m: int
    channels: list[str]
    recipients: list[str]
    status: str
    acknowledged_by: str | None
    created_at: datetime
    acknowledged_at: datetime | None
