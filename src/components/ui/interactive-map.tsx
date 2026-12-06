"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Circle,
  MapContainer,
  Marker,
  Polygon,
  Polyline,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import MarkerClusterGroup from "react-leaflet-cluster";
import L, {
  type LatLngExpression,
  type LeafletMouseEvent,
  type LocationEvent,
  type PathOptions,
} from "leaflet";
import "leaflet/dist/leaflet.css";

type MarkerSize = "small" | "medium" | "large";
type LayerKey = "satellite" | "traffic";

export type MapMarker = {
  id?: string | number;
  position: LatLngExpression;
  color?: string;
  size?: MarkerSize;
  icon?: L.Icon | L.DivIcon;
  popup?: { title?: string; content?: string; image?: string };
};

export type MapPolygon = {
  id?: string | number;
  positions: LatLngExpression[];
  style?: PathOptions;
  popup?: React.ReactNode;
};

export type MapCircle = {
  id?: string | number;
  center: LatLngExpression;
  radius: number;
  style?: PathOptions;
  popup?: React.ReactNode;
};

export type MapPolyline = {
  id?: string | number;
  positions: LatLngExpression[];
  style?: PathOptions;
  popup?: React.ReactNode;
};

export type MapLayers = {
  openstreetmap: boolean;
  satellite: boolean;
  traffic: boolean;
};

export type AdvancedMapProps = {
  center?: LatLngExpression;
  zoom?: number;
  markers?: MapMarker[];
  polygons?: MapPolygon[];
  circles?: MapCircle[];
  polylines?: MapPolyline[];
  onMarkerClick?: (marker: MapMarker) => void;
  onMapClick?: (latlng: L.LatLng) => void;
  enableClustering?: boolean;
  enableSearch?: boolean;
  enableControls?: boolean;
  mapLayers?: MapLayers;
  scrollWheelZoom?: boolean;
  className?: string;
  style?: React.CSSProperties;
};

delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://cdn.21st.dev/assets/mirror/00/00179c4c1ee830d3a108412ae0d294f55776cfeb085c60129a39aa6fc4ae2528.png",
  iconUrl:
    "https://cdn.21st.dev/assets/mirror/57/574c3a5cca85f4114085b6841596d62f00d7c892c7b03f28cbfa301deb1dc437.png",
  shadowUrl:
    "https://cdn.21st.dev/assets/mirror/26/264f5c640339f042dd729062cfc04c17f8ea0f29882b538e3848ed8f10edb4da.png",
});

function createCustomIcon(color = "blue", size: MarkerSize = "medium") {
  const sizes: Record<MarkerSize, [number, number]> = {
    small: [20, 32],
    medium: [25, 41],
    large: [30, 50],
  };

  return new L.Icon({
    iconUrl: `https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-${color}.png`,
    shadowUrl:
      "https://cdn.21st.dev/assets/mirror/26/264f5c640339f042dd729062cfc04c17f8ea0f29882b538e3848ed8f10edb4da.png",
    iconSize: sizes[size],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41],
  });
}

function MapEvents({ onMapClick, onLocationFound }: {
  onMapClick?: (latlng: L.LatLng) => void;
  onLocationFound?: (latlng: L.LatLng) => void;
}) {
  const map = useMap();

  useMapEvents({
    click: (event: LeafletMouseEvent) => {
      onMapClick?.(event.latlng);
    },
    locationfound: (event: LocationEvent) => {
      onLocationFound?.(event.latlng);
      map.flyTo(event.latlng, map.getZoom());
    },
  });

  return null;
}

function CustomControls({
  onLocate,
  onToggleLayer,
}: {
  onLocate: () => void;
  onToggleLayer: (layer: LayerKey) => void;
}) {
  const map = useMap();

  useEffect(() => {
    const control = new L.Control({ position: "topright" });

    control.onAdd = () => {
      const div = L.DomUtil.create("div", "custom-controls");
      div.innerHTML = `
        <div style="background: white; padding: 10px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.2);">
          <button id="locate-btn" style="margin: 2px; padding: 8px; border: none; border-radius: 4px; cursor: pointer;">\u{1F4CD} Locate Me</button>
          <button id="satellite-btn" style="margin: 2px; padding: 8px; border: none; border-radius: 4px; cursor: pointer;">\u{1F6F0}\u{FE0F} Satellite</button>
          <button id="traffic-btn" style="margin: 2px; padding: 8px; border: none; border-radius: 4px; cursor: pointer;">\u{1F6A6} Traffic</button>
        </div>
      `;

      L.DomEvent.disableClickPropagation(div);

      const locateBtn = div.querySelector<HTMLButtonElement>("#locate-btn");
      const satelliteBtn = div.querySelector<HTMLButtonElement>("#satellite-btn");
      const trafficBtn = div.querySelector<HTMLButtonElement>("#traffic-btn");

      if (locateBtn) locateBtn.onclick = () => onLocate();
      if (satelliteBtn) satelliteBtn.onclick = () => onToggleLayer("satellite");
      if (trafficBtn) trafficBtn.onclick = () => onToggleLayer("traffic");

      return div;
    };

    control.addTo(map);

    return () => {
      control.remove();
    };
  }, [map, onLocate, onToggleLayer]);

  return null;
}

function SearchControl({ onSearch }: {
  onSearch?: (result: { latLng: [number, number]; name: string }) => void;
}) {
  const map = useMap();
  const onSearchRef = useRef(onSearch);

  useEffect(() => {
    onSearchRef.current = onSearch;
  }, [onSearch]);

  useEffect(() => {
    const control = new L.Control({ position: "topleft" });

    const runSearch = async (value: string) => {
      const query = value.trim();
      if (!query) return;

      try {
        const response = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}`,
          { headers: { Accept: "application/json" } },
        );
        const results = (await response.json()) as Array<{
          lat: string;
          lon: string;
          display_name: string;
        }>;

        if (results.length > 0) {
          const { lat, lon, display_name } = results[0];
          const latLng: [number, number] = [Number.parseFloat(lat), Number.parseFloat(lon)];
          map.flyTo(latLng, 13);
          onSearchRef.current?.({ latLng, name: display_name });
        }
      } catch (error) {
        console.error("Search error:", error);
      }
    };

    control.onAdd = () => {
      const div = L.DomUtil.create("div", "search-control");
      div.innerHTML = `
        <div style="background: white; padding: 10px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.2); display: flex; gap: 5px;">
          <input
            id="search-input"
            type="text"
            placeholder="Buscar endere\u00E7o..."
            style="padding: 8px; border: 1px solid #ddd; border-radius: 4px; width: 200px;"
          />
          <button
            id="search-btn"
            style="padding: 8px 12px; border: none; border-radius: 4px; cursor: pointer; background: #7A5230; color: white;"
          >
            \u{1F50D}
          </button>
        </div>
      `;

      L.DomEvent.disableClickPropagation(div);

      const input = div.querySelector<HTMLInputElement>("#search-input");
      const button = div.querySelector<HTMLButtonElement>("#search-btn");

      if (button && input) {
        button.onclick = () => void runSearch(input.value);
        input.addEventListener("keydown", (event) => {
          if (event.key === "Enter") void runSearch(input.value);
        });
      }

      return div;
    };

    control.addTo(map);

    return () => {
      control.remove();
    };
  }, [map]);

  return null;
}

export function AdvancedMap({
  center = [-15.7939, -47.8828],
  zoom = 12,
  markers = [],
  polygons = [],
  circles = [],
  polylines = [],
  onMarkerClick,
  onMapClick,
  enableClustering = true,
  enableSearch = true,
  enableControls = true,
  mapLayers = { openstreetmap: true, satellite: false, traffic: false },
  scrollWheelZoom = true,
  className = "",
  style = { height: "500px", width: "100%" },
}: AdvancedMapProps) {
  const [currentLayers, setCurrentLayers] = useState<MapLayers>(mapLayers);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [searchResult, setSearchResult] = useState<{ latLng: [number, number]; name: string } | null>(null);
  const [clickedLocation, setClickedLocation] = useState<L.LatLng | null>(null);

  const handleToggleLayer = useCallback((layerType: LayerKey) => {
    setCurrentLayers((previous) => ({
      ...previous,
      [layerType]: !previous[layerType],
    }));
  }, []);

  const handleLocate = useCallback(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setUserLocation([latitude, longitude]);
      },
      (error) => {
        console.error("Geolocation error:", error);
      },
    );
  }, []);

  const handleMapClick = useCallback(
    (latlng: L.LatLng) => {
      setClickedLocation(latlng);
      onMapClick?.(latlng);
    },
    [onMapClick],
  );

  const handleLocationFound = useCallback((latlng: L.LatLng) => {
    setUserLocation([latlng.lat, latlng.lng]);
  }, []);

  return (
    <div className={`advanced-map ${className}`} style={style}>
      <MapContainer
        center={center}
        zoom={zoom}
        style={{ height: "100%", width: "100%" }}
        scrollWheelZoom={scrollWheelZoom}
      >
        {currentLayers.openstreetmap ? (
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
        ) : null}

        {currentLayers.satellite ? (
          <TileLayer
            attribution='&copy; <a href="https://www.esri.com/">Esri</a>'
            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
          />
        ) : null}

        <MapEvents onMapClick={handleMapClick} onLocationFound={handleLocationFound} />

        {enableSearch ? <SearchControl onSearch={setSearchResult} /> : null}

        {enableControls ? (
          <CustomControls onLocate={handleLocate} onToggleLayer={handleToggleLayer} />
        ) : null}

        {enableClustering ? (
          <MarkerClusterGroup>
            {markers.map((marker, index) => (
              <Marker
                key={marker.id ?? index}
                position={marker.position}
                icon={marker.icon ?? createCustomIcon(marker.color, marker.size)}
                eventHandlers={{ click: () => onMarkerClick?.(marker) }}
              >
                {marker.popup ? (
                  <Popup>
                    <div>
                      {marker.popup.title ? <h3>{marker.popup.title}</h3> : null}
                      {marker.popup.content ? <p>{marker.popup.content}</p> : null}
                      {marker.popup.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={marker.popup.image}
                          alt={marker.popup.title ?? ""}
                          style={{ maxWidth: "100%", height: "auto" }}
                        />
                      ) : null}
                    </div>
                  </Popup>
                ) : null}
              </Marker>
            ))}
          </MarkerClusterGroup>
        ) : (
          markers.map((marker, index) => (
            <Marker
              key={marker.id ?? index}
              position={marker.position}
              icon={marker.icon ?? createCustomIcon(marker.color, marker.size)}
              eventHandlers={{ click: () => onMarkerClick?.(marker) }}
            >
              {marker.popup ? (
                <Popup>
                  <div>
                    {marker.popup.title ? <h3>{marker.popup.title}</h3> : null}
                    {marker.popup.content ? <p>{marker.popup.content}</p> : null}
                  </div>
                </Popup>
              ) : null}
            </Marker>
          ))
        )}

        {userLocation ? (
          <Marker position={userLocation} icon={createCustomIcon("red", "medium")}>
            <Popup>Sua localização atual</Popup>
          </Marker>
        ) : null}

        {searchResult ? (
          <Marker position={searchResult.latLng} icon={createCustomIcon("green", "large")}>
            <Popup>{searchResult.name}</Popup>
          </Marker>
        ) : null}

        {clickedLocation ? (
          <Marker
            position={[clickedLocation.lat, clickedLocation.lng]}
            icon={createCustomIcon("orange", "small")}
          >
            <Popup>
              Lat: {clickedLocation.lat.toFixed(6)}
              <br />
              Lng: {clickedLocation.lng.toFixed(6)}
            </Popup>
          </Marker>
        ) : null}

        {polygons.map((polygon, index) => (
          <Polygon
            key={polygon.id ?? index}
            positions={polygon.positions}
            pathOptions={polygon.style ?? { color: "purple", weight: 2, fillOpacity: 0.3 }}
          >
            {polygon.popup ? <Popup>{polygon.popup}</Popup> : null}
          </Polygon>
        ))}

        {circles.map((circle, index) => (
          <Circle
            key={circle.id ?? index}
            center={circle.center}
            radius={circle.radius}
            pathOptions={circle.style ?? { color: "blue", weight: 2, fillOpacity: 0.2 }}
          >
            {circle.popup ? <Popup>{circle.popup}</Popup> : null}
          </Circle>
        ))}

        {polylines.map((polyline, index) => (
          <Polyline
            key={polyline.id ?? index}
            positions={polyline.positions}
            pathOptions={polyline.style ?? { color: "red", weight: 3 }}
          >
            {polyline.popup ? <Popup>{polyline.popup}</Popup> : null}
          </Polyline>
        ))}
      </MapContainer>
    </div>
  );
}

export default AdvancedMap;
