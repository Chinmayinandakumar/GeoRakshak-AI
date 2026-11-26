"""SQLAlchemy ORM models mapping to the PostgreSQL schema."""

from datetime import datetime, timezone
from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base


def utc_now() -> datetime:
    """Return timezone-aware UTC timestamp."""
    return datetime.now(timezone.utc)


class MonitoringZone(Base):
    """Monitored landslide-prone geographic zones across India."""

    __tablename__ = "monitoring_zones"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    region: Mapped[str] = mapped_column(String(150), nullable=False)
    state: Mapped[str] = mapped_column(String(100), nullable=False)
    latitude: Mapped[float] = mapped_column(Float, nullable=False)
    longitude: Mapped[float] = mapped_column(Float, nullable=False)
    elevation_m: Mapped[float] = mapped_column(Float, nullable=False, default=600.0)
    slope_deg: Mapped[float] = mapped_column(Float, nullable=False, default=28.0)
    baseline_susceptibility: Mapped[str] = mapped_column(String(32), nullable=False, default="HIGH")
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utc_now)

    predictions: Mapped[list["Prediction"]] = relationship("Prediction", back_populates="zone")


class Prediction(Base):
    """AI landslide risk prediction, triggers, and Explainable AI breakdown."""

    __tablename__ = "predictions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    zone_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("monitoring_zones.id", ondelete="SET NULL"), nullable=True)
    location_label: Mapped[str] = mapped_column(String(180), nullable=False)
    latitude: Mapped[float] = mapped_column(Float, nullable=False)
    longitude: Mapped[float] = mapped_column(Float, nullable=False)

    rainfall_mm: Mapped[float] = mapped_column(Float, nullable=False)
    soil_moisture_pct: Mapped[float] = mapped_column(Float, nullable=False)
    slope_angle_deg: Mapped[float] = mapped_column(Float, nullable=False)
    ground_movement_mm: Mapped[float] = mapped_column(Float, nullable=False)
    historical_landslides: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    temperature_c: Mapped[float] = mapped_column(Float, nullable=False, default=24.0)
    pore_pressure_kpa: Mapped[float] = mapped_column(Float, nullable=False, default=18.0)

    risk_probability: Mapped[int] = mapped_column(Integer, nullable=False)
    confidence_score: Mapped[float] = mapped_column(Float, nullable=False)
    risk_level: Mapped[str] = mapped_column(String(20), nullable=False, index=True)
    predicted_area_ha: Mapped[float] = mapped_column(Float, nullable=False)
    trigger_summary: Mapped[str] = mapped_column(Text, nullable=False)

    xai_contributions: Mapped[list[dict]] = mapped_column(JSON, nullable=False)
    risk_polygon_geojson: Mapped[dict] = mapped_column(JSON, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utc_now)

    zone: Mapped[MonitoringZone | None] = relationship("MonitoringZone", back_populates="predictions")
    impact: Mapped["ImpactAssessment | None"] = relationship(
        "ImpactAssessment",
        back_populates="prediction",
        uselist=False,
        cascade="all, delete-orphan",
    )
    alerts: Mapped[list["Alert"]] = relationship("Alert", back_populates="prediction")


class ImpactAssessment(Base):
    """Hyperlocal surrounding infrastructure and population exposure assessment."""

    __tablename__ = "impact_assessments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    prediction_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("predictions.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
    )
    households_affected: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    schools_affected: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    hospitals_affected: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    road_segment_km: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    nearest_road_m: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    critical_infrastructure: Mapped[str] = mapped_column(Text, nullable=False)
    estimated_population: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    assets_geojson: Mapped[dict] = mapped_column(JSON, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utc_now)

    prediction: Mapped[Prediction] = relationship("Prediction", back_populates="impact")


class Alert(Base):
    """Early warning alert dispatch record across citizen and authority channels."""

    __tablename__ = "alerts"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    prediction_id: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("predictions.id", ondelete="SET NULL"),
        nullable=True,
    )
    zone_name: Mapped[str] = mapped_column(String(180), nullable=False)
    risk_level: Mapped[str] = mapped_column(String(20), nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    recommended_action: Mapped[str] = mapped_column(Text, nullable=False)
    distance_m: Mapped[int] = mapped_column(Integer, nullable=False, default=500)
    channels: Mapped[list[str]] = mapped_column(JSON, nullable=False)
    recipients: Mapped[list[str]] = mapped_column(JSON, nullable=False)
    status: Mapped[str] = mapped_column(String(30), nullable=False, default="DISPATCHED", index=True)
    acknowledged_by: Mapped[str | None] = mapped_column(String(120), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utc_now)
    acknowledged_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    prediction: Mapped[Prediction | None] = relationship("Prediction", back_populates="alerts")
