# GeoRakshak AI — Landslide Early Warning & Risk Monitoring System

**Smart India Hackathon 2026** | *Predict. Localize. Warn. Protect.*

Full-stack web application built from the GeoRakshak AI presentation:
- **Frontend:** HTML5, CSS3, React.js (Vite), Leaflet.js interactive GIS map
- **Backend:** Python + FastAPI with `X-API-Key` authentication and Explainable AI (XAI) risk scoring
- **Database:** PostgreSQL (`database/schema.sql` + SQLAlchemy ORM)

## Project Structure

```text
georakshak-ai/
├── database/
│   └── schema.sql            # PostgreSQL DDL + seed monitoring zones
├── backend/
│   ├── .env.example          # DATABASE_URL & API_KEY configuration
│   ├── requirements.txt
│   ├── app/
│   │   ├── config.py         # Pydantic settings
│   │   ├── database.py       # SQLAlchemy PostgreSQL engine & session
│   │   ├── security.py       # FastAPI X-API-Key verification
│   │   ├── models.py         # ORM models (zones, predictions, impacts, alerts)
│   │   ├── schemas.py        # Pydantic v2 request/response contracts
│   │   ├── seed.py           # Baseline Pune & Indian hazard zone seeding
│   │   ├── ml/predictor.py   # AI risk scoring, GeoJSON polygons, Impact & XAI
│   │   ├── routers/          # /api/zones, /api/predictions, /api/alerts
│   │   └── main.py           # FastAPI app + CORS + /api/health
│   └── tests/test_api.py     # Pytest suite
└── frontend/
    ├── index.html            # HTML5 entrypoint + Leaflet CSS
    ├── package.json
    ├── .env                  # Local API and optional GIS key configuration
    ├── .env.example          # VITE_API_BASE_URL, VITE_API_KEY & VITE_MAPBOX_API_KEY
    └── src/
        ├── styles/dashboard.css
        ├── services/api.js   # Fetch client injecting X-API-Key
        ├── components/       # Navbar, ControlPanel, RiskMap, PredictionDetails, AlertSystem
        └── App.jsx
```

## 1. PostgreSQL Setup

Create the database and load the schema:

```sql
CREATE DATABASE georakshak_db;
```

```bash
psql -U postgres -d georakshak_db -f database/schema.sql
```

## 2. Backend Setup (Python + FastAPI + API Key)

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate  |  Linux/Mac: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Edit .env if your PostgreSQL password or API_KEY differs
uvicorn app.main:app --reload --port 8000
```

Interactive Swagger docs: `http://127.0.0.1:8000/docs` (use the **Authorize** button with `X-API-Key: georakshak-sih-2026-secret-key`).

## 3. Frontend Setup (HTML + CSS + React.js)

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:5173`.

## 4. GIS Map API Key (Optional)

The GIS map works without a key using Esri World Imagery and OpenStreetMap.
To enable Mapbox Satellite Streets, copy `frontend/.env.example` to `frontend/.env` and set:

```env
VITE_MAPBOX_API_KEY=your_public_mapbox_token
```

Use only a public `pk.*` Mapbox token in the frontend. Restrict the token by allowed URL/domain in Mapbox.
The static HTML frontend can configure the token through the `🔑 API Key` button in the GIS map panel; it is stored in browser `localStorage`.
