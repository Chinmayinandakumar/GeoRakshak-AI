"""Early warning and multi-channel alert dispatch routes."""

from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..ml.predictor import build_alert_payload
from ..models import Alert
from ..schemas import AlertAcknowledgeRequest, AlertDispatchRequest, AlertOut
from ..security import verify_api_key

router = APIRouter(
    prefix="/api/alerts",
    tags=["Alerts"],
    dependencies=[Depends(verify_api_key)],
)


@router.get("", response_model=list[AlertOut])
def list_alerts(
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    """Return recent early warning alerts ordered newest first."""
    return (
        db.query(Alert)
        .order_by(Alert.created_at.desc(), Alert.id.desc())
        .limit(limit)
        .all()
    )


@router.post("/dispatch", response_model=AlertOut, status_code=status.HTTP_201_CREATED)
def dispatch_alert(payload: AlertDispatchRequest, db: Session = Depends(get_db)):
    """Create and dispatch an early warning alert to citizens and response authorities."""
    title, message, recommended_action = build_alert_payload(
        zone_name=payload.zone_name,
        risk_level=payload.risk_level,
        distance_m=payload.distance_m,
        custom_message=payload.custom_message,
    )
    alert = Alert(
        prediction_id=payload.prediction_id,
        zone_name=payload.zone_name,
        risk_level=payload.risk_level,
        title=title,
        message=message,
        recommended_action=recommended_action,
        distance_m=payload.distance_m,
        channels=payload.channels,
        recipients=payload.recipients,
        status="DISPATCHED",
    )
    db.add(alert)
    db.commit()
    db.refresh(alert)
    return alert


@router.patch("/{alert_id}/acknowledge", response_model=AlertOut)
def acknowledge_alert(
    alert_id: int,
    payload: AlertAcknowledgeRequest,
    db: Session = Depends(get_db),
):
    """Acknowledge or resolve an active alert in PostgreSQL."""
    alert = db.query(Alert).filter(Alert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Alert not found")

    alert.status = payload.status
    alert.acknowledged_by = payload.acknowledged_by
    alert.acknowledged_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(alert)
    return alert
