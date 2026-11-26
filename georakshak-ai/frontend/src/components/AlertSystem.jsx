import React, { useState } from "react";
import { BellRing, CheckCircle2, Send, Smartphone } from "lucide-react";

const RISK_TIERS = [
  { level: 1, code: "NORMAL", action: "No immediate action." },
  { level: 2, code: "WATCH", action: "Monitor conditions and rainfall." },
  { level: 3, code: "WARNING", action: "Notify authorities and vulnerable communities." },
  { level: 4, code: "CRITICAL", action: "Immediate emergency response." },
];

const CHANNELS = [
  "Mobile App",
  "SMS",
  "Push Notification",
  "Authority Dashboard",
  "GIS Command Centre",
  "Satellite / Comm Infrastructure",
];

const RECIPIENTS = [
  "Citizens (nearby residents)",
  "District Administration",
  "SDRF / NDRF",
  "Highway Department",
  "Emergency Services",
  "Command Centre",
];

export default function AlertSystem({
  prediction,
  alerts,
  onDispatchAlert,
  onAcknowledgeAlert,
  isDispatching,
}) {
  const [selectedChannels, setSelectedChannels] = useState([
    "Mobile App",
    "SMS",
    "Push Notification",
    "Authority Dashboard",
    "GIS Command Centre",
  ]);
  const [selectedRecipients, setSelectedRecipients] = useState(RECIPIENTS);
  const [distanceM, setDistanceM] = useState(500);

  const activeLevel = prediction?.risk_level || "CRITICAL";
  const zoneName = prediction?.location_label || "Sinhagad-Khadakwasla Ridge, Pune";

  const toggleItem = (list, setter, item) => {
    setter(list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  };

  const handleDispatch = () => {
    onDispatchAlert({
      prediction_id: prediction?.id || null,
      zone_name: zoneName,
      risk_level: activeLevel,
      distance_m: distanceM,
      channels: selectedChannels.length ? selectedChannels : ["Authority Dashboard"],
      recipients: selectedRecipients.length ? selectedRecipients : ["Command Centre"],
    });
  };

  const recommendedPreview =
    activeLevel === "CRITICAL"
      ? "Evacuate / Avoid the area."
      : activeLevel === "WARNING"
      ? "Prepare evacuation & avoid hill roads."
      : "Monitor local rainfall advisories.";

  return (
    <section className="card">
      <div className="card-header">
        <div>
          <h2 className="card-title">
            <BellRing size={18} color="#ef4444" />
            Early Warning &amp; Alert System
          </h2>
          <p className="card-subtitle">
            Step 5: 4-tier escalation, multi-channel broadcast, and PostgreSQL audit trail
          </p>
        </div>
        <span className={`risk-badge risk-${activeLevel}`}>Active Tier: {activeLevel}</span>
      </div>

      {/* 4 Risk Levels & Actions */}
      <div className="tier-grid">
        {RISK_TIERS.map((tier) => (
          <div
            key={tier.code}
            className={`tier-card tier-${tier.code} ${activeLevel === tier.code ? "active" : ""}`}
          >
            <div style={{ fontSize: "0.74rem", color: "#94a3b8", fontWeight: 700 }}>
              Level {tier.level}
            </div>
            <div style={{ fontSize: "0.95rem", fontWeight: 800, margin: "3px 0" }}>{tier.code}</div>
            <div style={{ fontSize: "0.76rem", color: "#cbd5e1" }}>{tier.action}</div>
          </div>
        ))}
      </div>

      <div className="two-col-grid" style={{ alignItems: "start", marginBottom: 20 }}>
        <div>
          <div className="form-group">
            <div className="form-label">
              <span>Alert Channels</span>
              <span className="form-value">{selectedChannels.length} selected</span>
            </div>
            <div className="chip-grid">
              {CHANNELS.map((ch) => (
                <button
                  key={ch}
                  type="button"
                  className={`chip-btn ${selectedChannels.includes(ch) ? "selected" : ""}`}
                  onClick={() => toggleItem(selectedChannels, setSelectedChannels, ch)}
                >
                  {ch}
                </button>
              ))}
            </div>
          </div>

          <div className="form-group" style={{ marginTop: 14 }}>
            <div className="form-label">
              <span>Who Gets the Alert?</span>
              <span className="form-value">{selectedRecipients.length} groups</span>
            </div>
            <div className="chip-grid">
              {RECIPIENTS.map((rec) => (
                <button
                  key={rec}
                  type="button"
                  className={`chip-btn ${selectedRecipients.includes(rec) ? "selected" : ""}`}
                  onClick={() => toggleItem(selectedRecipients, setSelectedRecipients, rec)}
                >
                  {rec}
                </button>
              ))}
            </div>
          </div>

          <div className="form-group" style={{ marginTop: 14 }}>
            <label className="form-label" htmlFor="alert-radius">
              <span>Citizen Geofence Radius</span>
              <span className="form-value">{distanceM} m</span>
            </label>
            <input
              id="alert-radius"
              type="range"
              min="100"
              max="3000"
              step="100"
              value={distanceM}
              onChange={(e) => setDistanceM(Number(e.target.value))}
            />
          </div>

          <button
            type="button"
            className={`primary-btn ${activeLevel === "CRITICAL" ? "danger-btn" : ""}`}
            onClick={handleDispatch}
            disabled={isDispatching}
          >
            <Send size={16} />
            {isDispatching ? "Dispatching Alerts..." : `Dispatch ${activeLevel} Early Warning`}
          </button>
        </div>

        {/* Live Mobile Alert Preview (Slide 5) */}
        <div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              fontSize: "0.78rem",
              color: "#94a3b8",
              marginBottom: 8,
            }}
          >
            <Smartphone size={14} />
            Citizen Mobile Push Preview
          </div>
          <div className="phone-mockup">
            <div className="phone-notch" />
            <div className={`phone-alert-header ${activeLevel}`}>
              ⚠ {activeLevel} LANDSLIDE WARNING
            </div>
            <div className="phone-alert-body">
              <p style={{ margin: "0 0 8px", fontWeight: 600 }}>
                High risk zone detected {distanceM} m from your location ({zoneName}).
              </p>
              <p style={{ margin: "0 0 12px", color: "#334155" }}>
                <strong>Recommended action:</strong>
                <br />
                {recommendedPreview}
              </p>
              <div
                style={{
                  background: activeLevel === "CRITICAL" ? "#dc2626" : "#0f172a",
                  color: "#ffffff",
                  textAlign: "center",
                  padding: "8px 10px",
                  borderRadius: 8,
                  fontWeight: 700,
                }}
              >
                View Evacuation Route
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* PostgreSQL Alert Log */}
      <h3 style={{ margin: "8px 0 10px", fontSize: "0.94rem" }}>Dispatched Alert Log (PostgreSQL)</h3>
      <div className="table-scroll">
        <table className="alerts-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Zone</th>
              <th>Level</th>
              <th>Channels</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {alerts.map((alert) => (
              <tr key={alert.id}>
                <td style={{ fontFamily: "var(--font-mono)" }}>#{alert.id}</td>
                <td>
                  <strong>{alert.zone_name}</strong>
                  <div style={{ fontSize: "0.74rem", color: "#94a3b8" }}>{alert.message}</div>
                </td>
                <td>
                  <span className={`risk-badge risk-${alert.risk_level}`}>{alert.risk_level}</span>
                </td>
                <td style={{ fontSize: "0.75rem", color: "#cbd5e1" }}>
                  {(alert.channels || []).join(", ")}
                </td>
                <td>
                  <span style={{ fontWeight: 600, color: alert.status === "ACKNOWLEDGED" ? "#86efac" : "#fde047" }}>
                    {alert.status}
                  </span>
                  {alert.acknowledged_by && (
                    <div style={{ fontSize: "0.72rem", color: "#94a3b8" }}>by {alert.acknowledged_by}</div>
                  )}
                </td>
                <td>
                  {alert.status === "DISPATCHED" ? (
                    <button
                      type="button"
                      className="ack-btn"
                      onClick={() => onAcknowledgeAlert(alert.id)}
                    >
                      <CheckCircle2 size={12} style={{ verticalAlign: "middle", marginRight: 4 }} />
                      Acknowledge
                    </button>
                  ) : (
                    <span style={{ color: "#86efac", fontSize: "0.75rem" }}>Confirmed</span>
                  )}
                </td>
              </tr>
            ))}
            {alerts.length === 0 && (
              <tr>
                <td colSpan={6} style={{ color: "#94a3b8", textAlign: "center" }}>
                  No alerts dispatched yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
