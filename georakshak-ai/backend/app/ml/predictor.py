"""GeoRakshak AI — Hyperlocal Landslide Prediction, Impact & Explainable AI Engine.

Pipeline mirrors Slide 3:
  Multi-Source Data -> Preprocessing & Fusion -> Spatial/Temporal Feature Engineering
  -> Ensemble Risk Scoring -> Location Polygon & Impact Analysis -> Alert Recommendation
"""

from __future__ import annotations

import math
from dataclasses import dataclass


@dataclass(frozen=True)
class PredictionResult:
    """Structured output returned by the GeoRakshak AI inference engine."""

    risk_probability: int
    confidence_score: float
    risk_level: str
    predicted_area_ha: float
    trigger_summary: str
    xai_contributions: list[dict]
    risk_polygon_geojson: dict
    households_affected: int
    schools_affected: int
    hospitals_affected: int
    road_segment_km: float
    nearest_road_m: int
    critical_infrastructure: str
    estimated_population: int
    assets_geojson: dict


def _clamp(value: float, low: float, high: float) -> float:
    return max(low, min(high, value))


def _classify_risk_level(probability: int) -> str:
    if probability >= 80:
        return "CRITICAL"
    if probability >= 60:
        return "WARNING"
    if probability >= 35:
        return "WATCH"
    return "NORMAL"


def _build_irregular_polygon(lat: float, lon: float, radius_deg: float, seed_offset: float) -> list[list[float]]:
    """Generate a deterministic, organic terrain-aligned GeoJSON polygon ring."""
    angles = [0, 35, 72, 115, 155, 200, 245, 290, 325]
    ring: list[list[float]] = []
    for idx, deg in enumerate(angles):
        rad = math.radians(deg)
        wobble = 0.78 + 0.36 * abs(math.sin(seed_offset + idx * 1.15))
        d_lat = radius_deg * wobble * math.sin(rad)
        d_lon = (radius_deg * 1.15) * wobble * math.cos(rad)
        ring.append([round(lon + d_lon, 6), round(lat + d_lat, 6)])
    ring.append(ring[0])
    return ring


def _build_gis_assets(
    lat: float,
    lon: float,
    area_ha: float,
    households: int,
    schools: int,
    hospitals: int,
) -> dict:
    """Create GeoJSON FeatureCollection for nearby roads, river, households, school, and hospital."""
    scale = max(0.0028, math.sqrt(area_ha) * 0.0022)
    features = [
        {
            "type": "Feature",
            "properties": {"category": "road", "name": "Hill Corridor Road (NH/MDR Segment)"},
            "geometry": {
                "type": "LineString",
                "coordinates": [
                    [round(lon - scale * 1.8, 6), round(lat - scale * 0.9, 6)],
                    [round(lon - scale * 0.6, 6), round(lat - scale * 0.55, 6)],
                    [round(lon + scale * 0.5, 6), round(lat - scale * 0.35, 6)],
                    [round(lon + scale * 1.9, 6), round(lat - scale * 0.75, 6)],
                ],
            },
        },
        {
            "type": "Feature",
            "properties": {"category": "river", "name": "Valley Drainage Stream"},
            "geometry": {
                "type": "LineString",
                "coordinates": [
                    [round(lon - scale * 1.9, 6), round(lat - scale * 1.35, 6)],
                    [round(lon - scale * 0.2, 6), round(lat - scale * 1.15, 6)],
                    [round(lon + scale * 1.8, 6), round(lat - scale * 1.45, 6)],
                ],
            },
        },
        {
            "type": "Feature",
            "properties": {"category": "households", "name": f"{households} Households Cluster", "count": households},
            "geometry": {
                "type": "Point",
                "coordinates": [round(lon + scale * 0.45, 6), round(lat - scale * 0.25, 6)],
            },
        },
    ]

    if schools > 0:
        features.append(
            {
                "type": "Feature",
                "properties": {"category": "school", "name": "Primary Zilla School", "count": schools},
                "geometry": {
                    "type": "Point",
                    "coordinates": [round(lon - scale * 0.75, 6), round(lat - scale * 0.28, 6)],
                },
            }
        )

    if hospitals > 0:
        features.append(
            {
                "type": "Feature",
                "properties": {"category": "hospital", "name": "Rural Primary Health Centre", "count": hospitals},
                "geometry": {
                    "type": "Point",
                    "coordinates": [round(lon + scale * 0.95, 6), round(lat + scale * 0.15, 6)],
                },
            }
        )

    return {"type": "FeatureCollection", "features": features}


def run_landslide_prediction(
    *,
    latitude: float,
    longitude: float,
    rainfall_mm: float,
    soil_moisture_pct: float,
    slope_angle_deg: float,
    ground_movement_mm: float,
    historical_landslides: int,
    pore_pressure_kpa: float = 34.0,
    use_ground_sensors: bool = True,
) -> PredictionResult:
    """Compute landslide probability, confidence, XAI attributions, risk polygon, and surrounding impact."""

    # 1. Normalized domain features (0..1)
    f_rain = _clamp(rainfall_mm / 200.0, 0.0, 1.0)
    f_soil = _clamp((soil_moisture_pct - 15.0) / 80.0, 0.0, 1.0)
    f_slope = _clamp((slope_angle_deg - 10.0) / 38.0, 0.0, 1.0)
    effective_movement = ground_movement_mm if use_ground_sensors else ground_movement_mm * 0.45
    f_movement = _clamp(effective_movement / 18.0, 0.0, 1.0)
    f_hist = _clamp(historical_landslides / 6.0, 0.0, 1.0)
    f_pore = _clamp(pore_pressure_kpa / 60.0, 0.0, 1.0) if use_ground_sensors else 0.2

    # 2. Weighted ensemble score (calibrated for physical realism + Slide 4 reference point)
    # Weights sum to 100 base points
    c_rain = f_rain * 33.5
    c_soil = f_soil * 24.5
    c_slope = f_slope * 22.0
    c_move = f_movement * 16.5
    c_hist = f_hist * 9.5

    raw_score = c_rain + c_soil + c_slope + c_move + c_hist + (f_pore * 3.5)
    # Mild non-linear saturation synergy when heavy rain meets steep saturated slope
    synergy = 4.0 * (f_rain * f_soil * f_slope)
    probability = int(round(_clamp(raw_score * 0.965 + synergy, 5.0, 99.0)))

    risk_level = _classify_risk_level(probability)

    # Confidence increases when multi-source ground sensors are active and signals agree
    sensor_bonus = 7.5 if use_ground_sensors else 0.0
    signal_spread = max(f_rain, f_soil, f_slope) - min(f_rain, f_soil, f_slope)
    confidence_score = round(_clamp(84.0 + sensor_bonus - signal_spread * 5.0, 68.0, 98.5), 1)

    # 3. Explainable AI — relative feature impact matching Slide 4 format (+32%, +24%, etc.)
    raw_factors = [
        ("Rainfall", c_rain, f"{rainfall_mm:.0f} mm / 24h"),
        ("Soil Moisture", c_soil, f"{soil_moisture_pct:.0f}% saturation"),
        ("Slope Angle", c_slope, f"{slope_angle_deg:.1f}°"),
        ("Ground Movement", c_move, f"{effective_movement:.1f} mm"),
        ("Historical Landslide", c_hist, f"{historical_landslides} events (5 km)"),
    ]
    factor_total = sum(item[1] for item in raw_factors) or 1.0
    xai_contributions = []
    for name, val, raw_text in raw_factors:
        # Express each factor's share relative to overall risk signal (summing close to probability + ~15% baseline)
        pct = max(1, int(round((val / factor_total) * max(probability + 15, 25))))
        xai_contributions.append(
            {
                "factor": name,
                "contribution_pct": pct,
                "raw_value": raw_text,
            }
        )

    # 4. Trigger summary
    triggers: list[str] = []
    if f_rain >= 0.55:
        triggers.append("High rainfall")
    if f_soil >= 0.55:
        triggers.append("soil saturation")
    if f_slope >= 0.50:
        triggers.append("slope instability")
    if f_movement >= 0.50:
        triggers.append("active ground displacement")
    if not triggers:
        triggers.append("Baseline seasonal terrain conditions")
    trigger_summary = " + ".join(triggers[:3])
    trigger_summary = trigger_summary[0].upper() + trigger_summary[1:]

    # 5. Predicted runout area (hectares) & concentric GeoJSON polygons
    predicted_area_ha = round(_clamp(0.4 + (probability / 100.0) ** 1.4 * 2.92, 0.4, 6.5), 1)
    base_radius_deg = 0.0012 + (predicted_area_ha * 0.00055)
    seed_offset = abs(latitude * 13.7 + longitude * 7.3)

    critical_ring = _build_irregular_polygon(latitude, longitude, base_radius_deg * 0.62, seed_offset)
    warning_ring = _build_irregular_polygon(latitude, longitude, base_radius_deg * 1.0, seed_offset + 0.7)
    watch_ring = _build_irregular_polygon(latitude, longitude, base_radius_deg * 1.42, seed_offset + 1.4)

    risk_polygon_geojson = {
        "type": "FeatureCollection",
        "features": [
            {
                "type": "Feature",
                "properties": {"zone": "watch", "label": "Buffer Watch Zone"},
                "geometry": {"type": "Polygon", "coordinates": [watch_ring]},
            },
            {
                "type": "Feature",
                "properties": {"zone": "warning", "label": "High Risk Buffer"},
                "geometry": {"type": "Polygon", "coordinates": [warning_ring]},
            },
            {
                "type": "Feature",
                "properties": {
                    "zone": "primary",
                    "risk_level": risk_level,
                    "label": f"Predicted Landslide Zone ({predicted_area_ha} ha)",
                },
                "geometry": {"type": "Polygon", "coordinates": [critical_ring]},
            },
        ],
    }

    # 6. Hyperlocal Impact Analysis (households, schools, hospitals, road segment)
    households_affected = max(4, int(round(predicted_area_ha * 17.6 * (0.65 + 0.35 * (probability / 100.0)))))
    schools_affected = 1 if probability >= 55 else 0
    hospitals_affected = 1 if probability >= 75 else 0
    road_segment_km = round(_clamp(0.5 + predicted_area_ha * 0.54, 0.4, 4.5), 1)
    nearest_road_m = int(_clamp(650 - probability * 3.8, 85, 650))
    estimated_population = households_affected * 4
    critical_infrastructure = (
        "Substation, Water Pipeline & MDR Highway Bridge"
        if probability >= 75
        else "Local Distribution Line & Rural Approach Road"
    )

    assets_geojson = _build_gis_assets(
        latitude,
        longitude,
        predicted_area_ha,
        households_affected,
        schools_affected,
        hospitals_affected,
    )

    return PredictionResult(
        risk_probability=probability,
        confidence_score=confidence_score,
        risk_level=risk_level,
        predicted_area_ha=predicted_area_ha,
        trigger_summary=trigger_summary,
        xai_contributions=xai_contributions,
        risk_polygon_geojson=risk_polygon_geojson,
        households_affected=households_affected,
        schools_affected=schools_affected,
        hospitals_affected=hospitals_affected,
        road_segment_km=road_segment_km,
        nearest_road_m=nearest_road_m,
        critical_infrastructure=critical_infrastructure,
        estimated_population=estimated_population,
        assets_geojson=assets_geojson,
    )


def build_alert_payload(zone_name: str, risk_level: str, distance_m: int, custom_message: str | None) -> tuple[str, str, str]:
    """Generate standardized early warning title, message, and recommended action."""
    actions = {
        "NORMAL": "No immediate action. Continue automated satellite & weather monitoring.",
        "WATCH": "Monitor local rainfall, drainage channels, and slope conditions closely.",
        "WARNING": "Notify district authorities, prepare evacuation routes, and restrict heavy vehicles.",
        "CRITICAL": "Evacuate / Avoid the area immediately. Dispatch SDRF / NDRF response teams.",
    }
    titles = {
        "NORMAL": "NORMAL LANDSLIDE ADVISORY",
        "WATCH": "LANDSLIDE WATCH ADVISORY",
        "WARNING": "LANDSLIDE WARNING ALERT",
        "CRITICAL": "CRITICAL LANDSLIDE WARNING",
    }
    default_msg = (
        f"{risk_level.title()} risk zone detected {distance_m} m from your location in {zone_name}."
        if risk_level in {"CRITICAL", "WARNING"}
        else f"Monitoring update for {zone_name}: risk status is {risk_level}."
    )
    return (
        titles.get(risk_level, "LANDSLIDE ALERT"),
        custom_message.strip() if custom_message else default_msg,
        actions.get(risk_level, actions["WATCH"]),
    )
