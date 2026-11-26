"""Landslide prediction and hyperlocal impact analysis routes."""

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from ..database import get_db
from ..ml.predictor import run_landslide_prediction
from ..models import ImpactAssessment, Prediction
from ..schemas import PredictionOut, PredictionRequest
from ..security import verify_api_key

router = APIRouter(
    prefix="/api/predictions",
    tags=["Predictions"],
    dependencies=[Depends(verify_api_key)],
)


@router.get("", response_model=list[PredictionOut])
def list_predictions(
    limit: int = Query(default=15, ge=1, le=100),
    db: Session = Depends(get_db),
):
    """Fetch recent landslide predictions ordered newest first."""
    return (
        db.query(Prediction)
        .options(joinedload(Prediction.impact))
        .order_by(Prediction.created_at.desc(), Prediction.id.desc())
        .limit(limit)
        .all()
    )


@router.get("/{prediction_id}", response_model=PredictionOut)
def get_prediction(prediction_id: int, db: Session = Depends(get_db)):
    """Fetch a single prediction and its impact assessment."""
    prediction = (
        db.query(Prediction)
        .options(joinedload(Prediction.impact))
        .filter(Prediction.id == prediction_id)
        .first()
    )
    if not prediction:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Prediction not found")
    return prediction


@router.post("/analyze", response_model=PredictionOut, status_code=status.HTTP_201_CREATED)
def analyze_location(payload: PredictionRequest, db: Session = Depends(get_db)):
    """Run the 5-step GeoRakshak AI pipeline and persist prediction + impact to PostgreSQL."""
    result = run_landslide_prediction(
        latitude=payload.latitude,
        longitude=payload.longitude,
        rainfall_mm=payload.rainfall_mm,
        soil_moisture_pct=payload.soil_moisture_pct,
        slope_angle_deg=payload.slope_angle_deg,
        ground_movement_mm=payload.ground_movement_mm,
        historical_landslides=payload.historical_landslides,
        pore_pressure_kpa=payload.pore_pressure_kpa,
        use_ground_sensors=payload.use_ground_sensors,
    )

    prediction = Prediction(
        zone_id=payload.zone_id,
        location_label=payload.location_label,
        latitude=payload.latitude,
        longitude=payload.longitude,
        rainfall_mm=payload.rainfall_mm,
        soil_moisture_pct=payload.soil_moisture_pct,
        slope_angle_deg=payload.slope_angle_deg,
        ground_movement_mm=payload.ground_movement_mm,
        historical_landslides=payload.historical_landslides,
        temperature_c=payload.temperature_c,
        pore_pressure_kpa=payload.pore_pressure_kpa,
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
    db.commit()
    db.refresh(prediction)
    return (
        db.query(Prediction)
        .options(joinedload(Prediction.impact))
        .filter(Prediction.id == prediction.id)
        .first()
    )
