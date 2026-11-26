import math
from dataclasses import dataclass


@dataclass
class LandslidePrediction:
    risk_probability: int
    confidence_score: float
    risk_level: int
    risk_label: str
    predicted_area_ha: float
    trigger_summary: str
    xai_rainfall_pct: int
    xai_soil_moisture_pct: int
    xai_slope_angle_pct: int
    xai_ground_movement_pct: int
    xai_historical_pct: int
    polygon_coords: list[list[float]]


RISK_LEVELS = {
    1: ("NORMAL", "No immediate action required. Routine satellite & weather monitoring active."),
    2: ("WATCH", "Monitor slope conditions, soil saturation, and 24h rainfall trends."),
    3: ("WARNING", "Notify local authorities, highway teams, and vulnerable communities to prepare."),
    4: ("CRITICAL", "Evacuate / Avoid the area immediately. Deploy SDRF/NDRF and close affected roads."),
}


def classify_risk(probability: int) -> tuple[int, str]:
    if probability >= 75:
        return 4, "CRITICAL"
    if probability >= 55:
        return 3, "WARNING"
    if probability >= 35:
        return 2, "WATCH"
    return 1, "NORMAL"


def build_risk_polygon(lat: float, lng: float, area_ha: float) -> list[list[float]]:
    """Generate a realistic irregular landslide susceptibility polygon around (lat, lng)."""
    # Convert hectares to approximate radius in degrees (~1 ha = 10,000 m^2)
    radius_m = math.sqrt((area_ha * 10000.0) / math.pi)
    dlat = radius_m / 111320.0
    dlng = radius_m / (111320.0 * max(0.2, math.cos(math.radians(lat))))

    offsets = [
        (1.25, 0.15),
        (0.95, 0.90),
        (0.20, 1.30),
        (-0.75, 1.05),
        (-1.20, 0.25),
        (-0.90, -0.85),
        (-0.15, -1.25),
        (0.85, -0.95),
    ]
    return [
        [round(lat + oy * dlat, 6), round(lng + ox * dlng, 6)]
        for oy, ox in offsets
    ]


def predict_landslide_risk(
    latitude: float,
    longitude: float,
    rainfall_mm: float,
    soil_moisture_pct: float,
    slope_angle_deg: float,
    ground_movement_mm: float,
    historical_landslide_index: float,
) -> LandslidePrediction:
    """
    Hyperlocal multi-factor landslide prediction + Explainable AI (XAI) attribution.
    Combines hydrometeorological triggers, terrain susceptibility, and ground deformation.
    """
    # Normalized feature hazard components (0..1)
    f_rain = min(1.0, rainfall_mm / 220.0)
    f_soil = min(1.0, soil_moisture_pct / 95.0)
    f_slope = min(1.0, max(0.0, (slope_angle_deg - 10.0) / 45.0))
    f_move = min(1.0, ground_movement_mm / 35.0)
    f_hist = min(1.0, max(0.0, historical_landslide_index))

    # Weighted non-linear risk score inspired by XGBoost / Ensemble susceptibility curves
    weights = {
        "rainfall": 0.31,
        "soil_moisture": 0.24,
        "slope_angle": 0.21,
        "ground_movement": 0.15,
        "historical": 0.09,
    }

    contributions = {
        "rainfall": f_rain * weights["rainfall"],
        "soil_moisture": f_soil * weights["soil_moisture"],
        "slope_angle": f_slope * weights["slope_angle"],
        "ground_movement": f_move * weights["ground_movement"],
        "historical": f_hist * weights["historical"],
    }

    # Compound saturation interaction boost when high rain meets saturated steep slope
    synergy_boost = 0.14 * (f_rain * f_soil * f_slope)
    raw_score = min(0.99, sum(contributions.values()) + synergy_boost)
    probability = max(5, min(99, round(raw_score * 100)))

    risk_level, risk_label = classify_risk(probability)

    # Confidence increases when multiple independent data streams agree
    active_signals = sum(1 for v in [f_rain, f_soil, f_slope, f_move, f_hist] if v >= 0.4)
    confidence_score = round(min(97.5, 76.0 + active_signals * 3.8 + f_hist * 4.0), 1)

    # Normalize XAI contributions to sum cleanly near 100% of explained risk
    total_contrib = sum(contributions.values()) or 1e-6
    xai_rain = round((contributions["rainfall"] / total_contrib) * 100)
    xai_soil = round((contributions["soil_moisture"] / total_contrib) * 100)
    xai_slope = round((contributions["slope_angle"] / total_contrib) * 100)
    xai_move = round((contributions["ground_movement"] / total_contrib) * 100)
    xai_hist = max(1, 100 - (xai_rain + xai_soil + xai_slope + xai_move))

    # Predicted runout / affected area in hectares
    predicted_area_ha = round(
        max(0.4, 0.5 + (probability / 100.0) * 2.8 + f_slope * 0.9), 2
    )

    # Human-readable trigger summary
    triggers = []
    if f_rain >= 0.55:
        triggers.append("High rainfall")
    if f_soil >= 0.60:
        triggers.append("soil saturation")
    if f_slope >= 0.55:
        triggers.append("slope instability")
    if f_move >= 0.45:
        triggers.append("ground movement")
    if not triggers:
        triggers.append("Baseline terrain & weather monitoring")

    trigger_summary = " + ".join(
        t.capitalize() if idx == 0 else t for idx, t in enumerate(triggers)
    )

    polygon = build_risk_polygon(latitude, longitude, predicted_area_ha)

    return LandslidePrediction(
        risk_probability=probability,
        confidence_score=confidence_score,
        risk_level=risk_level,
        risk_label=risk_label,
        predicted_area_ha=predicted_area_ha,
        trigger_summary=trigger_summary,
        xai_rainfall_pct=xai_rain,
        xai_soil_moisture_pct=xai_soil,
        xai_slope_angle_pct=xai_slope,
        xai_ground_movement_pct=xai_move,
        xai_historical_pct=xai_hist,
        polygon_coords=polygon,
    )
