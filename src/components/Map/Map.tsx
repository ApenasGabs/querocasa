import L from "leaflet";
import markerIconPng from "leaflet/dist/images/marker-icon.png";
import markerIconShadowPng from "leaflet/dist/images/marker-shadow.png";
import "leaflet/dist/leaflet.css";
import React, { useEffect, useMemo, useState } from "react";
import {
  Circle,
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMap,
} from "react-leaflet";
import { formatBrlFromCents, Listing } from "../../services/dataService";

const defaultIcon = new L.Icon({
  iconUrl: markerIconPng,
  shadowUrl: markerIconShadowPng,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const CAMPINAS_CENTER: [number, number] = [-22.9103015, -47.0595007];

const RecenterMap: React.FC<{ center: [number, number] }> = ({ center }) => {
  const map = useMap();
  useEffect(() => {
    map.setView(center, map.getZoom(), { animate: true });
  }, [center, map]);
  return null;
};

interface MapProps {
  properties: Listing[];
  maxDistanceKm?: number | null;
}

const PropertyMap: React.FC<MapProps> = ({ properties, maxDistanceKm }) => {
  const [userPos, setUserPos] = useState<[number, number] | null>(null);

  useEffect(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => setUserPos([pos.coords.latitude, pos.coords.longitude]),
      () => setUserPos(null),
      { timeout: 5000 }
    );
  }, []);

  const groupedProperties = useMemo(() => {
    const groups = new Map<string, Listing[]>();
    for (const property of properties) {
      if (property.lat === null || property.lon === null) continue;
      const key = `${property.lat.toFixed(4)}_${property.lon.toFixed(4)}`;
      const list = groups.get(key) ?? [];
      list.push(property);
      groups.set(key, list);
    }
    return Array.from(groups.entries());
  }, [properties]);

  const center = userPos ?? CAMPINAS_CENTER;

  return (
    <MapContainer
      center={CAMPINAS_CENTER}
      zoom={12}
      style={{ height: "75vh", width: "100%", borderRadius: "0.75rem" }}
    >
      <RecenterMap center={center} />
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />

      {userPos && (
        <Marker position={userPos} icon={defaultIcon}>
          <Popup>Sua localização atual</Popup>
        </Marker>
      )}

      {maxDistanceKm && maxDistanceKm > 0 && (
        <Circle
          center={CAMPINAS_CENTER}
          radius={maxDistanceKm * 1000}
          pathOptions={{ color: "#2563eb", fillOpacity: 0.06 }}
        />
      )}

      {groupedProperties.map(([key, items]) => {
        const first = items[0];
        if (first.lat === null || first.lon === null) return null;
        return (
          <Marker
            key={key}
            position={[first.lat, first.lon]}
            icon={defaultIcon}
          >
            <Popup maxWidth={280}>
              <div className="max-h-60 overflow-y-auto space-y-2 text-xs">
                <p className="font-bold">
                  {first.neighborhood || first.city} ({items.length})
                </p>
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="border-t border-base-300 pt-1.5 space-y-0.5"
                  >
                    <p className="font-semibold">
                      {formatBrlFromCents(item.priceCents)}
                      {item.transactionType === "rent" ? "/mês" : ""}
                    </p>
                    <p>
                      {[
                        item.areaM2 ? `${Math.round(item.areaM2)} m²` : null,
                        item.rooms ? `${item.rooms} qts` : null,
                        item.bathrooms ? `${item.bathrooms} ban` : null,
                      ]
                        .filter(Boolean)
                        .join(" • ")}
                    </p>
                    <a
                      href={item.canonicalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="link link-primary"
                    >
                      Abrir anúncio
                    </a>
                  </div>
                ))}
              </div>
            </Popup>
          </Marker>
        );
      })}
    </MapContainer>
  );
};

export default PropertyMap;
