import { formatBrlFromCents, Listing } from "../../services/dataService";
import { formatPropertySpecs } from "../PropertyCard/propertyCardHelpers";

export const CAMPINAS_CENTER: [number, number] = [-22.9103015, -47.0595007];

export interface ListingMarkerGroup {
  key: string;
  lat: number;
  lon: number;
  neighborhood: string;
  count: number;
  items: Listing[];
}

/** Groups listings with valid finite coordinates into map marker clusters by 4-decimal key. */
export function groupListingsByCoordinate(
  properties: Listing[]
): ListingMarkerGroup[] {
  const groups = new Map<string, Listing[]>();

  for (const property of properties) {
    if (
      property.lat === null ||
      property.lon === null ||
      !Number.isFinite(property.lat) ||
      !Number.isFinite(property.lon)
    ) {
      continue;
    }
    const key = `${property.lat.toFixed(4)}_${property.lon.toFixed(4)}`;
    const existing = groups.get(key);
    if (existing) {
      existing.push(property);
    } else {
      groups.set(key, [property]);
    }
  }

  return Array.from(groups.entries()).map(([key, items]) => {
    const first = items[0];
    return {
      key,
      lat: first.lat as number,
      lon: first.lon as number,
      neighborhood: first.neighborhood || first.city || "Campinas",
      count: items.length,
      items,
    };
  });
}

/** Resolves the currently selected marker group, returning null when absent from results. */
export function resolveSelectedCluster(
  groups: ListingMarkerGroup[],
  selectedKey: string | null
): ListingMarkerGroup | null {
  if (!selectedKey) return null;
  return groups.find((group) => group.key === selectedKey) ?? null;
}

/** Formats cluster popup header for desktop Leaflet popup or mobile bottom sheet. */
export function formatClusterPopupTitle(
  neighborhood: string | null | undefined,
  city: string | null | undefined,
  count: number,
  variant: "desktop" | "mobile" = "desktop"
): string {
  const safeCount =
    Number.isFinite(count) && count > 0 ? Math.floor(count) : 0;
  const areaLabel = neighborhood?.trim() || city?.trim() || "Campinas";
  const noun = safeCount === 1 ? "imóvel" : "imóveis";

  if (variant === "mobile") {
    return `${areaLabel} · ${safeCount} ${noun}`;
  }
  return `${areaLabel} (${safeCount} ${noun})`;
}

/** Formats listing price for map popups without appending /mês to unavailable prices. */
export function formatMapListingPrice(
  priceCents: number | null | undefined,
  transactionType: Listing["transactionType"]
): string {
  const formatted = formatBrlFromCents(priceCents);
  const hasNumericPrice =
    priceCents !== null &&
    priceCents !== undefined &&
    Number.isFinite(priceCents) &&
    priceCents > 0;
  if (hasNumericPrice && transactionType === "rent") {
    return `${formatted}/mês`;
  }
  return formatted;
}

/** Reuses card specs formatting for concise map popup rows. */
export function formatMapListingSpecs(
  property: Pick<Listing, "areaM2" | "rooms" | "bathrooms" | "parkingSpaces">
): string {
  return formatPropertySpecs(property);
}

/** Formats mobile map bottom peek bar summary text. */
export function formatMapPeekSummary(
  totalCount: number | null | undefined,
  visibleCount: number
): string {
  const rawCount =
    totalCount !== null &&
    totalCount !== undefined &&
    Number.isFinite(totalCount) &&
    totalCount >= 0
      ? Math.floor(totalCount)
      : Math.max(0, Math.floor(visibleCount));
  const noun = rawCount === 1 ? "imóvel" : "imóveis";
  return `Toque em um marcador ou veja ${rawCount.toLocaleString("pt-BR")} ${noun}`;
}

/** Toggles map visibility state cleanly. */
export function toggleMapState(currentShowMap: boolean): boolean {
  return !currentShowMap;
}

/** Returns true when a real container width change warrants closing open popups to prevent clipping. */
export function shouldClosePopupOnContainerResize(
  previousWidth: number,
  nextWidth: number
): boolean {
  if (
    !Number.isFinite(previousWidth) ||
    !Number.isFinite(nextWidth) ||
    previousWidth <= 0 ||
    nextWidth <= 0
  ) {
    return false;
  }
  return Math.abs(nextWidth - previousWidth) >= 2;
}
