"""Initial database seeding for Monitoring Zones, baseline Prediction, and sample Alert."""

from sqlalchemy.orm import Session

from .ml.predictor import build_alert_payload, run_landslide_prediction
from .models import Alert, ImpactAssessment, MonitoringZone, Prediction

INITIAL_ZONES = [
    {
        "name": "Sinhagad-Khadakwasla Ridge",
        "region": "Pune Western Ghats",
        "state": "Maharashtra",
        "latitude": 18.5462,
        "longitude": 73.8231,
        "elevation_m": 740.0,
        "slope_deg": 38.5,
        "baseline_susceptibility": "CRITICAL",
    },
    {
        "name": "Munnar Tea Escarpment",
        "region": "Idukki Hills",
        "state": "Kerala",
        "latitude": 10.0889,
        "longitude": 77.0595,
        "elevation_m": 1532.0,
        "slope_deg": 34.0,
        "baseline_susceptibility": "HIGH",
    },
    {
        "name": "Joshimath Slope Sector B",
        "region": "Chamoli Garhwal",
        "state": "Uttarakhand",
        "latitude": 30.5506,
        "longitude": 79.5660,
        "elevation_m": 1875.0,
        "slope_deg": 41.2,
        "baseline_susceptibility": "CRITICAL",
    },
    {
        "name": "Kalimpong Ridge Corridor",
        "region": "Darjeeling Himalayas",
        "state": "West Bengal",
        "latitude": 27.0594,
        "longitude": 88.4695,
        "elevation_m": 1247.0,
        "slope_deg": 33.4,
        "baseline_susceptibility": "HIGH",
    },
    {
        "name": "Meppadi Valley Zone",
        "region": "Wayanad Hills",
        "state": "Kerala",
        "latitude": 11.5553,
        "longitude": 76.1342,
        "elevation_m": 910.0,
        "slope_deg": 35.8,
        "baseline_susceptibility": "CRITICAL",
    },
]


def seed_initial_data(db: Session) -> None:
    """Populate initial monitoring zones, reference prediction, and alert if database is empty."""
    if db.query(MonitoringZone).count() == 0:
        for zone_data in INITIAL_ZONES:
            db.add(MonitoringZone(**zone_data))
        db.commit()

    if db.query(Prediction).count() == 0:
        primary_zone = db.query(MonitoringZone).order_by(MonitoringZone.id.asc()).first()
        lat = primary_zone.latitude if primary_zone else 18.5462
        lon = primary_zone.longitude if primary_zone else 73.8231
        label = (
            f"{primary_zone.name}, {primary_zone.state}"
            if primary_zone
            else "Sinhagad-Khadakwasla Ridge, Maharashtra"
        )

        result = run_landslide_prediction(
            latitude=lat,
            longitude=lon,
            rainfall_mm=168.0,
            soil_moisture_pct=86.0,
            slope_angle_deg=38.5,
            ground_movement_mm=14.2,
            historical_landslides=4,
            pore_pressure_kpa=34.0,
            use_ground_sensors=True,
        )

        prediction = Prediction(
            zone_id=primary_zone.id if primary_zone else None,
            location_label=label,
            latitude=lat,
            longitude=lon,
            rainfall_mm=168.0,
            soil_moisture_pct=86.0,
            slope_angle_deg=38.5,
            ground_movement_mm=14.2,
            historical_landslides=4,
            temperature_c=23.5,
            pore_pressure_kpa=34.0,
            risk_probability=result.risk_probability,
            confidence_score=result.confidence_score,
            risk_level=result.risk_level,
            predicted_area_ha=result.predicted_area_ha,
            trigger_summary=result.trigger_summary,
            xai_contributions=result.xai_contributions,
            risk_polygon_geojson=result.risk_polygon_geojson,
        )
        db.add(prediction)
        db.flush()

        impact = ImpactAssessment(
            prediction_id=prediction.id,
            households_affected=result.households_affected,
            schools_affected=result.schools_affected,
            hospitals_affected=result.hospitals_affected,
            road_segment_km=result.road_segment_km,
            nearest_road_m=result.nearest_road_m,
            critical_infrastructure=result.critical_infrastructure,
            estimated_population=result.estimated_population,
            assets_geojson=result.assets_geojson,
        )
        db.add(impact)

        title, message, action = build_alert_payload(label, result.risk_level, 500, None)
        alert = Alert(
            prediction_id=prediction.id,
            zone_name=label,
            risk_level=result.risk_level,
            title=title,
            message=message,
            recommended_action=action,
            distance_m=500,
            channels=["Mobile App", "SMS", "Push Notification", "Authority Dashboard", "GIS Command Centre"],
            recipients=[
                "Citizens (nearby residents)",
                "District Administration",
                "SDRF / NDRF",
                "Highway Department",
                "Emergency Services",
                "Command Centre",
            ],
            status="DISPATCHED",
        )
        db.add(alert)
        db.commit()
