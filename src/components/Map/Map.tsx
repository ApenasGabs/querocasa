import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { LocateFixed, Minus, Plus, X } from "lucide-react";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Circle,
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMap,
} from "react-leaflet";
import { Listing } from "../../services/dataService";
import {
  CAMPINAS_CENTER,
  formatClusterPopupTitle,
  formatMapListingPrice,
  formatMapListingSpecs,
  formatMapPeekSummary,
  groupListingsByCoordinate,
  ListingMarkerGroup,
  resolveSelectedCluster,
  shouldClosePopupOnContainerResize,
} from "./mapHelpers";

interface MapProps {
  properties: Listing[];
  maxDistanceKm?: number | null;
  totalCount?: number | null;
  onSwitchToList?: () => void;
}

function useIsMobileViewport(): boolean {
  const [isMobile, setIsMobile] = useState(() => {
    if (typeof window === "undefined" || !window.matchMedia) return false;
    return window.matchMedia("(max-width: 767px)").matches;
  });

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mediaQuery = window.matchMedia("(max-width: 767px)");
    const handleChange = () => setIsMobile(mediaQuery.matches);
    handleChange();
    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  return isMobile;
}

function createClusterIcon(count: number, selected: boolean): L.DivIcon {
  return L.divIcon({
    className: "qc-cluster-marker-icon",
    html: `<span class="qc-cluster-pill${selected ? " qc-cluster-pill--selected" : ""}">${count}</span>`,
    iconSize: [44, 44],
    iconAnchor: [22, 22],
    popupAnchor: [0, -24],
  });
}

function createUserLocationIcon(): L.DivIcon {
  return L.divIcon({
    className: "qc-user-location-icon",
    html: '<span class="qc-user-location-dot"></span>',
    iconSize: [20, 20],
    iconAnchor: [10, 10],
    popupAnchor: [0, -12],
  });
}

const MapResizeSync: React.FC<{ isMobile: boolean }> = ({ isMobile }) => {
  const map = useMap();

  useEffect(() => {
    if (isMobile) {
      map.closePopup();
    }
  }, [isMobile, map]);

  useEffect(() => {
    const container = map.getContainer();
    const timer = window.setTimeout(() => {
      map.invalidateSize({ animate: false });
    }, 60);

    if (typeof ResizeObserver === "undefined") {
      return () => window.clearTimeout(timer);
    }

    let lastWidth = Math.round(container.getBoundingClientRect().width);
    const observer = new ResizeObserver((entries) => {
      const entryWidth =
        entries[0]?.contentRect.width ?? container.getBoundingClientRect().width;
      const nextWidth = Math.round(entryWidth);
      if (shouldClosePopupOnContainerResize(lastWidth, nextWidth)) {
        map.closePopup();
      }
      if (nextWidth > 0) {
        lastWidth = nextWidth;
      }
      map.invalidateSize({ animate: false });
    });
    observer.observe(container);

    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, [map]);

  return null;
};

interface MapOverlayControlsProps {
  isMobile: boolean;
  hasBottomSheet: boolean;
  onUserLocation: (coords: [number, number]) => void;
}

const MapOverlayControls: React.FC<MapOverlayControlsProps> = ({
  isMobile,
  hasBottomSheet,
  onUserLocation,
}) => {
  const map = useMap();
  const zoomBoxRef = useRef<HTMLDivElement>(null);
  const geoBoxRef = useRef<HTMLDivElement>(null);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  useEffect(() => {
    if (zoomBoxRef.current) {
      L.DomEvent.disableClickPropagation(zoomBoxRef.current);
      L.DomEvent.disableScrollPropagation(zoomBoxRef.current);
    }
    if (geoBoxRef.current) {
      L.DomEvent.disableClickPropagation(geoBoxRef.current);
      L.DomEvent.disableScrollPropagation(geoBoxRef.current);
    }
  }, []);

  const handleGeolocate = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGeoError("Geolocalização indisponível neste navegador.");
      return;
    }
    setLocating(true);
    setGeoError(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords: [number, number] = [
          pos.coords.latitude,
          pos.coords.longitude,
        ];
        onUserLocation(coords);
        map.setView(coords, Math.max(map.getZoom(), 14), { animate: true });
        setLocating(false);
      },
      () => {
        setLocating(false);
        setGeoError("Não foi possível obter sua localização.");
      },
      { timeout: 6000, enableHighAccuracy: false }
    );
  };

  return (
    <>
      <div
        ref={zoomBoxRef}
        className="absolute top-3 right-3 z-[1010] flex flex-col overflow-hidden rounded-token-md border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] shadow-md"
      >
        <button
          type="button"
          onClick={() => map.zoomIn()}
          aria-label="Aumentar zoom"
          data-testid="map-zoom-in"
          className="inline-flex h-[44px] w-[44px] min-h-[44px] min-w-[44px] items-center justify-center border-b border-[var(--color-border-subtle)] text-[var(--color-text-primary)] hover:bg-[var(--color-bg-subtle)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-brand-primary)]"
        >
          <Plus className="h-5 w-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => map.zoomOut()}
          aria-label="Diminuir zoom"
          data-testid="map-zoom-out"
          className="inline-flex h-[44px] w-[44px] min-h-[44px] min-w-[44px] items-center justify-center text-[var(--color-text-primary)] hover:bg-[var(--color-bg-subtle)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-brand-primary)]"
        >
          <Minus className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {(!isMobile || !hasBottomSheet) && (
        <div
          ref={geoBoxRef}
          className={`absolute right-3 z-[1010] flex flex-col items-end gap-2 ${
            isMobile ? "bottom-[76px]" : "bottom-4"
          }`}
        >
          {geoError && (
            <div
              role="status"
              className="rounded-token-sm border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-3 py-1.5 text-[12px] font-medium text-[var(--color-status-error)] shadow-md"
            >
              {geoError}
            </div>
          )}
          <button
            type="button"
            onClick={handleGeolocate}
            disabled={locating}
            aria-label="Usar minha localização atual"
            data-testid="map-geolocate"
            className="inline-flex h-[44px] w-[44px] min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] text-[var(--color-brand-primary)] shadow-md hover:bg-[var(--color-bg-subtle)] transition-colors disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)]"
          >
            <LocateFixed
              className={`h-5 w-5 ${locating ? "animate-pulse" : ""}`}
              aria-hidden="true"
            />
          </button>
        </div>
      )}
    </>
  );
};

const ClusterListingRows: React.FC<{ items: Listing[] }> = ({ items }) => (
  <div className="divide-y divide-[var(--color-border-subtle)]">
    {items.map((item) => (
      <div
        key={item.id}
        className="flex items-center justify-between gap-3 py-2.5 first:pt-2 last:pb-1"
      >
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-semibold leading-tight text-[var(--color-text-primary)] truncate">
            {formatMapListingPrice(item.priceCents, item.transactionType)}
          </p>
          <p className="mt-0.5 text-[12px] leading-snug text-[var(--color-text-secondary)]">
            {formatMapListingSpecs(item)}
          </p>
        </div>
        <a
          href={item.canonicalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-[44px] min-h-[44px] shrink-0 items-center justify-center rounded-token-md bg-[var(--color-brand-primary-soft)] px-3.5 text-[13px] font-semibold text-[var(--color-brand-primary)] whitespace-nowrap hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)]"
        >
          Abrir anúncio
        </a>
      </div>
    ))}
  </div>
);

const PropertyMap: React.FC<MapProps> = ({
  properties,
  maxDistanceKm,
  totalCount,
  onSwitchToList,
}) => {
  const [userPos, setUserPos] = useState<[number, number] | null>(null);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const isMobile = useIsMobileViewport();

  const groupedProperties = useMemo(
    () => groupListingsByCoordinate(properties),
    [properties]
  );

  const selectedGroup: ListingMarkerGroup | null = useMemo(
    () => resolveSelectedCluster(groupedProperties, selectedKey),
    [groupedProperties, selectedKey]
  );

  const userIcon = useMemo(() => createUserLocationIcon(), []);

  useEffect(() => {
    if (!isMobile || !selectedGroup) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedKey(null);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isMobile, selectedGroup]);

  return (
    <div
      data-testid="property-map-container"
      className="relative isolate z-0 h-full min-h-[420px] w-full overflow-hidden md:h-[min(760px,calc(100vh-190px))] lg:h-[min(760px,calc(100vh-150px))] md:rounded-token-lg md:border md:border-[var(--color-border-default)] bg-[var(--color-bg-subtle)]"
    >
      <MapContainer
        center={CAMPINAS_CENTER}
        zoom={12}
        zoomControl={false}
        className="qc-leaflet-map h-full w-full"
      >
        <MapResizeSync isMobile={isMobile} />
        <MapOverlayControls
          isMobile={isMobile}
          hasBottomSheet={Boolean(isMobile && selectedGroup)}
          onUserLocation={setUserPos}
        />

        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        />

        {userPos && (
          <Marker position={userPos} icon={userIcon}>
            <Popup className="qc-leaflet-popup">
              <div className="p-3 text-[13px] font-medium text-[var(--color-text-primary)]">
                Sua localização atual
              </div>
            </Popup>
          </Marker>
        )}

        {maxDistanceKm && maxDistanceKm > 0 && (
          <Circle
            center={CAMPINAS_CENTER}
            radius={maxDistanceKm * 1000}
            pathOptions={{
              color: "#0f766e",
              fillColor: "#0f766e",
              className: "qc-radius-circle",
              weight: 2,
              fillOpacity: 0.14,
            }}
          />
        )}

        {groupedProperties.map((group) => {
          const isSelected = selectedGroup?.key === group.key;
          const markerIcon = createClusterIcon(group.count, isSelected);
          return (
            <Marker
              key={group.key}
              position={[group.lat, group.lon]}
              icon={markerIcon}
              zIndexOffset={isSelected ? 500 : 0}
              eventHandlers={{
                click: () => setSelectedKey(group.key),
                popupclose: () => {
                  setSelectedKey((prev) => (prev === group.key ? null : prev));
                },
              }}
            >
              {!isMobile && (
                <Popup
                  maxWidth={340}
                  autoPanPadding={[16, 16]}
                  className="qc-leaflet-popup"
                >
                  <div className="w-[244px] lg:w-[316px] p-3.5 text-[var(--color-text-primary)]">
                    <h3 className="mb-2 pr-10 text-[16px] font-semibold leading-tight text-[var(--color-text-primary)]">
                      {formatClusterPopupTitle(
                        group.neighborhood,
                        group.items[0]?.city,
                        group.count,
                        "desktop"
                      )}
                    </h3>
                    <div className="max-h-60 overflow-y-auto pr-0.5">
                      <ClusterListingRows items={group.items} />
                    </div>
                  </div>
                </Popup>
              )}
            </Marker>
          );
        })}
      </MapContainer>

      {/* Mobile (<768px): Peek bar when no marker is selected */}
      {isMobile && !selectedGroup && (
        <div
          data-testid="map-mobile-peek"
          className="absolute inset-x-0 bottom-0 z-[1050] rounded-t-token-lg border-t border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 pt-2.5 pb-3 shadow-lg"
        >
          <div
            className="mx-auto mb-2 h-1 w-9 rounded-token-xs bg-[var(--color-border-default)]"
            aria-hidden="true"
          />
          {onSwitchToList ? (
            <button
              type="button"
              onClick={onSwitchToList}
              className="flex min-h-[28px] w-full items-center justify-center text-center text-[14px] font-medium text-[var(--color-text-primary)] hover:text-[var(--color-brand-primary)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)]"
            >
              {formatMapPeekSummary(totalCount, properties.length)}
            </button>
          ) : (
            <p className="text-center text-[14px] font-medium text-[var(--color-text-primary)]">
              {formatMapPeekSummary(totalCount, properties.length)}
            </p>
          )}
        </div>
      )}

      {/* Mobile (<768px): Popup Bottom Sheet when a marker is selected */}
      {isMobile && selectedGroup && (
        <div
          role="dialog"
          aria-modal="false"
          aria-label={formatClusterPopupTitle(
            selectedGroup.neighborhood,
            selectedGroup.items[0]?.city,
            selectedGroup.count,
            "mobile"
          )}
          data-testid="map-mobile-bottom-sheet"
          className="absolute inset-x-0 bottom-0 z-[1100] flex max-h-[62%] flex-col overflow-hidden rounded-t-token-lg border-t border-[var(--color-border-default)] bg-[var(--color-bg-surface)] text-[var(--color-text-primary)] shadow-2xl"
        >
          <div
            className="flex shrink-0 justify-center pt-2.5 pb-1"
            aria-hidden="true"
          >
            <span className="h-1 w-9 rounded-token-xs bg-[var(--color-border-default)]" />
          </div>

          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--color-border-subtle)] px-4 pt-1 pb-2.5">
            <h2 className="text-[18px] font-semibold leading-tight text-[var(--color-text-primary)] truncate">
              {formatClusterPopupTitle(
                selectedGroup.neighborhood,
                selectedGroup.items[0]?.city,
                selectedGroup.count,
                "mobile"
              )}
            </h2>
            <button
              type="button"
              onClick={() => setSelectedKey(null)}
              aria-label="Fechar detalhes do marcador"
              data-testid="map-mobile-sheet-close"
              className="inline-flex h-[44px] w-[44px] min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-token-sm bg-[var(--color-bg-subtle)] text-[var(--color-text-primary)] hover:bg-[var(--color-bg-page)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-4 pb-3">
            <ClusterListingRows items={selectedGroup.items} />
          </div>
        </div>
      )}
    </div>
  );
};

export default PropertyMap;
