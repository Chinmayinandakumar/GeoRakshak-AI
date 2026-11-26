-- GeoRakshak AI — PostgreSQL Database Schema
-- Smart India Hackathon 2026 | AI-Based Early Warning & Landslide Risk Monitoring System

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Monitored Landslide-Prone Zones
CREATE TABLE IF NOT EXISTS monitoring_zones (
    id SERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    region VARCHAR(150) NOT NULL,
    state VARCHAR(100) NOT NULL,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    elevation_m DOUBLE PRECISION NOT NULL DEFAULT 600.0,
    slope_deg DOUBLE PRECISION NOT NULL DEFAULT 28.0,
    baseline_susceptibility VARCHAR(32) NOT NULL DEFAULT 'HIGH',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_monitoring_zones_coords
    ON monitoring_zones (latitude, longitude);

-- 2. AI Risk Predictions & Explainable AI (XAI) Breakdown
CREATE TABLE IF NOT EXISTS predictions (
    id SERIAL PRIMARY KEY,
    zone_id INTEGER REFERENCES monitoring_zones(id) ON DELETE SET NULL,
    location_label VARCHAR(180) NOT NULL,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,

    -- Multi-source environmental & sensor inputs
    rainfall_mm DOUBLE PRECISION NOT NULL,
    soil_moisture_pct DOUBLE PRECISION NOT NULL,
    slope_angle_deg DOUBLE PRECISION NOT NULL,
    ground_movement_mm DOUBLE PRECISION NOT NULL,
    historical_landslides INTEGER NOT NULL DEFAULT 0,
    temperature_c DOUBLE PRECISION NOT NULL DEFAULT 24.0,
    pore_pressure_kpa DOUBLE PRECISION NOT NULL DEFAULT 18.0,

    -- AI model outputs
    risk_probability INTEGER NOT NULL CHECK (risk_probability >= 0 AND risk_probability <= 100),
    confidence_score DOUBLE PRECISION NOT NULL CHECK (confidence_score >= 0 AND confidence_score <= 100),
    risk_level VARCHAR(20) NOT NULL CHECK (risk_level IN ('NORMAL', 'WATCH', 'WARNING', 'CRITICAL')),
    predicted_area_ha DOUBLE PRECISION NOT NULL,
    trigger_summary TEXT NOT NULL,

    -- JSON payloads for Explainable AI & GIS visualization
    xai_contributions JSONB NOT NULL,
    risk_polygon_geojson JSONB NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_predictions_risk_level
    ON predictions (risk_level, created_at DESC);

-- 3. Hyperlocal Impact Analysis (Surroundings & Assets)
CREATE TABLE IF NOT EXISTS impact_assessments (
    id SERIAL PRIMARY KEY,
    prediction_id INTEGER NOT NULL UNIQUE REFERENCES predictions(id) ON DELETE CASCADE,
    households_affected INTEGER NOT NULL DEFAULT 0,
    schools_affected INTEGER NOT NULL DEFAULT 0,
    hospitals_affected INTEGER NOT NULL DEFAULT 0,
    road_segment_km DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    nearest_road_m INTEGER NOT NULL DEFAULT 0,
    critical_infrastructure TEXT NOT NULL,
    estimated_population INTEGER NOT NULL DEFAULT 0,
    assets_geojson JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Early Warning & Alert Dispatch Log
CREATE TABLE IF NOT EXISTS alerts (
    id SERIAL PRIMARY KEY,
    prediction_id INTEGER REFERENCES predictions(id) ON DELETE SET NULL,
    zone_name VARCHAR(180) NOT NULL,
    risk_level VARCHAR(20) NOT NULL CHECK (risk_level IN ('NORMAL', 'WATCH', 'WARNING', 'CRITICAL')),
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    recommended_action TEXT NOT NULL,
    distance_m INTEGER NOT NULL DEFAULT 500,
    channels JSONB NOT NULL,
    recipients JSONB NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'DISPATCHED' CHECK (status IN ('DISPATCHED', 'ACKNOWLEDGED', 'RESOLVED')),
    acknowledged_by VARCHAR(120),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    acknowledged_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_alerts_status_created
    ON alerts (status, created_at DESC);

-- Seed Initial Monitoring Zones across India
INSERT INTO monitoring_zones (name, region, state, latitude, longitude, elevation_m, slope_deg, baseline_susceptibility)
VALUES
    ('Sinhagad-Khadakwasla Ridge', 'Pune Western Ghats', 'Maharashtra', 18.5462, 73.8231, 740.0, 38.5, 'CRITICAL'),
    ('Munnar Tea Escarpment', 'Idukki Hills', 'Kerala', 10.0889, 77.0595, 1532.0, 34.0, 'HIGH'),
    ('Joshimath Slope Sector B', 'Chamoli Garhwal', 'Uttarakhand', 30.5506, 79.5660, 1875.0, 41.2, 'CRITICAL'),
    ('Kalimpong Ridge Corridor', 'Darjeeling Himalayas', 'West Bengal', 27.0594, 88.4695, 1247.0, 33.4, 'HIGH'),
    ('Meppadi Valley Zone', 'Wayanad Hills', 'Kerala', 11.5553, 76.1342, 910.0, 35.8, 'CRITICAL')
ON CONFLICT DO NOTHING;
