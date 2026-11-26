"""Monitoring zones API routes."""

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import MonitoringZone
from ..schemas import MonitoringZoneCreate, MonitoringZoneOut
from ..security import verify_api_key

router = APIRouter(
    prefix="/api/zones",
    tags=["Monitoring Zones"],
    dependencies=[Depends(verify_api_key)],
)


@router.get("", response_model=list[MonitoringZoneOut])
def list_zones(db: Session = Depends(get_db)):
    """Return all active landslide monitoring zones."""
    return db.query(MonitoringZone).filter(MonitoringZone.is_active.is_(True)).order_by(MonitoringZone.id.asc()).all()


@router.post("", response_model=MonitoringZoneOut, status_code=status.HTTP_201_CREATED)
def create_zone(payload: MonitoringZoneCreate, db: Session = Depends(get_db)):
    """Register a new landslide monitoring zone in PostgreSQL."""
    zone = MonitoringZone(**payload.model_dump())
    db.add(zone)
    db.commit()
    db.refresh(zone)
    return zone
