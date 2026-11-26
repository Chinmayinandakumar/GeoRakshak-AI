import React from "react";
import { KeyRound, Mountain, ShieldAlert } from "lucide-react";

const MVP_STEPS = [
  "Select Location",
  "Get Data (Rainfall + Terrain)",
  "AI Risk Prediction",
  "Map Risk Zone + Assets",
  "Send Alert",
];

export default function Navbar({
  activeTab,
  setActiveTab,
  health,
  apiKey,
  onApiKeyChange,
  mvpStepReached,
}) {
  const dbConnected = Boolean(health?.database?.connected);
  const dialect = health?.database?.dialect || "postgresql";

  return (
    <header className="navbar">
      <div className="navbar-top">
        <div className="brand-group">
          <div className="brand-logo" aria-hidden="true">
            <Mountain size={24} strokeWidth={2.4} />
          </div>
          <div>
            <h1 className="brand-title">
              GeoRakshak <span>AI</span>
            </h1>
            <p className="brand-subtitle">
              AI-Based Early Warning &amp; Landslide Risk Monitoring • Predict. Localize. Warn. Protect.
            </p>
          </div>
        </div>

        <div className="nav-actions">
          <div className="tab-group" role="tablist">
            <button
              type="button"
              className={`tab-btn ${activeTab === "dashboard" ? "active" : ""}`}
              onClick={() => setActiveTab("dashboard")}
            >
              <ShieldAlert size={15} />
              Command Dashboard
            </button>
          </div>

          <label className="api-key-box" title="FastAPI X-API-Key Header">
            <KeyRound size={14} color="#10b981" />
            <input
              type="password"
              value={apiKey}
              onChange={(e) => onApiKeyChange(e.target.value)}
              placeholder="X-API-Key"
              aria-label="FastAPI Key"
            />
          </label>

          <div className="status-pill" title="FastAPI + PostgreSQL Connection">
            <span className={`status-dot ${dbConnected ? "ok" : "err"}`} />
            <span>{dbConnected ? `FastAPI + ${dialect.toUpperCase()}` : "Backend Offline"}</span>
          </div>
        </div>
      </div>

      <div className="mvp-bar">
        <div className="mvp-steps" aria-label="Hackathon MVP Pipeline">
          {MVP_STEPS.map((label, idx) => (
            <div key={label} className={`mvp-step ${idx + 1 <= mvpStepReached ? "done" : ""}`}>
              <span className="mvp-num">{idx + 1}</span>
              <span>{label}</span>
            </div>
          ))}
        </div>
        <span className="sih-badge">Smart India Hackathon 2026</span>
      </div>
    </header>
  );
}
