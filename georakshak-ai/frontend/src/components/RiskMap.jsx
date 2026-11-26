import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { MapPin, Satellite } from "lucide-react";

const ZONE_STYLE_MAP = {
  watch: { color: "#eab308", fillColor: "#eab308", fillOpacity: 0.14, weight: 1.5, dashArray: "4 4" },
  warning: { color: "#f97316", fillColor: "#f97316", fillOpacity: 0.24, weight: 2 },
  primary: { color: "#ef4444", fillColor: "#ef4444", fillOpacity: 0.44, weight: 2.5 },
};

export default function RiskMap({ prediction, zones, onMapClick }) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const layersGroupRef = useRef(null);
  const tileLayerRef = useRef(null);
  const mapboxApiKey = import.meta.env.VITE_MAPBOX_API_KEY;
  const [basemap, setBasemap] = useState(mapboxApiKey ? "mapbox" : "satellite");

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [18.5462, 73.8231],
      zoom: 14,
      zoomControl: true,
    });

    const satelliteLayer = mapboxApiKey
      ? L.tileLayer(
          `https://api.mapbox.com/styles/v1/mapbox/satellite-streets-v12/tiles/{z}/{x}/{y}?access_token=${mapboxApiKey}`,
          {
            attribution: "© Mapbox © OpenStreetMap",
            tileSize: 512,
            zoomOffset: -1,
            maxZoom: 19,
          }
        )
      : L.tileLayer(
          "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
          {
            attribution: "Tiles © Esri &mdash; Source: Esri, Maxar, Earthstar Geographics",
            maxZoom: 18,
          }
        );
    satelliteLayer.addTo(map);
    tileLayerRef.current = satelliteLayer;

    const overlayGroup = L.layerGroup().addTo(map);
    layersGroupRef.current = overlayGroup;
    mapInstanceRef.current = map;

    map.on("click", (evt) => {
      onMapClick(Number(evt.latlng.lat.toFixed(4)), Number(evt.latlng.lng.toFixed(4)));
    });

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, [onMapClick]);

  // Swap Satellite vs Terrain Street layer
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    let nextTile;

    if (basemap === "satellite") {
      nextTile = L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        { attribution: "Tiles © Esri", maxZoom: 18 }
      );
    } else if (basemap === "mapbox" && mapboxApiKey) {
      nextTile = L.tileLayer(
        `https://api.mapbox.com/styles/v1/mapbox/satellite-streets-v12/tiles/{z}/{x}/{y}?access_token=${mapboxApiKey}`,
        {
          attribution: "© Mapbox © OpenStreetMap",
          tileSize: 512,
          zoomOffset: -1,
          maxZoom: 19,
        }
      );
    } else {
      nextTile = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap contributors",
        maxZoom: 18,
      });
    }

    nextTile.addTo(map);
    tileLayerRef.current = nextTile;
  }, [basemap]);

  // Render Risk Zone polygons, roads, river, buildings, and monitored zones
  useEffect(() => {
    const map = mapInstanceRef.current;
    const group = layersGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    // Monitored zones pins
    zones.forEach((zone) => {
      L.circleMarker([zone.latitude, zone.longitude], {
        radius: 6,
        color: "#10b981",
        fillColor: "#22c55e",
        fillOpacity: 0.9,
        weight: 2,
      })
        .bindTooltip(`${zone.name} (${zone.state})`)
        .addTo(group);
    });

    if (!prediction) return;

    // 1. Risk Polygons
    if (prediction.risk_polygon_geojson?.features) {
      L.geoJSON(prediction.risk_polygon_geojson, {
        style: (feature) => ZONE_STYLE_MAP[feature?.properties?.zone] || ZONE_STYLE_MAP.primary,
        onEachFeature: (feature, layer) => {
          if (feature?.properties?.label) {
            layer.bindPopup(`<strong>${feature.properties.label}</strong>`);
          }
        },
      }).addTo(group);
    }

    // 2. Surrounding Assets (Road, River, Households, School, Hospital)
    if (prediction.impact?.assets_geojson?.features) {
      L.geoJSON(prediction.impact.assets_geojson, {
        style: (feature) => {
          const cat = feature?.properties?.category;
          if (cat === "road") return { color: "#facc15", weight: 4, opacity: 0.95 };
          if (cat === "river") return { color: "#38bdf8", weight: 3.5, opacity: 0.9 };
          return {};
        },
        pointToLayer: (feature, latlng) => {
          const cat = feature?.properties?.category;
          const colorMap = {
            households: "#f59e0b",
            school: "#a855f7",
            hospital: "#22c55e",
          };
          return L.circleMarker(latlng, {
            radius: 7,
            color: "#ffffff",
            weight: 1.8,
            fillColor: colorMap[cat] || "#38bdf8",
            fillOpacity: 0.95,
          });
        },
        onEachFeature: (feature, layer) => {
          const props = feature?.properties;
          if (props?.name) {
            layer.bindPopup(`<strong>${props.name}</strong>`);
          }
        },
      }).addTo(group);
    }

    // 3. Center Prediction Pin
    const centerMarker = L.circleMarker([prediction.latitude, prediction.longitude], {
      radius: 9,
      color: "#ffffff",
      weight: 2.5,
      fillColor: prediction.risk_level === "CRITICAL" ? "#ef4444" : "#f97316",
      fillOpacity: 1,
    }).addTo(group);

    centerMarker
      .bindPopup(
        `<strong>Predicted Landslide Zone (${prediction.predicted_area_ha} ha)</strong><br/>` +
          `Probability: <b>${prediction.risk_probability}% (${prediction.risk_level})</b>`
      )
      .openPopup();

    map.flyTo([prediction.latitude, prediction.longitude], 14, { duration: 0.7 });
  }, [prediction, zones]);

  return (
    <section className="card">
      <div className="card-header">
        <div>
          <h2 className="card-title">
            <MapPin size={18} color="#ef4444" />
            Hyperlocal GIS Risk Map
          </h2>
          <p className="card-subtitle">
            Click anywhere on the map to localize coordinates and inspect predicted landslide runout
          </p>
        </div>
        <button
          type="button"
          className="chip-btn selected"
          onClick={() =>
            setBasemap((prev) => {
              if (prev === "satellite") return mapboxApiKey ? "mapbox" : "street";
              if (prev === "mapbox") return "street";
              return "satellite";
            })
          }
        >
          <Satellite size={14} />
          {basemap === "mapbox"
            ? "Mapbox Satellite View"
            : basemap === "satellite"
              ? "Esri Satellite View"
              : "Terrain Street View"}
        </button>
      </div>

      <div className="map-wrapper">
        <div ref={mapContainerRef} style={{ width: "100%", height: "100%" }} />
      </div>

      <div className="map-legend">
        <span className="legend-item">
          <span className="swatch" style={{ background: "#ef4444" }} />
          Risk Zone (Critical)
        </span>
        <span className="legend-item">
          <span className="swatch" style={{ background: "#f97316" }} />
          Warning Buffer
        </span>
        <span className="legend-item">
          <span className="swatch" style={{ background: "#eab308" }} />
          Watch Zone
        </span>
        <span className="legend-item">
          <span className="swatch" style={{ background: "#facc15", height: 4 }} />
          Road Segment
        </span>
        <span className="legend-item">
          <span className="swatch" style={{ background: "#38bdf8", height: 4 }} />
          River / Stream
        </span>
        <span className="legend-item">
          <span className="swatch" style={{ background: "#f59e0b", borderRadius: "50%" }} />
          Households / Buildings
        </span>
        <span className="legend-item">
          <span className="swatch" style={{ background: "#22c55e", borderRadius: "50%" }} />
          Hospital / Monitored Zone
        </span>
      </div>
    </section>
  );
}
