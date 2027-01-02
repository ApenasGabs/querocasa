export type ListingSource = "zap" | "olx" | "vivareal" | "chavesnamao";
export type TransactionType = "sale" | "rent";
export type PropertyType = "house" | "apartment" | "kitnet" | "other";
export type SortOption =
  | "recent"
  | "price_asc"
  | "price_desc"
  | "price_m2_asc"
  | "distance_asc";

export interface Listing {
  id: string;
  source: ListingSource;
  transactionType: TransactionType;
  propertyType: PropertyType;
  canonicalUrl: string;
  originalUrl: string;
  fingerprint: string;
  title: string | null;
  addressRaw: string;
  street: string | null;
  neighborhood: string | null;
  city: string;
  state: string;
  priceCents: number | null;
  condoFeeCents: number | null;
  iptuCents: number | null;
  areaM2: number | null;
  rooms: number | null;
  bathrooms: number | null;
  parkingSpaces: number | null;
  images: string[];
  lat: number | null;
  lon: number | null;
  distanceToCenterKm: number | null;
  publishedAt: string | null;
  firstSeenAt: string;
  lastSeenAt: string;
  status: "active" | "removed";
  previousPriceCents: number | null;
}

export interface ListingFilters {
  transactionType: TransactionType;
  propertyType?: PropertyType | "";
  source?: ListingSource | "";
  minPrice?: number | null;
  maxPrice?: number | null;
  minArea?: number | null;
  rooms?: number | null;
  bathrooms?: number | null;
  parking?: number | null;
  q: string;
  maxDistanceKm?: number | null;
  sort: SortOption;
  page: number;
  limit: number;
}

export interface ListingsResponse {
  items: Listing[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  counts: {
    sale: number;
    rent: number;
  };
  sources: Record<string, number>;
  lastUpdatedAt: string | null;
}

export interface GeoLocation {
  lat: number;
  lon: number;
  distanceToCenterKm?: number;
}

export interface GeoLocationsResponse {
  [location: string]: GeoLocation;
}

export interface LocationOption {
  label: string;
  value: string;
}

export const defaultFilters = (
  transactionType: TransactionType = "sale"
): ListingFilters => ({
  transactionType,
  propertyType: "",
  source: "",
  minPrice: null,
  maxPrice: null,
  minArea: null,
  rooms: null,
  bathrooms: null,
  parking: null,
  q: "",
  maxDistanceKm: null,
  sort: "recent",
  page: 1,
  limit: 24,
});

export async function fetchListings(
  filters: ListingFilters,
  signal?: AbortSignal
): Promise<ListingsResponse> {
  const params = new URLSearchParams();
  params.set("transactionType", filters.transactionType);
  params.set("sort", filters.sort);
  params.set("page", String(filters.page));
  params.set("limit", String(filters.limit));
  if (filters.propertyType) params.set("propertyType", filters.propertyType);
  if (filters.source) params.set("source", filters.source);
  if (filters.minPrice && filters.minPrice > 0) {
    params.set("minPrice", String(filters.minPrice));
  }
  if (filters.maxPrice && filters.maxPrice > 0) {
    params.set("maxPrice", String(filters.maxPrice));
  }
  if (filters.minArea && filters.minArea > 0) {
    params.set("minArea", String(filters.minArea));
  }
  if (filters.rooms && filters.rooms > 0) {
    params.set("rooms", String(filters.rooms));
  }
  if (filters.bathrooms && filters.bathrooms > 0) {
    params.set("bathrooms", String(filters.bathrooms));
  }
  if (filters.parking && filters.parking > 0) {
    params.set("parking", String(filters.parking));
  }
  if (filters.q.trim()) {
    params.set("q", filters.q.trim());
  }
  if (filters.maxDistanceKm && filters.maxDistanceKm > 0) {
    params.set("maxDistanceKm", String(filters.maxDistanceKm));
  }

  const response = await fetch(`/api/listings?${params.toString()}`, { signal });
  if (!response.ok) {
    throw new Error(`Falha ao buscar imóveis (HTTP ${response.status})`);
  }
  return (await response.json()) as ListingsResponse;
}

export async function fetchGeoLocations(): Promise<LocationOption[]> {
  const cached = localStorage.getItem("querocasa_geolocations_v2");
  const cacheTimestamp = localStorage.getItem("querocasa_geolocations_ts_v2");
  const oneDay = 24 * 60 * 60 * 1000;

  if (
    cached &&
    cacheTimestamp &&
    Date.now() - Number(cacheTimestamp) < oneDay
  ) {
    try {
      return JSON.parse(cached) as LocationOption[];
    } catch {
      // ignore corrupted cache
    }
  }

  try {
    const response = await fetch("/api/geolocations");
    if (!response.ok) {
      throw new Error("Failed to fetch geolocations");
    }
    const data = (await response.json()) as GeoLocationsResponse;
    const options = Object.keys(data).map((location) => ({
      label: location,
      value: location,
    }));
    localStorage.setItem("querocasa_geolocations_v2", JSON.stringify(options));
    localStorage.setItem("querocasa_geolocations_ts_v2", Date.now().toString());
    return options;
  } catch (error) {
    console.error("Error fetching geolocations:", error);
    return [];
  }
}

export function formatBrlFromCents(cents: number | null | undefined): string {
  if (cents === null || cents === undefined || !Number.isFinite(cents) || cents <= 0) {
    return "Preço sob consulta";
  }
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  });
}

export function formatRelativeDate(isoDate: string | null | undefined): string | null {
  if (!isoDate) return null;
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return null;
  const diffMs = Date.now() - parsed.getTime();
  const diffMinutes = Math.floor(diffMs / 60000);
  if (diffMinutes < 60) {
    return diffMinutes <= 1 ? "agora" : `há ${diffMinutes} min`;
  }
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `há ${diffHours}h`;
  }
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return "ontem";
  if (diffDays < 30) return `há ${diffDays} dias`;
  return parsed.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
  });
}

function normalizeCount(count: number | null | undefined): number {
  if (count === null || count === undefined || !Number.isFinite(count) || count < 0) {
    return 0;
  }
  return Math.floor(count);
}

/** Formats dynamic listing count with pt-BR grouping and singular/plural noun. */
export function formatListingCount(
  total: number | null | undefined,
  loading = false
): string {
  if (loading) return "Buscando...";
  const safeTotal = normalizeCount(total);
  const formatted = safeTotal.toLocaleString("pt-BR");
  return `${formatted} ${safeTotal === 1 ? "imóvel" : "imóveis"}`;
}

/** Formats tab counts with pt-BR grouping (e.g. 1.098). */
export function formatTabCount(count: number | null | undefined): string {
  return normalizeCount(count).toLocaleString("pt-BR");
}

/** Formats the header freshness badge label in full or compact mode. */
export function formatFreshnessLabel(
  relativeDate: string | null | undefined,
  compact = false
): string | null {
  if (!relativeDate) return null;
  const trimmed = relativeDate.trim();
  if (!trimmed) return null;
  if (compact) {
    return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
  }
  return `Coleta ${trimmed}`;
}
