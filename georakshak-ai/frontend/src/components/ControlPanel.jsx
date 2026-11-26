import React from "react";
import { Activity, CloudRain, Compass, MountainSnow, Radio, Sliders } from "lucide-react";

export default function ControlPanel({
  zones,
  form,
  onFormChange,
  onSelectZone,
  onRunPrediction,
  isAnalyzing,
}) {
  return (
    <aside className="card">
      <div className="card-header">
        <div>
          <h2 className="card-title">
            <Sliders size={18} color="#10b981" />
            Multi-Source Telemetry
          </h2>
          <p className="card-subtitle">Step 1 &amp; 2: Select location and environmental inputs</p>
        </div>
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="zone-select">
          <span>Monitored Zone Preset</span>
          <span className="form-value">{zones.length} Zones</span>
        </label>
        <select
          id="zone-select"
          className="select-input"
          value={form.zone_id || ""}
          onChange={(e) => onSelectZone(e.target.value ? Number(e.target.value) : null)}
        >
          <option value="">Custom Map Coordinates</option>
          {zones.map((zone) => (
            <option key={zone.id} value={zone.id}>
              {zone.name} ({zone.state})
            </option>
          ))}
        </select>
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="location-label">
          <span>Location Name</span>
        </label>
        <input
          id="location-label"
          type="text"
          className="text-input"
          value={form.location_label}
          onChange={(e) => onFormChange("location_label", e.target.value)}
        />
      </div>

      <div className="form-group coords-row">
        <div>
          <label className="form-label" htmlFor="lat-input">
            <span>Latitude (°N)</span>
          </label>
          <input
            id="lat-input"
            type="number"
            step="0.0001"
            className="text-input"
            value={form.latitude}
            onChange={(e) => onFormChange("latitude", parseFloat(e.target.value) || 0)}
          />
        </div>
        <div>
          <label className="form-label" htmlFor="lon-input">
            <span>Longitude (°E)</span>
          </label>
          <input
            id="lon-input"
            type="number"
            step="0.0001"
            className="text-input"
            value={form.longitude}
            onChange={(e) => onFormChange("longitude", parseFloat(e.target.value) || 0)}
          />
        </div>
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="rainfall-range">
          <span>
            <CloudRain size={13} style={{ verticalAlign: "middle", marginRight: 5 }} />
            24h Rainfall
          </span>
          <span className="form-value">{form.rainfall_mm} mm</span>
        </label>
        <input
          id="rainfall-range"
          type="range"
          min="0"
          max="300"
          step="1"
          value={form.rainfall_mm}
          onChange={(e) => onFormChange("rainfall_mm", Number(e.target.value))}
        />
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="soil-range">
          <span>Soil Saturation / Moisture</span>
          <span className="form-value">{form.soil_moisture_pct}%</span>
        </label>
        <input
          id="soil-range"
          type="range"
          min="10"
          max="100"
          step="1"
          value={form.soil_moisture_pct}
          onChange={(e) => onFormChange("soil_moisture_pct", Number(e.target.value))}
        />
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="slope-range">
          <span>
            <MountainSnow size={13} style={{ verticalAlign: "middle", marginRight: 5 }} />
            Terrain Slope Angle
          </span>
          <span className="form-value">{form.slope_angle_deg}°</span>
        </label>
        <input
          id="slope-range"
          type="range"
          min="5"
          max="65"
          step="0.5"
          value={form.slope_angle_deg}
          onChange={(e) => onFormChange("slope_angle_deg", Number(e.target.value))}
        />
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="movement-range">
          <span>
            <Activity size={13} style={{ verticalAlign: "middle", marginRight: 5 }} />
            Ground Movement (InSAR/Tilt)
          </span>
          <span className="form-value">{form.ground_movement_mm} mm</span>
        </label>
        <input
          id="movement-range"
          type="range"
          min="0"
          max="30"
          step="0.2"
          value={form.ground_movement_mm}
          onChange={(e) => onFormChange("ground_movement_mm", Number(e.target.value))}
        />
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="history-range">
          <span>
            <Compass size={13} style={{ verticalAlign: "middle", marginRight: 5 }} />
            ISRO/GSI Historical Landslides
          </span>
          <span className="form-value">{form.historical_landslides} events</span>
        </label>
        <input
          id="history-range"
          type="range"
          min="0"
          max="10"
          step="1"
          value={form.historical_landslides}
          onChange={(e) => onFormChange("historical_landslides", Number(e.target.value))}
        />
      </div>

      <label className="toggle-row">
        <span>
          <Radio size={14} style={{ verticalAlign: "middle", marginRight: 6, color: "#38bdf8" }} />
          IoT Ground Sensors (Tilt + Pore Pressure)
        </span>
        <input
          type="checkbox"
          checked={form.use_ground_sensors}
          onChange={(e) => onFormChange("use_ground_sensors", e.target.checked)}
        />
      </label>

      <button
        type="button"
        className="primary-btn"
        onClick={onRunPrediction}
        disabled={isAnalyzing}
      >
        {isAnalyzing ? "Running AI Risk Model..." : "Run AI Prediction & Save to PostgreSQL"}
      </button>
    </aside>
  );
}
