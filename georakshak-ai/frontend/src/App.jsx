import React, { useCallback, useEffect, useState } from "react";
import AlertSystem from "./components/AlertSystem";
import ControlPanel from "./components/ControlPanel";
import Navbar from "./components/Navbar";
import PredictionDetails from "./components/PredictionDetails";
import RiskMap from "./components/RiskMap";
import { api, getInitialApiKey } from "./services/api";

const INITIAL_FORM = {
  zone_id: 1,
  location_label: "Sinhagad-Khadakwasla Ridge, Maharashtra",
  latitude: 18.5462,
  longitude: 73.8231,
  rainfall_mm: 168,
  soil_moisture_pct: 86,
  slope_angle_deg: 38.5,
  ground_movement_mm: 14.2,
  historical_landslides: 4,
  temperature_c: 23.5,
  pore_pressure_kpa: 34.0,
  use_ground_sensors: true,
};

export default function App() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [apiKey, setApiKey] = useState(getInitialApiKey);
  const [health, setHealth] = useState(null);
  const [zones, setZones] = useState([]);
  const [predictions, setPredictions] = useState([]);
  const [activePrediction, setActivePrediction] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);
  const [error, setError] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isDispatching, setIsDispatching] = useState(false);
  const [mvpStepReached, setMvpStepReached] = useState(4);

  const loadWorkspaceData = useCallback(async (currentKey) => {
    try {
      setError("");
      const healthRes = await api.getHealth();
      setHealth(healthRes);

      const [zonesRes, predsRes, alertsRes] = await Promise.all([
        api.getZones(currentKey),
        api.getPredictions(currentKey, 10),
        api.getAlerts(currentKey, 20),
      ]);
      setZones(zonesRes);
      setPredictions(predsRes);
      if (predsRes.length > 0) {
        setActivePrediction(predsRes[0]);
      }
      setAlerts(alertsRes);
    } catch (err) {
      setError(
        `API / Database connection error: ${err.message}. Ensure FastAPI is running and X-API-Key matches backend .env.`
      );
    }
  }, []);

  useEffect(() => {
    loadWorkspaceData(apiKey);
  }, [apiKey, loadWorkspaceData]);

  const handleApiKeyChange = (nextKey) => {
    setApiKey(nextKey);
    localStorage.setItem("georakshak_api_key", nextKey);
  };

  const handleFormChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSelectZone = (zoneId) => {
    if (!zoneId) {
      setForm((prev) => ({ ...prev, zone_id: null }));
      return;
    }
    const found = zones.find((z) => z.id === zoneId);
    if (!found) return;
    setForm((prev) => ({
      ...prev,
      zone_id: found.id,
      location_label: `${found.name}, ${found.state}`,
      latitude: found.latitude,
      longitude: found.longitude,
      slope_angle_deg: found.slope_deg,
    }));
    setMvpStepReached(2);
  };

  const handleMapClick = useCallback((lat, lon) => {
    setForm((prev) => ({
      ...prev,
      zone_id: null,
      location_label: `Custom Site (${lat}°N, ${lon}°E)`,
      latitude: lat,
      longitude: lon,
    }));
    setMvpStepReached(2);
  }, []);

  const handleRunPrediction = async () => {
    try {
      setIsAnalyzing(true);
      setError("");
      const created = await api.analyzePrediction(form, apiKey);
      setActivePrediction(created);
      setPredictions((prev) => [created, ...prev.slice(0, 9)]);
      setMvpStepReached(4);
    } catch (err) {
      setError(`Prediction failed: ${err.message}`);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleDispatchAlert = async (payload) => {
    try {
      setIsDispatching(true);
      setError("");
      const createdAlert = await api.dispatchAlert(payload, apiKey);
      setAlerts((prev) => [createdAlert, ...prev]);
      setMvpStepReached(5);
    } catch (err) {
      setError(`Alert dispatch failed: ${err.message}`);
    } finally {
      setIsDispatching(false);
    }
  };

  const handleAcknowledgeAlert = async (alertId) => {
    try {
      setError("");
      const updated = await api.acknowledgeAlert(
        alertId,
        { acknowledged_by: "District Command Centre", status: "ACKNOWLEDGED" },
        apiKey
      );
      setAlerts((prev) => prev.map((a) => (a.id === alertId ? updated : a)));
    } catch (err) {
      setError(`Acknowledge failed: ${err.message}`);
    }
  };

  return (
    <div className="app-shell">
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        health={health}
        apiKey={apiKey}
        onApiKeyChange={handleApiKeyChange}
        mvpStepReached={mvpStepReached}
      />

      <main className="main-content">
        {error && (
          <div className="error-banner" role="alert">
            <span>{error}</span>
            <button type="button" className="ack-btn" onClick={() => loadWorkspaceData(apiKey)}>
              Retry Connection
            </button>
          </div>
        )}

        <>
            <div className="dashboard-grid">
              <ControlPanel
                zones={zones}
                form={form}
                onFormChange={handleFormChange}
                onSelectZone={handleSelectZone}
                onRunPrediction={handleRunPrediction}
                isAnalyzing={isAnalyzing}
              />
              <RiskMap prediction={activePrediction} zones={zones} onMapClick={handleMapClick} />
            </div>

            <PredictionDetails prediction={activePrediction} />

            {predictions.length > 1 && (
              <section className="card">
                <div className="card-header" style={{ marginBottom: 8 }}>
                  <h2 className="card-title">Recent Predictions History (PostgreSQL)</h2>
                  <span className="card-subtitle">Click any run to inspect on GIS map</span>
                </div>
                <div className="chip-grid">
                  {predictions.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`chip-btn ${activePrediction?.id === item.id ? "selected" : ""}`}
                      onClick={() => setActivePrediction(item)}
                    >
                      #{item.id} {item.location_label} — {item.risk_probability}% ({item.risk_level})
                    </button>
                  ))}
                </div>
              </section>
            )}

            <AlertSystem
              prediction={activePrediction}
              alerts={alerts}
              onDispatchAlert={handleDispatchAlert}
              onAcknowledgeAlert={handleAcknowledgeAlert}
              isDispatching={isDispatching}
            />
        </>
      </main>
    </div>
  );
}
