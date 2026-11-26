"""GeoRakshak AI — FastAPI Application Entrypoint."""

from contextlib import asynccontextmanager
from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from .config import get_settings
from .database import Base, SessionLocal, check_db_health, engine, get_db
from .routers import alerts, predictions, zones
from .seed import seed_initial_data

settings = get_settings()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Create tables and seed baseline data on startup."""
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_initial_data(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="GeoRakshak AI API",
    description="AI-Based Early Warning & Landslide Risk Monitoring System (Smart India Hackathon 2026)",
    version=settings.app_version,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(zones.router)
app.include_router(predictions.router)
app.include_router(alerts.router)


@app.get("/api/health", tags=["System"])
def health_check(db: Session = Depends(get_db)):
    """Return service health, API key mode, and PostgreSQL connection status."""
    db_status = check_db_health(db)
    return {
        "status": "ok",
        "service": settings.app_name,
        "version": settings.app_version,
        "api_key_required": settings.enable_api_key_auth,
        "database": db_status,
    }

