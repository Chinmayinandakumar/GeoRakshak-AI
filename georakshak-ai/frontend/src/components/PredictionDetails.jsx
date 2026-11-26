import React from "react";
import {
  AlertTriangle,
  BrainCircuit,
  Building2,
  Gauge,
  GraduationCap,
  Home,
  Hospital,
  MapPin,
  Route,
  Zap,
} from "lucide-react";

export default function PredictionDetails({ prediction }) {
  if (!prediction) {
    return (
      <section className="card">
        <p className="card-subtitle">Run an AI prediction to inspect hyperlocal risk and impact analysis.</p>
      </section>
    );
  }

  const impact = prediction.impact || {};

  return (
    <div className="two-col-grid">
      {/* Prediction Details + Impact on Surroundings (Slide 4) */}
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <Gauge size={18} color="#38bdf8" />
              Prediction Details
            </h2>
            <p className="card-subtitle">{prediction.location_label}</p>
          </div>
          <span className={`risk-badge risk-${prediction.risk_level}`}>{prediction.risk_level}</span>
        </div>

        <div className="detail-list">
          <div className="detail-row">
            <span className="detail-key">
              <MapPin size={14} color="#38bdf8" />
              Location
            </span>
            <span className="detail-val">
              {prediction.latitude.toFixed(4)}° N, {prediction.longitude.toFixed(4)}° E
            </span>
          </div>

          <div className="detail-row" style={{ flexDirection: "column", alignItems: "stretch" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span className="detail-key">
                <AlertTriangle size={14} color="#ef4444" />
                Risk Probability (Confidence {prediction.confidence_score}%)
              </span>
              <span className="detail-val" style={{ color: "#fca5a5" }}>
                {prediction.risk_probability}%
              </span>
            </div>
            <div className="prob-bar-track">
              <div className="prob-bar-fill" style={{ width: `${prediction.risk_probability}%` }} />
            </div>
          </div>

          <div className="detail-row">
            <span className="detail-key">Predicted Area</span>
            <span className="detail-val">{prediction.predicted_area_ha} hectares</span>
          </div>

          <div className="detail-row">
            <span className="detail-key">Nearby Households</span>
            <span className="detail-val">{impact.households_affected ?? 0}</span>
          </div>

          <div className="detail-row">
            <span className="detail-key">Nearby Road</span>
            <span className="detail-val">{impact.nearest_road_m ?? 0} m</span>
          </div>

          <div className="detail-row">
            <span className="detail-key">
              <Zap size={14} color="#facc15" />
              Trigger
            </span>
            <span className="detail-val" style={{ fontFamily: "inherit", fontSize: "0.8rem" }}>
              {prediction.trigger_summary}
            </span>
          </div>
        </div>

        <h3 style={{ margin: "18px 0 6px", fontSize: "0.92rem" }}>Impact on Surroundings</h3>
        <div className="impact-grid">
          <div className="impact-tile">
            <Home size={18} color="#f59e0b" />
            <div className="impact-num">{impact.households_affected ?? 0}</div>
            <div className="impact-label">Households</div>
          </div>
          <div className="impact-tile">
            <GraduationCap size={18} color="#a855f7" />
            <div className="impact-num">{impact.schools_affected ?? 0}</div>
            <div className="impact-label">School</div>
          </div>
          <div className="impact-tile">
            <Route size={18} color="#facc15" />
            <div className="impact-num">{impact.road_segment_km ?? 0} km</div>
            <div className="impact-label">Road Segment</div>
          </div>
          <div className="impact-tile">
            <Hospital size={18} color="#22c55e" />
            <div className="impact-num">{impact.hospitals_affected ?? 0}</div>
            <div className="impact-label">Hospital</div>
          </div>
          <div className="impact-tile">
            <Building2 size={18} color="#38bdf8" />
            <div className="impact-num">{impact.estimated_population ?? 0}</div>
            <div className="impact-label">Est. Citizens</div>
          </div>
        </div>
      </section>

      {/* Explainable AI — Why the Risk? (Slide 4) */}
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <BrainCircuit size={18} color="#10b981" />
              Explainable AI — Why the Risk?
            </h2>
            <p className="card-subtitle">
              Real-time factor contribution breakdown from multi-source telemetry
            </p>
          </div>
        </div>

        <div className="xai-list">
          {(prediction.xai_contributions || []).map((item) => (
            <div key={item.factor}>
              <div className="xai-row-top">
                <span>
                  <strong>{item.factor}</strong>{" "}
                  <span style={{ color: "#94a3b8", fontSize: "0.76rem" }}>({item.raw_value})</span>
                </span>
                <span className="xai-pct">+{item.contribution_pct}%</span>
              </div>
              <div className="xai-track">
                <div
                  className="xai-fill"
                  style={{ width: `${Math.min(100, item.contribution_pct * 2.2)}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        <div
          style={{
            marginTop: 18,
            padding: 12,
            borderRadius: 10,
            background: "rgba(6, 19, 36, 0.62)",
            border: "1px solid rgba(148, 163, 184, 0.16)",
            fontSize: "0.8rem",
            color: "#cbd5e1",
          }}
        >
          <strong style={{ color: "#38bdf8" }}>Critical Infrastructure Exposure:</strong>{" "}
          {impact.critical_infrastructure || "Local utilities and hill corridor access road"}
        </div>
      </section>
    </div>
  );
}
