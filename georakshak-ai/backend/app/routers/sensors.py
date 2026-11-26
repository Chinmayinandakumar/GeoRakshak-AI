from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.auth import verify_api_key
from app.database import get_db
from app.models import RiskZone, SensorReading
from app.schemas import SensorReadingCreate, SensorReadingResponse

router = APIRouter(
    prefix="/api/sensors",
    tags=["Ground IoT Sensors"],
    dependencies=[Depends(verify_api_key)],
)


@router.get("", response_model=list[SensorReadingResponse])
def list_sensor_readings(zone_id: int | None = None, db: Session = Depends(get_db)):
    query = db.query(SensorReading)
    if zone_id is not None:
        query = query.filter(SensorReading.zone_id == zone_id)
    return query.order_by(SensorReading.recorded_at.desc()).limit(50).all()


@router.post(
    "", response_model=SensorReadingResponse, status_code=status.HTTP_201_CREATED
)
def ingest_sensor_reading(payload: SensorReadingCreate, db: Session = Depends(get_db)):
    zone = db.query(RiskZone).filter(RiskZone.id == payload.zone_id).first()
    if not zone:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Zone not found."
        )
    reading = SensorReading(**payload.model_dump())
    db.add(reading)
    db.commit()
    db.refresh(reading)
    return reading
