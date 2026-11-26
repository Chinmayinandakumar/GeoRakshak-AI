const DEFAULT_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";
const DEFAULT_API_KEY = import.meta.env.VITE_API_KEY || "georakshak-sih-2026-secret-key";

export function getInitialApiKey() {
  return localStorage.getItem("georakshak_api_key") || DEFAULT_API_KEY;
}

async function request(path, { method = "GET", body = null, apiKey = DEFAULT_API_KEY } = {}) {
  const headers = {
    "Content-Type": "application/json",
  };
  if (apiKey) {
    headers["X-API-Key"] = apiKey;
  }

  const response = await fetch(`${DEFAULT_BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    let detail = `HTTP ${response.status}`;
    try {
      const errData = await response.json();
      detail = errData.detail || detail;
    } catch {
      // keep status text
    }
    throw new Error(detail);
  }
  return response.json();
}

export const api = {
  getHealth: () => request("/api/health"),
  getZones: (apiKey) => request("/api/zones", { apiKey }),
  getPredictions: (apiKey, limit = 10) => request(`/api/predictions?limit=${limit}`, { apiKey }),
  analyzePrediction: (payload, apiKey) =>
    request("/api/predictions/analyze", { method: "POST", body: payload, apiKey }),
  getAlerts: (apiKey, limit = 20) => request(`/api/alerts?limit=${limit}`, { apiKey }),
  dispatchAlert: (payload, apiKey) =>
    request("/api/alerts/dispatch", { method: "POST", body: payload, apiKey }),
  acknowledgeAlert: (alertId, payload, apiKey) =>
    request(`/api/alerts/${alertId}/acknowledge`, { method: "PATCH", body: payload, apiKey }),
};
