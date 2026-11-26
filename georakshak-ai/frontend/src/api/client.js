const DEFAULT_BASE_URL = import.meta.env.VITE_API_BASE_URL || "";
const DEFAULT_API_KEY =
  import.meta.env.VITE_API_KEY || "georakshak-sih-2026-secret-key";

export function getStoredApiKey() {
  return localStorage.getItem("georakshak_api_key") || DEFAULT_API_KEY;
}

export function setStoredApiKey(key) {
  localStorage.setItem("georakshak_api_key", key);
}

async function apiRequest(path, options = {}) {
  const apiKey = getStoredApiKey();
  const headers = {
    "Content-Type": "application/json",
    "X-API-Key": apiKey,
    ...(options.headers || {}),
  };

  const response = await fetch(`${DEFAULT_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let message = `HTTP ${response.status}`;
    try {
      const err = await response.json();
      message = err.detail || message;
    } catch {
      // ignore non-JSON error body
    }
    throw new Error(message);
  }

  if (response.status === 204) {
    return null;
  }
  return response.json();
}

export const api = {
  health: () => apiRequest("/health"),
  listZones: () => apiRequest("/api/zones"),
  runPrediction: (payload) =>
    apiRequest("/api/predict", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  deleteZone: (zoneId) =>
    apiRequest(`/api/zones/${zoneId}`, { method: "DELETE" }),
  listAlerts: () => apiRequest("/api/alerts"),
  dispatchAlert: (payload) =>
    apiRequest("/api/alerts/dispatch", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  acknowledgeAlert: (alertId, acknowledgedBy) =>
    apiRequest(`/api/alerts/${alertId}/acknowledge`, {
      method: "PATCH",
      body: JSON.stringify({ acknowledged_by: acknowledgedBy }),
    }),
  listSensors: (zoneId) =>
    apiRequest(zoneId ? `/api/sensors?zone_id=${zoneId}` : "/api/sensors"),
  ingestSensor: (payload) =>
    apiRequest("/api/sensors", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  listSubscribers: () => apiRequest("/api/subscribers"),
  createSubscriber: (payload) =>
    apiRequest("/api/subscribers", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};
