/* =====================================================
   GEORAKSHAK AI — CORE ENGINE
   Smart India Hackathon 2026
   Predict. Localize. Warn. Protect.
===================================================== */

// Application State
const state = {
    userRole: 'Officer_Command',
    activeLocationIndex: 0,
    rainfall: 82,
    soil: 71,
    slope: 64,
    vibration: 2.8,
    currentRisk: 87,
    currentLevel: 4, // 1: Normal, 2: Watch, 3: Warning, 4: Critical
    mvpStep: 1,
    mapLayers: {
        hazardZone: true,
        assets: true,
        evacRoute: true
    },
    currentBasemap: 'dark',
    apiKey: localStorage.getItem("georakshak_map_api_key") || ""
};

// Monitored Locations Database (from Slide 4 & 5)
const locations = [
    {
        name: "Pune Ghats (Varandha)",
        lat: 18.5462,
        lon: 73.8231,
        risk: "CRITICAL",
        probability: 87,
        confidence: "91.4%",
        area: "2.8 hectares",
        nearbyRoad: "320 m (NH-66 / SH-12)",
        trigger: "High rainfall + soil saturation + slope",
        households: 47,
        schools: 1,
        roadKm: "2.0 km",
        hospitals: 1,
        criticalInfra: "High-tension power line pylon #14 & fresh water culvert",
        xai: { rain: 32, soil: 24, slope: 21, vibration: 16, history: 9 }
    },
    {
        name: "Western Ghats (Shiradi)",
        lat: 12.9234,
        lon: 75.6412,
        risk: "CRITICAL",
        probability: 89,
        confidence: "93.1%",
        area: "3.2 hectares",
        nearbyRoad: "150 m (NH-75 Shiradi Ghat)",
        trigger: "Intense downpour + deep cut slope",
        households: 54,
        schools: 1,
        roadKm: "3.5 km",
        hospitals: 1,
        criticalInfra: "Bridge over stream & fiber optical duct",
        xai: { rain: 35, soil: 26, slope: 20, vibration: 12, history: 7 }
    },
    {
        name: "Kodagu (Madikeri Hills)",
        lat: 12.4244,
        lon: 75.7382,
        risk: "CRITICAL",
        probability: 84,
        confidence: "90.2%",
        area: "2.5 hectares",
        nearbyRoad: "420 m (Madikeri-Mangalore link)",
        trigger: "Prolonged monsoon saturation + debris load",
        households: 62,
        schools: 2,
        roadKm: "2.4 km",
        hospitals: 0,
        criticalInfra: "Municipal water reservoir pipeline",
        xai: { rain: 28, soil: 30, slope: 19, vibration: 14, history: 9 }
    },
    {
        name: "Chikkamagaluru (Mullayanagiri)",
        lat: 13.3908,
        lon: 75.7208,
        risk: "WARNING",
        probability: 68,
        confidence: "88.6%",
        area: "1.6 hectares",
        nearbyRoad: "600 m (Hill station road)",
        trigger: "Soil creep + moderate shower bands",
        households: 28,
        schools: 0,
        roadKm: "1.2 km",
        hospitals: 0,
        criticalInfra: "Communication repeater mast",
        xai: { rain: 24, soil: 22, slope: 26, vibration: 18, history: 10 }
    },
    {
        name: "Shivamogga (Agumbe Ridge)",
        lat: 13.5133,
        lon: 75.0934,
        risk: "WARNING",
        probability: 72,
        confidence: "89.5%",
        area: "2.1 hectares",
        nearbyRoad: "250 m (Ghat hairpin bends)",
        trigger: "High convective precipitation",
        households: 34,
        schools: 1,
        roadKm: "4.0 km",
        hospitals: 0,
        criticalInfra: "Rainforest weather station feeder",
        xai: { rain: 38, soil: 22, slope: 18, vibration: 12, history: 10 }
    },
    {
        name: "Wayanad Corridor (Meppadi)",
        lat: 11.5512,
        lon: 76.1284,
        risk: "CRITICAL",
        probability: 93,
        confidence: "94.8%",
        area: "4.5 hectares",
        nearbyRoad: "180 m (State Highway 59)",
        trigger: "Extreme cloudburst + steep tea estate terrain",
        households: 85,
        schools: 2,
        roadKm: "3.2 km",
        hospitals: 1,
        criticalInfra: "Village primary substation & bridge",
        xai: { rain: 40, soil: 28, slope: 18, vibration: 8, history: 6 }
    }
];

/* =====================================================
   AUTHENTICATION & SESSION
===================================================== */
function completeLogin() {
    const ls = document.getElementById("loginScreen");
    const ap = document.getElementById("app");
    if (ls) ls.style.display = "none";
    if (ap) ap.style.display = "block";

    const usernameInput = document.getElementById("username");
    if (usernameInput && usernameInput.value.trim()) {
        state.userRole = usernameInput.value.trim();
    }

    showToast(`Welcome, ${state.userRole}. Connected to GeoRakshak AI Control Center.`, "success");

    // Initialize map and globes on display when elements have size
    setTimeout(() => {
        initializeLeafletMap();
        initializeHeroGlobe();
        initializeLargeGlobe();
        if (mapInstance) {
            mapInstance.invalidateSize();
        }
    }, 150);

    // Initial sync
    renderHotspotsList();
    selectLocation(0);
    renderMvpStep();
}

function quickLogin(role) {
    state.userRole = role;
    const u = document.getElementById("username");
    if (u) u.value = role;
    completeLogin();
}

function logout() {
    const ls = document.getElementById("loginScreen");
    const ap = document.getElementById("app");
    if (ap) ap.style.display = "none";
    if (ls) ls.style.display = "flex";
    showToast("Logged out of GeoRakshak Control Center.", "normal");
}

// Bind globally so inline handlers and buttons always execute immediately
window.enterApp = completeLogin;
window.completeLogin = completeLogin;
window.quickLogin = quickLogin;
window.logout = logout;
window.initAppEngine = completeLogin;

const loginForm = document.getElementById("loginForm");
if (loginForm) {
    loginForm.addEventListener("submit", function (e) {
        e.preventDefault();
        completeLogin();
    });
}

/* =====================================================
   CLOCK
===================================================== */
function updateClock() {
    const now = new Date();
    const timeStr = now.toLocaleTimeString();
    const clockEl = document.getElementById("clock");
    const phoneTimeEl = document.getElementById("phoneTime");

    if (clockEl) clockEl.innerText = timeStr;
    if (phoneTimeEl) phoneTimeEl.innerText = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}
setInterval(updateClock, 1000);
updateClock();

/* =====================================================
   SENSOR TELEMETRY & AUTO CALCULATION
===================================================== */
let sensorInterval = null;

function startSensorStream() {
    sensorInterval = setInterval(() => {
        // Minor organic fluctuations
        state.rainfall += (Math.random() - 0.5) * 3;
        state.soil += (Math.random() - 0.5) * 1.5;
        state.slope += (Math.random() - 0.5) * 1.2;
        state.vibration += (Math.random() - 0.5) * 0.15;

        // Bounded
        state.rainfall = Math.max(15, Math.min(160, state.rainfall));
        state.soil = Math.max(25, Math.min(100, state.soil));
        state.slope = Math.max(20, Math.min(100, state.slope));
        state.vibration = Math.max(0.5, Math.min(9.0, state.vibration));

        renderSensors();
    }, 3500);
}
startSensorStream();

function renderSensors() {
    const rEl = document.getElementById("rainfall");
    const sEl = document.getElementById("soil");
    const slEl = document.getElementById("slope");
    const vEl = document.getElementById("vibration");

    if (rEl) rEl.innerText = Math.round(state.rainfall);
    if (sEl) sEl.innerText = Math.round(state.soil);
    if (slEl) slEl.innerText = Math.round(state.slope);
    if (vEl) vEl.innerText = state.vibration.toFixed(1);

    const soilProg = document.getElementById("soilProgress");
    const slopeProg = document.getElementById("slopeProgress");
    if (soilProg) soilProg.style.width = Math.round(state.soil) + "%";
    if (slopeProg) slopeProg.style.width = Math.round(state.slope) + "%";

    const radarVal = document.getElementById("radarValue");
    if (radarVal) radarVal.innerText = Math.round(state.rainfall);

    // Dynamic Sensor statuses
    const soilStatus = document.getElementById("soilStatusText");
    if (soilStatus) {
        if (state.soil > 75) soilStatus.innerText = "Critical saturation — shear strength heavily impaired";
        else if (state.soil > 50) soilStatus.innerText = "Moderate moisture accumulation — monitoring drainage";
        else soilStatus.innerText = "Moisture within stable baseline";
    }

    const vibStatus = document.getElementById("vibrationStatusText");
    if (vibStatus) {
        if (state.vibration > 4.5) vibStatus.innerText = "⚠️ High shear tremor detected along bedrock contact";
        else vibStatus.innerText = "Micro-seismic activity within warning limits";
    }
}

function simulateScenario(type) {
    if (type === 'monsoon') {
        state.rainfall = 138;
        state.soil = 94;
        state.slope = 38;
        state.vibration = 4.2;
        showToast("⚠️ Heavy Monsoon Cloudburst scenario injected! Rainfall at 138 mm/h.", "danger");
    } else if (type === 'tremor') {
        state.vibration = 6.4;
        state.slope = 45;
        showToast("📡 Ground Tremor scenario triggered! Peak Particle Velocity: 6.4 mm/s.", "danger");
    } else {
        state.rainfall = 42;
        state.soil = 48;
        state.slope = 78;
        state.vibration = 1.4;
        showToast("☀️ Telemetry reset to normal baseline conditions.", "success");
    }
    renderSensors();
    calculateAndSyncRisk();
}

function adjustRainfall(delta) {
    state.rainfall = Math.max(10, Math.min(220, state.rainfall + delta));
    renderSensors();
    calculateAndSyncRisk();
    showToast(`Rainfall adjusted to ${Math.round(state.rainfall)} mm/h`, "normal");
}

/* =====================================================
   AI RISK ENGINE & EXPLAINABLE AI (SLIDE 4)
===================================================== */
function calculateAndSyncRisk() {
    // Multi-factor weighted regression formula (XGBoost approximation)
    let calculated = (state.rainfall * 0.38) + (state.soil * 0.28) + ((100 - state.slope) * 0.22) + (state.vibration * 2.8);
    calculated = Math.round(Math.max(10, Math.min(98, calculated)));
    state.currentRisk = calculated;

    applyRiskLevel(calculated);
}

function applyRiskLevel(riskScore) {
    const probEl = document.getElementById("riskProbability");
    const riskCircle = document.getElementById("riskCircle");
    const riskText = document.getElementById("riskText");
    const riskMsg = document.getElementById("riskMessage");
    const alertBar = document.getElementById("alertBar");
    const globalAlert = document.getElementById("globalAlert");
    const alertLevelTag = document.getElementById("alertLevelTag");
    const statusLed = document.getElementById("statusLed");

    if (probEl) probEl.innerText = riskScore;

    let color = "#00ff88";
    let level = 1;
    let levelName = "LEVEL 1 • NORMAL";
    let statusText = "LOW RISK";
    let message = "Environmental and terrain indices show nominal stability. Routine satellite and sensor monitoring active.";

    if (riskScore >= 75) {
        level = 4;
        color = "#ff4258";
        levelName = "LEVEL 4 • CRITICAL WARNING";
        statusText = "CRITICAL RISK";
        message = "Multi-sensor triggers detected: Severe precipitation combined with steep topography and critical soil saturation indicate high probability of slope failure. Immediate evacuation recommended.";
    } else if (riskScore >= 55) {
        level = 3;
        color = "#ffaa00";
        levelName = "LEVEL 3 • WARNING";
        statusText = "HIGH WARNING";
        message = "Soil saturation and inclinometer sensors indicate progressive creep along the shear zone. District authorities notified.";
    } else if (riskScore >= 35) {
        level = 2;
        color = "#00eaff";
        levelName = "LEVEL 2 • WATCH";
        statusText = "MODERATE WATCH";
        message = "Elevated rainfall radar returns. Soil moisture rising above normal. Continued observation recommended.";
    }

    state.currentLevel = level;

    if (riskCircle) {
        riskCircle.style.background = `conic-gradient(${color} ${riskScore}%, #16232c 0)`;
        riskCircle.style.boxShadow = `0 0 45px ${color}55`;
    }
    if (statusLed) {
        statusLed.style.background = color;
        statusLed.style.boxShadow = `0 0 15px ${color}`;
    }
    if (riskText) {
        riskText.innerText = statusText;
        riskText.style.color = color;
    }
    if (riskMsg) riskMsg.innerText = message;

    if (alertBar) {
        alertBar.style.borderColor = `${color}66`;
        alertBar.style.background = `${color}14`;
    }
    if (alertLevelTag) alertLevelTag.innerText = `EARLY WARNING PROTOCOL • ${levelName}`;
    if (globalAlert) {
        globalAlert.innerText = level >= 3
            ? `⚠ ACTIVE HAZARD: ${statusText} IN ${locations[state.activeLocationIndex].name.toUpperCase()}`
            : `SYSTEM OPERATIONAL — CONDITIONS CURRENTLY ${statusText}`;
    }

    // Update active level card in Slide 5 Early Warning section
    document.querySelectorAll(".level-card").forEach((c, idx) => {
        c.classList.toggle("active-level", idx + 1 === level);
    });

    // Dynamically recalculate XAI bars based on current sensor influence
    updateXaiBars();
}

function updateXaiBars() {
    const loc = locations[state.activeLocationIndex];
    // Dynamic variance based on real-time sensors
    let rainW = Math.round(loc.xai.rain * (state.rainfall / 82));
    let soilW = Math.round(loc.xai.soil * (state.soil / 71));
    let slopeW = Math.round(loc.xai.slope * (state.slope / 64));
    let vibW = Math.round(loc.xai.vibration * (state.vibration / 2.8));
    let histW = loc.xai.history;

    // Normalize
    const total = rainW + soilW + slopeW + vibW + histW;
    rainW = Math.round((rainW / total) * 100);
    soilW = Math.round((soilW / total) * 100);
    slopeW = Math.round((slopeW / total) * 100);
    vibW = Math.round((vibW / total) * 100);
    histW = 100 - (rainW + soilW + slopeW + vibW);

    setXaiBar("xaiRainVal", "xaiRainBar", rainW);
    setXaiBar("xaiSoilVal", "xaiSoilBar", soilW);
    setXaiBar("xaiSlopeVal", "xaiSlopeBar", slopeW);
    setXaiBar("xaiVibVal", "xaiVibBar", vibW);
    setXaiBar("xaiHistVal", "xaiHistBar", histW);
}

function setXaiBar(valId, barId, val) {
    const vEl = document.getElementById(valId);
    const bEl = document.getElementById(barId);
    if (vEl) vEl.innerText = `+${val}%`;
    if (bEl) bEl.style.width = `${val}%`;
}

function runAI() {
    const btns = [document.getElementById("heroAiBtn"), document.getElementById("runAiBtn")];
    btns.forEach(b => {
        if (b) {
            b.innerText = "⟳ RUNNING XGBOOST INFERENCE...";
            b.disabled = true;
        }
    });

    showToast("Executing multi-spectral feature fusion and spatial neural net...", "normal");

    setTimeout(() => {
        // Run prediction
        const target = locations[state.activeLocationIndex];
        const newProb = Math.min(97, Math.max(58, target.probability + Math.floor((Math.random() - 0.5) * 6)));
        state.currentRisk = newProb;
        applyRiskLevel(newProb);

        const confEl = document.getElementById("aiConfidence");
        if (confEl) confEl.innerText = (90 + Math.random() * 4).toFixed(1) + "%";

        btns.forEach(b => {
            if (b) {
                b.innerText = "✓ AI PREDICTION COMPLETE";
                setTimeout(() => {
                    b.disabled = false;
                    b.innerText = b.id === "heroAiBtn" ? "⚡ RUN AI ANALYSIS" : "⚡ RUN AI PREDICTION NOW";
                }, 2200);
            }
        });

        showToast(`AI inference complete: ${target.name} risk assessed at ${newProb}% probability.`, "success");
    }, 1400);
}

/* =====================================================
   HOTSPOTS & LEAFLET GIS MAP
===================================================== */
let mapInstance = null;
let mapLayers = {
    hazardZone: null,
    assetsGroup: null,
    evacGroup: null
};
let markersList = [];
let tileLayerDark = null;
let tileLayerStreets = null;

function renderHotspotsList() {
    const listEl = document.getElementById("locationList");
    if (!listEl) return;
    listEl.innerHTML = "";

    locations.forEach((loc, idx) => {
        const item = document.createElement("div");
        const statusClass = loc.risk === "CRITICAL" ? "loc-critical" : loc.risk === "WARNING" ? "loc-warning" : "loc-watch";
        item.className = `location-item ${statusClass} ${idx === state.activeLocationIndex ? 'active' : ''}`;
        item.onclick = () => selectLocation(idx);

        item.innerHTML = `
            <i></i>
            <div>
                <strong>${loc.name}</strong>
                <small>${loc.area} • ${loc.households} households</small>
            </div>
            <b>${loc.risk}</b>
        `;
        listEl.appendChild(item);
    });
}

function selectLocation(index) {
    state.activeLocationIndex = index;
    const loc = locations[index];

    // Update list UI active class
    const items = document.querySelectorAll(".location-item");
    items.forEach((item, idx) => {
        item.classList.toggle("active", idx === index);
    });

    // Update Telemetry & Details (Slide 4)
    const coordEl = document.getElementById("coordDisplay");
    const areaEl = document.getElementById("predictedArea");
    const roadEl = document.getElementById("nearbyRoad");
    const trigEl = document.getElementById("triggerSummary");

    if (coordEl) coordEl.innerText = `${loc.lat.toFixed(4)}° N, ${loc.lon.toFixed(4)}° E`;
    if (areaEl) areaEl.innerText = loc.area;
    if (roadEl) roadEl.innerText = loc.nearbyRoad;
    if (trigEl) trigEl.innerText = loc.trigger;

    // Update Impact on Surroundings (Slide 4)
    const hhEl = document.getElementById("impactHouseholds");
    const scEl = document.getElementById("impactSchools");
    const rdEl = document.getElementById("impactRoad");
    const hpEl = document.getElementById("impactHospitals");
    const infEl = document.getElementById("impactInfra");

    if (hhEl) hhEl.innerText = loc.households;
    if (scEl) scEl.innerText = loc.schools;
    if (rdEl) rdEl.innerText = loc.roadKm;
    if (hpEl) hpEl.innerText = loc.hospitals;
    if (infEl) infEl.innerText = loc.criticalInfra;

    // Apply baseline risk
    applyRiskLevel(loc.probability);

    // Pan map
    if (mapInstance) {
        mapInstance.flyTo([loc.lat, loc.lon], 13, { duration: 1.2 });
        drawMapLayersForLocation(loc);
    }
}

// Map Tile Providers (High-Resolution Satellite & Topographic Maps for India)
const TILE_PROVIDERS = {
    dark: {
        name: "CartoDB Dark Matter",
        url: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
        options: {
            attribution: '&copy; <a href="https://carto.com/">CARTO</a> &copy; OpenStreetMap',
            subdomains: 'abcd',
            maxZoom: 19
        }
    },
    satellite: {
        name: "Esri India Satellite Imagery",
        url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        options: {
            attribution: 'Tiles &copy; Esri &mdash; High-Resolution Satellite Remote Sensing',
            maxZoom: 19
        }
    },
    streets: {
        name: "OpenStreetMap India",
        url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
        options: {
            attribution: '&copy; OpenStreetMap contributors',
            maxZoom: 19
        }
    },
    mapbox: {
        name: "Mapbox Satellite Streets",
        url: "https://api.mapbox.com/styles/v1/mapbox/satellite-streets-v12/tiles/{z}/{x}/{y}?access_token=",
        options: {
            attribution: '&copy; <a href="https://www.mapbox.com/">Mapbox</a> &copy; OpenStreetMap',
            tileSize: 512,
            zoomOffset: -1,
            maxZoom: 19
        }
    }
};

let activeBaseTileLayer = null;

function initializeLeafletMap() {
    if (mapInstance) return;
    if (typeof L === "undefined") {
        console.warn("Leaflet library not yet loaded.");
        return;
    }

    mapInstance = L.map("karnatakaMap", {
        center: [locations[0].lat, locations[0].lon],
        zoom: 12,
        zoomControl: true
    });

    // Layer groups
    mapLayers.hazardZone = L.layerGroup().addTo(mapInstance);
    mapLayers.assetsGroup = L.layerGroup().addTo(mapInstance);
    mapLayers.evacGroup = L.layerGroup().addTo(mapInstance);

    // Apply active base map (with API key or Esri Satellite fallback)
    setBaseMap(state.currentBasemap);

    // Add Markers for all monitored hotspots
    locations.forEach((loc, idx) => {
        const markerColor = loc.risk === "CRITICAL" ? "#ff4258" : loc.risk === "WARNING" ? "#ffaa00" : "#00eaff";

        const m = L.circleMarker([loc.lat, loc.lon], {
            radius: 9,
            color: markerColor,
            fillColor: markerColor,
            fillOpacity: 0.85,
            weight: 2
        }).addTo(mapInstance);

        m.bindPopup(`
            <div style="font-family: Orbitron, sans-serif; font-size:12px; margin-bottom:4px; color:${markerColor};">
                ◈ ${loc.name}
            </div>
            <div style="font-size:11px; color:#cad4dc;">
                <b>Risk:</b> ${loc.risk} (${loc.probability}%)<br>
                <b>Area:</b> ${loc.area}<br>
                <b>Assets:</b> ${loc.households} households, ${loc.schools} school<br>
                <button onclick="selectLocation(${idx})" style="margin-top:6px; background:#00eaff; color:#021014; border:none; padding:4px 8px; border-radius:4px; font-weight:bold; cursor:pointer;">
                    Inspect Hotspot →
                </button>
            </div>
        `);

        markersList.push(m);
    });

    drawMapLayersForLocation(locations[0]);
}

function drawMapLayersForLocation(loc) {
    if (!mapInstance) return;

    // Clear previous dynamic layers
    mapLayers.hazardZone.clearLayers();
    mapLayers.assetsGroup.clearLayers();
    mapLayers.evacGroup.clearLayers();

    const center = [loc.lat, loc.lon];

    // 1. Predicted Landslide Zone (Slide 4 visual: 2.8 ha circle / polygon)
    const hazardRadius = 160; // roughly 2.8 - 3.5 hectares
    const hazardColor = loc.risk === "CRITICAL" ? "#ff4258" : "#ffaa00";

    const hazardCircle = L.circle(center, {
        radius: hazardRadius,
        color: hazardColor,
        fillColor: hazardColor,
        fillOpacity: 0.35,
        weight: 2,
        dashArray: "6, 6"
    }).bindPopup(`
        <b>⚠️ Predicted Landslide Failure Cone</b><br>
        Footprint: ${loc.area}<br>
        Trigger: ${loc.trigger}
    `);
    mapLayers.hazardZone.addLayer(hazardCircle);

    // Hazard epicenter pulse
    const epicenter = L.circleMarker(center, {
        radius: 6,
        color: "#ffffff",
        fillColor: hazardColor,
        fillOpacity: 1
    }).bindPopup(`<b>Epicenter:</b> ${loc.lat.toFixed(4)}° N, ${loc.lon.toFixed(4)}° E`);
    mapLayers.hazardZone.addLayer(epicenter);

    // 2. Surrounding Impact Assets (Slide 4: Households, School, Road, Hospital)
    // School
    if (loc.schools > 0) {
        const schoolCoord = [loc.lat + 0.0035, loc.lon + 0.0030];
        const schoolMarker = L.circleMarker(schoolCoord, {
            radius: 8,
            color: "#ff00ea",
            fillColor: "#ff00ea",
            fillOpacity: 0.9
        }).bindPopup(`<b>🏫 Vulnerable Asset: Government Primary School</b><br>Distance from hazard: 410 m<br>Action: Early evacuation alert dispatched.`);
        mapLayers.assetsGroup.addLayer(schoolMarker);
    }

    // Hospital / Clinic
    if (loc.hospitals > 0) {
        const hospCoord = [loc.lat - 0.0040, loc.lon - 0.0035];
        const hospMarker = L.circleMarker(hospCoord, {
            radius: 8,
            color: "#00ff88",
            fillColor: "#00ff88",
            fillOpacity: 0.9
        }).bindPopup(`<b>🏥 Primary Health Center</b><br>Status: Standby for triage & emergency bed intake.`);
        mapLayers.assetsGroup.addLayer(hospMarker);
    }

    // Affected Road Segment (NH / Highway)
    const roadPoly = L.polyline([
        [loc.lat - 0.006, loc.lon - 0.008],
        [loc.lat - 0.002, loc.lon - 0.002],
        [loc.lat + 0.003, loc.lon + 0.004],
        [loc.lat + 0.007, loc.lon + 0.009]
    ], {
        color: "#ff8800",
        weight: 4,
        dashArray: "8, 6"
    }).bindPopup(`<b>🛣️ Affected Road Segment: ${loc.nearbyRoad}</b><br>Risk: Slope debris spillover. Barricade recommended.`);
    mapLayers.assetsGroup.addLayer(roadPoly);

    // 3. Designated Safe Evacuation Corridor (Slide 5 action)
    const evacPoly = L.polyline([
        center,
        [loc.lat + 0.005, loc.lon - 0.006],
        [loc.lat + 0.010, loc.lon - 0.012]
    ], {
        color: "#00ff88",
        weight: 4
    }).bindPopup(`<b>🟢 Designated Evacuation Corridor</b><br>Leads to District Cyclone / Disaster Relief Shelter (2.4 km away).`);
    mapLayers.evacGroup.addLayer(evacPoly);

    // Respect Layer Visibility
    toggleMapLayerVisibility();
}

function toggleMapLayer(layerKey, btn) {
    state.mapLayers[layerKey] = !state.mapLayers[layerKey];
    if (btn) btn.classList.toggle("active", state.mapLayers[layerKey]);
    toggleMapLayerVisibility();
    showToast(`Layer "${layerKey}" ${state.mapLayers[layerKey] ? 'enabled' : 'disabled'}`, "normal");
}

function toggleMapLayerVisibility() {
    if (!mapInstance) return;

    if (state.mapLayers.hazardZone) {
        if (!mapInstance.hasLayer(mapLayers.hazardZone)) mapInstance.addLayer(mapLayers.hazardZone);
    } else {
        if (mapInstance.hasLayer(mapLayers.hazardZone)) mapInstance.removeLayer(mapLayers.hazardZone);
    }

    if (state.mapLayers.assets) {
        if (!mapInstance.hasLayer(mapLayers.assetsGroup)) mapInstance.addLayer(mapLayers.assetsGroup);
    } else {
        if (mapInstance.hasLayer(mapLayers.assetsGroup)) mapInstance.removeLayer(mapLayers.assetsGroup);
    }

    if (state.mapLayers.evacRoute) {
        if (!mapInstance.hasLayer(mapLayers.evacGroup)) mapInstance.addLayer(mapLayers.evacGroup);
    } else {
        if (mapInstance.hasLayer(mapLayers.evacGroup)) mapInstance.removeLayer(mapLayers.evacGroup);
    }
}

function setBaseMap(type) {
    state.currentBasemap = type;
    if (!mapInstance) return;

    if (activeBaseTileLayer && mapInstance.hasLayer(activeBaseTileLayer)) {
        mapInstance.removeLayer(activeBaseTileLayer);
    }

    const provider = TILE_PROVIDERS[type] || TILE_PROVIDERS.dark;
    let tileUrl = provider.url;

    if (type === 'mapbox') {
        const key = state.apiKey;
        if (!key) {
            activeBaseTileLayer = L.tileLayer(TILE_PROVIDERS.satellite.url, TILE_PROVIDERS.satellite.options).addTo(mapInstance);
            return;
        }
        tileUrl = provider.url + key;
    }

    try {
        activeBaseTileLayer = L.tileLayer(tileUrl, provider.options).addTo(mapInstance);
        activeBaseTileLayer.bringToBack();
    } catch (err) {
        console.warn("Tile layer switch failed, falling back to satellite:", err);
        activeBaseTileLayer = L.tileLayer(TILE_PROVIDERS.satellite.url, TILE_PROVIDERS.satellite.options).addTo(mapInstance);
        activeBaseTileLayer.bringToBack();
    }

    // Update active class on toolbar buttons
    const btns = {
        dark: document.getElementById("btnMapDark"),
        satellite: document.getElementById("btnMapSatellite"),
        streets: document.getElementById("btnMapStreets"),
        mapbox: document.getElementById("btnMapMapbox")
    };
    Object.keys(btns).forEach(k => {
        if (btns[k]) btns[k].classList.toggle("active", k === type);
    });

    showToast(`Base Map switched to: ${provider.name}`, "normal");

    setTimeout(() => {
        if (mapInstance) mapInstance.invalidateSize(true);
    }, 150);
}

function viewAllIndia() {
    if (mapInstance) {
        mapInstance.flyTo([22.5, 79.5], 5, { duration: 1.4 });
        showToast("Centering on Indian Subcontinent (All India View)", "normal");
    }
}

function viewWesternGhats() {
    if (mapInstance) {
        mapInstance.flyTo([14.2, 75.6], 7, { duration: 1.2 });
        showToast("Focusing on Western Ghats & Karnataka Highland Escarpments", "normal");
    }
}

function focusActiveLocation() {
    const loc = locations[state.activeLocationIndex];
    if (mapInstance && loc) {
        mapInstance.flyTo([loc.lat, loc.lon], 13, { duration: 1.2 });
        showToast(`Centering on ${loc.name}`, "normal");
    }
}

function openApiKeyModal() {
    const m = document.getElementById("apiKeyModal");
    if (m) {
        m.classList.add("open");
        const inp = document.getElementById("mapApiKeyInput");
        if (inp) inp.value = state.apiKey;
    }
}

function closeApiKeyModal() {
    const m = document.getElementById("apiKeyModal");
    if (m) m.classList.remove("open");
}

function selectProviderPreset(type) {
    document.querySelectorAll(".provider-option").forEach(el => el.classList.remove("selected"));
    const idMap = { satellite: 'optEsri', dark: 'optCarto', streets: 'optOsm', mapbox: 'optMapbox' };
    const selectedEl = document.getElementById(idMap[type]);
    if (selectedEl) selectedEl.classList.add("selected");
    setBaseMap(type);
}

function saveAndApplyApiKey() {
    const inp = document.getElementById("mapApiKeyInput");
    if (inp) {
        const val = inp.value.trim();
        if (val) {
            state.apiKey = val;
            localStorage.setItem("georakshak_map_api_key", val);
            setBaseMap('mapbox');
            showToast("Custom Map API Key applied & saved! Satellite streets map loaded.", "success");
        } else {
            setBaseMap('satellite');
            showToast("Using Esri India Satellite Imagery (no key required)", "normal");
        }
    }
    closeApiKeyModal();
}

function goToMap() {
    const mapSec = document.getElementById("mapSection");
    if (mapSec) {
        mapSec.scrollIntoView({ behavior: "smooth" });
    }
    setTimeout(() => {
        if (mapInstance) mapInstance.invalidateSize(true);
    }, 400);
}

function goToPipeline() {
    const pipeSec = document.getElementById("mvpPipeline");
    if (pipeSec) {
        pipeSec.scrollIntoView({ behavior: "smooth" });
    }
}

/* =====================================================
   EARLY WARNING PROTOCOL & EMERGENCY ALERT MODAL (SLIDE 5)
===================================================== */
function previewLevel(level) {
    const scores = { 1: 22, 2: 44, 3: 65, 4: 88 };
    state.currentLevel = level;
    state.currentRisk = scores[level];
    applyRiskLevel(scores[level]);
    showToast(`Inspecting Early Warning Level ${level} Matrix`, "normal");
}

function openAlertModal() {
    const modal = document.getElementById("alertModal");
    if (modal) {
        modal.classList.add("open");
        const logBox = document.getElementById("broadcastLogs");
        if (logBox) {
            logBox.innerHTML = `> Connected to Geofence Emergency Gateway.<br>> Hotspot: ${locations[state.activeLocationIndex].name} (${locations[state.activeLocationIndex].area})<br>> Ready for multi-agency dispatch.`;
        }
    }
}

function closeAlertModal() {
    const modal = document.getElementById("alertModal");
    if (modal) modal.classList.remove("open");
}

function executeEmergencyDispatch() {
    const btn = document.getElementById("confirmDispatchBtn");
    const logBox = document.getElementById("broadcastLogs");

    if (btn) {
        btn.disabled = true;
        btn.innerText = "⟳ BROADCASTING TO ALL CHANNELS...";
    }

    const loc = locations[state.activeLocationIndex];
    let step = 0;
    const logs = [
        `[${new Date().toLocaleTimeString()}] 📡 Geofencing buffer generated: 500m around (${loc.lat.toFixed(4)}, ${loc.lon.toFixed(4)})`,
        `[${new Date().toLocaleTimeString()}] 📱 SMS Broadcast sent to ${loc.households} nearby registered mobile numbers`,
        `[${new Date().toLocaleTimeString()}] 🚒 NDRF Battalion 10 & SDRF Quick Reaction Team alerted via priority channel`,
        `[${new Date().toLocaleTimeString()}] 🏛️ District Disaster Authority & Collector Dashboard updated with live telemetry`,
        `[${new Date().toLocaleTimeString()}] 🚧 Highway Department signaled: Immediate road advisory issued for ${loc.nearbyRoad}`,
        `[${new Date().toLocaleTimeString()}] ✅ ALL 5 CHANNELS DELIVERED SUCCESSFULLY • AUDIT LOG ARCHIVED`
    ];

    if (logBox) logBox.innerHTML = "";

    const timer = setInterval(() => {
        if (step < logs.length) {
            if (logBox) {
                logBox.innerHTML += logs[step] + "<br>";
                logBox.scrollTop = logBox.scrollHeight;
            }
            step++;
        } else {
            clearInterval(timer);
            if (btn) {
                btn.innerText = "✓ EMERGENCY ALERT BROADCASTED";
                setTimeout(() => {
                    btn.disabled = false;
                    btn.innerText = "📢 CONFIRM & DISPATCH BROADCAST";
                }, 3000);
            }
            showToast("🚨 Emergency broadcast successfully delivered to citizens & NDRF!", "success");
        }
    }, 400);
}

/* =====================================================
   HACKATHON MVP 5-STEP PIPELINE (SLIDE 6)
===================================================== */
const mvpStepsData = [
    {
        num: 1,
        title: "Select Location Hotspot",
        desc: "Choose a monitored mountain sector across Western Ghats or Himalayas. GeoRakshak AI queries coordinates and baseline geological vulnerability.",
        badge: "STEP 1 OF 5 • LOCATION SELECTION",
        log: `> Querying ISRO / GSI geospatial registry...<br>> Selected sector: ${locations[0].name} (${locations[0].lat}° N, ${locations[0].lon}° E)<br>> Geomorphological class: High Relief Escarpment.<br>> Ready for data ingestion.`
    },
    {
        num: 2,
        title: "Multi-Source Data Ingestion",
        desc: "Automated ingestion pipeline pulls Sentinel-1 SAR interferometry, Sentinel-2 optical, Cartosat DEM slope gradient, and IMD Doppler rainfall feeds.",
        badge: "STEP 2 OF 5 • MULTI-SOURCE DATA FUSION",
        log: `> Ingesting Sentinel-1 SAR SLC interferogram... OK<br>> Pulling Cartosat DEM elevation & slope curvature... OK<br>> Connecting IMD Doppler radar feed (Rainfall: 82 mm/h)... OK<br>> Reading TDR soil moisture sensors (Saturation: 71%)... OK`
    },
    {
        num: 3,
        title: "AI Risk Prediction Engine",
        desc: "Preprocessed raster grid ($10\\text{m}\\times10\\text{m}$) is passed through an ensemble model (XGBoost + Random Forest + Neural Net) calculating risk probability.",
        badge: "STEP 3 OF 5 • ML INFERENCE",
        log: `> Constructing feature vector (Rainfall, Slope, TWI, Vibration)...<br>> Executing XGBoost inference: Probability = 87%<br>> Model Confidence Interval: 91.4%<br>> Threat classification assigned: LEVEL 4 CRITICAL`
    },
    {
        num: 4,
        title: "Map Risk Zone & Surrounding Assets",
        desc: "Geospatial engine delineates the 2.8 hectare hazard footprint and performs spatial intersection queries with GIS layers (roads, buildings, schools).",
        badge: "STEP 4 OF 5 • GIS ASSET DELINEATION",
        log: `> Delineating failure perimeter (Area: 2.8 ha)...<br>> Intersecting with OpenStreetMap infrastructure layers...<br>> Detected: 47 households, 1 school building, 2.0 km NH segment.<br>> Hazard buffer polygons overlaid on Leaflet GIS.`
    },
    {
        num: 5,
        title: "Automated Early Warning Dispatch",
        desc: "Alert engine constructs targeted warnings and broadcasts them to local residents, District Administration, NDRF battalions, and Highway authorities.",
        badge: "STEP 5 OF 5 • MULTI-AGENCY BROADCAST",
        log: `> Generating multilingual alert payload...<br>> Geofenced SMS broadcast queued for cell towers...<br>> Push notifications dispatched to GeoRakshak Mobile App...<br>> SDRF / NDRF Command Center pinged with tactical GPS pins.<br>> PIPELINE EXECUTION COMPLETE!`
    }
];

function renderMvpStep() {
    const step = mvpStepsData[state.mvpStep - 1];

    const titleEl = document.getElementById("stepTitle");
    const descEl = document.getElementById("stepDescription");
    const badgeEl = document.getElementById("stepBadgeText");
    const logEl = document.getElementById("pipelineLog");
    const prevBtn = document.getElementById("prevStepBtn");
    const nextBtn = document.getElementById("nextStepBtn");

    if (titleEl) titleEl.innerText = step.title;
    if (descEl) descEl.innerText = step.desc;
    if (badgeEl) badgeEl.innerText = step.badge;
    if (logEl) logEl.innerHTML = step.log;

    // Stepper header circles & lines
    for (let i = 1; i <= 5; i++) {
        const ind = document.getElementById(`stepIndicator${i}`);
        const line = document.getElementById(`stepLine${i}`);

        if (ind) {
            ind.classList.toggle("active", i === state.mvpStep);
            ind.classList.toggle("completed", i < state.mvpStep);
        }
        if (line) {
            line.classList.toggle("active", i < state.mvpStep);
        }
    }

    if (prevBtn) prevBtn.disabled = (state.mvpStep === 1);
    if (nextBtn) {
        nextBtn.innerText = state.mvpStep === 5 ? "🔄 Restart Pipeline" : `Advance to Step ${state.mvpStep + 1} →`;
    }

    // Step action buttons
    const actionArea = document.getElementById("stepActionArea");
    if (actionArea) {
        if (state.mvpStep === 1) {
            actionArea.innerHTML = `
                <button class="primary-btn" onclick="selectLocation(0); navigateStep(1);">Pick Pune Ghats & Proceed</button>
                <button class="outline-btn" onclick="selectLocation(1); navigateStep(1);">Pick Western Ghats</button>
            `;
        } else if (state.mvpStep === 2) {
            actionArea.innerHTML = `
                <button class="primary-btn" onclick="simulateScenario('monsoon'); navigateStep(1);">Fetch Monsoon Cloudburst Data</button>
            `;
        } else if (state.mvpStep === 3) {
            actionArea.innerHTML = `
                <button class="primary-btn" onclick="runAI(); navigateStep(1);">Run XGBoost Prediction</button>
            `;
        } else if (state.mvpStep === 4) {
            actionArea.innerHTML = `
                <button class="primary-btn" onclick="goToMap(); navigateStep(1);">View Delineated Zone on Map</button>
            `;
        } else if (state.mvpStep === 5) {
            actionArea.innerHTML = `
                <button class="emergency-action-btn" onclick="openAlertModal();">📢 Open Live Dispatch Terminal</button>
            `;
        }
    }
}

function navigateStep(direction) {
    state.mvpStep += direction;
    if (state.mvpStep > 5) state.mvpStep = 1;
    if (state.mvpStep < 1) state.mvpStep = 1;
    renderMvpStep();
}

function jumpToMvpStep(stepNum) {
    state.mvpStep = stepNum;
    renderMvpStep();
}

function highlightArch(component) {
    showToast(`Inspecting Architecture component: ${component.toUpperCase()}`, "normal");
}

/* =====================================================
   3D EARTH GLOBE INITIALIZATION (GLOBE.GL)
===================================================== */
function initializeLargeGlobe() {
    const globeElem = document.getElementById("globeLarge");
    if (!globeElem || globeElem.children.length > 0) return;
    if (typeof Globe !== "function") {
        console.warn("Globe.gl library not available.");
        return;
    }

    try {
        const globe = Globe()(globeElem)
            .globeImageUrl("https://unpkg.com/three-globe/example/img/earth-night.jpg")
            .bumpImageUrl("https://unpkg.com/three-globe/example/img/earth-topology.png")
            .backgroundColor("rgba(0,0,0,0)")
            .atmosphereColor("#00eaff")
            .atmosphereAltitude(0.18);

        const globePoints = locations.map(l => ({
            lat: l.lat,
            lng: l.lon,
            size: l.risk === "CRITICAL" ? 0.9 : 0.6,
            color: l.risk === "CRITICAL" ? "#ff4258" : "#00eaff",
            name: l.name
        }));

        globe.pointsData(globePoints)
            .pointLat("lat")
            .pointLng("lng")
            .pointAltitude(0.04)
            .pointRadius("size")
            .pointColor("color");

        globe.controls().autoRotate = true;
        globe.controls().autoRotateSpeed = 0.6;
        globe.pointOfView({ lat: 14.0, lng: 75.5, altitude: 2.2 }, 1000);
    } catch (e) {
        console.warn("Globe initialization skipped or offline:", e);
    }
}

function initializeHeroGlobe() {
    const heroGlobeElem = document.getElementById("globeViz");
    if (!heroGlobeElem || heroGlobeElem.children.length > 0) return;
    if (typeof Globe !== "function") {
        console.warn("Globe.gl library not available.");
        return;
    }

    try {
        const heroGlobe = Globe()(heroGlobeElem)
            .globeImageUrl("https://unpkg.com/three-globe/example/img/earth-night.jpg")
            .backgroundColor("rgba(0,0,0,0)")
            .atmosphereColor("#00eaff")
            .atmosphereAltitude(0.15);

        const heroPoints = [
            { lat: 18.5462, lng: 73.8231, size: 0.8 },
            { lat: 13.3, lng: 75.3, size: 0.8 },
            { lat: 11.55, lng: 76.13, size: 0.8 }
        ];

        heroGlobe.pointsData(heroPoints)
            .pointLat("lat")
            .pointLng("lng")
            .pointAltitude(0.05)
            .pointRadius("size")
            .pointColor(() => "#00eaff");

        heroGlobe.controls().autoRotate = true;
        heroGlobe.controls().autoRotateSpeed = 0.8;
        heroGlobe.pointOfView({ lat: 15.0, lng: 76.0, altitude: 2.5 });
    } catch (e) {
        console.warn("Hero globe offline:", e);
    }
}

/* =====================================================
   AI CHATBOT (GEORAKSHAK COPILOT)
===================================================== */
function toggleChat() {
    const panel = document.getElementById("chatPanel");
    if (!panel) return;
    const isShown = panel.style.display === "flex";
    panel.style.display = isShown ? "none" : "flex";
}

function askPrompt(promptText) {
    const input = document.getElementById("chatInput");
    if (input) input.value = promptText;
    sendMessage();
}

function chatEnter(event) {
    if (event.key === "Enter") {
        sendMessage();
    }
}

function sendMessage() {
    const input = document.getElementById("chatInput");
    const msg = input.value.trim();
    if (!msg) return;

    addChatMessage(msg, "user");
    input.value = "";

    setTimeout(() => {
        const reply = generateAiResponse(msg);
        addChatMessage(reply, "bot");
    }, 600);
}

function addChatMessage(text, type) {
    const container = document.getElementById("chatMessages");
    if (!container) return;

    const div = document.createElement("div");
    div.className = type === "user" ? "user-message" : "bot-message";
    div.innerHTML = text.replace(/\n/g, "<br>");

    container.appendChild(div);
    container.scrollTop = container.scrollHeight;
}

function generateAiResponse(query) {
    const q = query.toLowerCase();
    const loc = locations[state.activeLocationIndex];

    if (q.includes("critical") || q.includes("why is risk") || q.includes("trigger")) {
        return `<strong>Hyperlocal Analysis for ${loc.name}:</strong><br>
Risk Probability is at <strong>${loc.probability}% (CRITICAL)</strong> because of a triad of triggers:<br>
1. <strong>Rainfall Intensity (+${loc.xai.rain}%)</strong>: Current precipitation of ${Math.round(state.rainfall)} mm/h is exceeding geotechnical thresholds.<br>
2. <strong>Soil Saturation (+${loc.xai.soil}%)</strong>: TDR moisture at ${Math.round(state.soil)}% drastically reduces shear resistance.<br>
3. <strong>Slope Gradient (+${loc.xai.slope}%)</strong>: Steep mountainous cut slope exceeds 35°.`;
    }

    if (q.includes("asset") || q.includes("affected") || q.includes("house") || q.includes("school")) {
        return `<strong>Surrounding Asset Footprint (Slide 4):</strong><br>
Around the predicted <strong>${loc.area}</strong> hazard perimeter in ${loc.name}:<br>
• <strong>${loc.households} Households</strong> at direct risk.<br>
• <strong>${loc.schools} School(s)</strong> within 500m buffer.<br>
• <strong>${loc.roadKm}</strong> highway corridor (${loc.nearbyRoad}).<br>
• <strong>Critical Infrastructure:</strong> ${loc.criticalInfra}.`;
    }

    if (q.includes("level") || q.includes("alert level") || q.includes("4 level")) {
        return `<strong>GeoRakshak 4-Tier Early Warning Protocol (Slide 5):</strong><br>
• <strong>Level 1 (NORMAL)</strong>: Stable slope, routine Sentinel-1/2 pass.<br>
• <strong>Level 2 (WATCH)</strong>: Rainfall rising, monitoring 12h forecast.<br>
• <strong>Level 3 (WARNING)</strong>: Pre-failure slope creep, notify District Collector.<br>
• <strong>Level 4 (CRITICAL)</strong>: Imminent shear failure, execute immediate evacuation with NDRF/SDRF.`;
    }

    if (q.includes("model") || q.includes("ai") || q.includes("xgboost") || q.includes("algorithm")) {
        return `<strong>GeoRakshak AI Model Pipeline (Slide 3):</strong><br>
We run an ensemble combining:<br>
• <strong>XGBoost</strong> for non-linear tabular sensor weighting.<br>
• <strong>Random Forest</strong> for feature robustness against missing IoT telemetry.<br>
• <strong>Deep Neural Network</strong> for spatial raster convolutions on DEM terrain.<br>
Overall validated model accuracy: <strong>91.4% AUC-ROC</strong>.`;
    }

    if (q.includes("data") || q.includes("source") || q.includes("satellite")) {
        return `<strong>Multi-Source Data Ingestion (Slide 3):</strong><br>
1. <strong>Satellite:</strong> Sentinel-1 SAR (interferometric deformation), Sentinel-2 optical, Cartosat DEM.<br>
2. <strong>Weather:</strong> IMD Doppler precipitation radar + 7-day forecast API.<br>
3. <strong>Ground IoT:</strong> TDR soil moisture, inclinometer tilt, geophone vibration.<br>
4. <strong>Historical:</strong> ISRO Bhuvana & GSI 30-year landslide inventory.`;
    }

    if (q.includes("ndrf") || q.includes("evacuat") || q.includes("alert")) {
        return `<strong>Emergency Response Dispatch:</strong><br>
GeoRakshak AI automatically routes targeted warnings to:<br>
• <strong>Nearby Citizens</strong> (via geofenced SMS & app).<br>
• <strong>NDRF Battalion 10</strong> for priority tactical deployment.<br>
• <strong>Highway Department</strong> to erect barricades on ${loc.nearbyRoad}.<br>
Click the <strong>"🚨 SEND ALERT"</strong> button in the navbar to test!`;
    }

    return `I can assist with real-time landslide risk for <strong>${loc.name}</strong>, explain our <strong>XGBoost / Random Forest models</strong>, inspect <strong>affected assets</strong>, or simulate <strong>NDRF alert broadcasts</strong>. What would you like to explore?`;
}

/* =====================================================
   TOAST NOTIFICATION UTILITY
===================================================== */
function showToast(message, type = "normal") {
    const container = document.getElementById("toastContainer");
    if (!container) return;

    const toast = document.createElement("div");
    toast.className = `toast ${type === 'danger' ? 'toast-danger' : type === 'success' ? 'toast-success' : ''}`;

    const icon = type === 'danger' ? '⚠️' : type === 'success' ? '✅' : 'ℹ️';
    toast.innerHTML = `<span>${icon}</span> <div>${message}</div>`;

    container.appendChild(toast);

    setTimeout(() => {
        toast.style.transition = "0.4s";
        toast.style.opacity = "0";
        toast.style.transform = "translateX(50px)";
        setTimeout(() => toast.remove(), 400);
    }, 4000);
}

/* =====================================================
   GLOBAL WINDOW BINDINGS (ALL BUTTONS VERIFIED)
===================================================== */
window.viewAllIndia = viewAllIndia;
window.viewWesternGhats = viewWesternGhats;
window.focusActiveLocation = focusActiveLocation;
window.openApiKeyModal = openApiKeyModal;
window.closeApiKeyModal = closeApiKeyModal;
window.selectProviderPreset = selectProviderPreset;
window.saveAndApplyApiKey = saveAndApplyApiKey;
window.setBaseMap = setBaseMap;
window.toggleMapLayer = toggleMapLayer;
window.selectLocation = selectLocation;
window.simulateScenario = simulateScenario;
window.adjustRainfall = adjustRainfall;
window.runAI = runAI;
window.previewLevel = previewLevel;
window.openAlertModal = openAlertModal;
window.closeAlertModal = closeAlertModal;
window.executeEmergencyDispatch = executeEmergencyDispatch;
window.navigateStep = navigateStep;
window.jumpToMvpStep = jumpToMvpStep;
window.goToMap = goToMap;
window.goToPipeline = goToPipeline;
window.toggleChat = toggleChat;
window.askPrompt = askPrompt;
window.sendMessage = sendMessage;
window.chatEnter = chatEnter;
window.showToast = showToast;
window.enterApp = completeLogin;
window.completeLogin = completeLogin;
window.quickLogin = quickLogin;
window.logout = logout;

// Resize listener ensures map tiles re-render on any screen size change
window.addEventListener("resize", () => {
    if (mapInstance) mapInstance.invalidateSize();
});
