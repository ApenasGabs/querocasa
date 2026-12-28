export type ListingSource = "zap" | "olx" | "vivareal" | "chavesnamao";
export type TransactionType = "sale" | "rent";
export type PropertyType = "house" | "apartment" | "kitnet" | "other";
export type ListingStatus = "active" | "removed";
export type SortOption =
  | "recent"
  | "price_asc"
  | "price_desc"
  | "price_m2_asc"
  | "distance_asc";

export interface RawListingInput {
  canonicalUrl?: string;
  link?: string;
  originalUrl?: string;
  propertyType?: PropertyType | null;
  title?: string;
  address?: string;
  addressRaw?: string;
  street?: string | null;
  neighborhood?: string | null;
  city?: string;
  state?: string;
  price?: string | number | null;
  priceCents?: number | null;
  condoFee?: string | number | null;
  condoFeeCents?: number | null;
  iptu?: string | number | null;
  iptuCents?: number | null;
  areaM2?: string | number | null;
  rooms?: string | number | null;
  bathrooms?: string | number | null;
  parkingSpaces?: string | number | null;
  images?: string[];
  advertisers?: Array<{ name?: string; url?: string }>;
  lat?: number | null;
  lon?: number | null;
  publishedAt?: string | null;
  scrapedAt?: string | null;
  description?: Array<Record<string, unknown>> | string | null;
  raw?: unknown;
}

export interface NormalizedListing {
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
  neighborhoodNorm: string | null;
  searchTextNorm: string;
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
  advertisers: Array<{ name?: string; url?: string }>;
  lat: number | null;
  lon: number | null;
  publishedAt: string | null;
  rawJson: string | null;
}

export interface ListingRecord {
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
  status: ListingStatus;
  previousPriceCents: number | null;
}

export interface ListingQueryFilters {
  transactionType?: TransactionType;
  propertyType?: PropertyType;
  source?: ListingSource;
  minPrice?: number;
  maxPrice?: number;
  minArea?: number;
  rooms?: number;
  bathrooms?: number;
  parking?: number;
  q?: string;
  maxDistanceKm?: number;
  sort?: SortOption;
  page?: number;
  limit?: number;
  includeRemoved?: boolean;
}

export interface ListingsResponse {
  items: ListingRecord[];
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

export interface GeoLocationEntry {
  lat: number;
  lon: number;
  distanceToCenterKm: number;
}
