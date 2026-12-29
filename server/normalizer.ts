import { createHash } from "node:crypto";
import type {
  ListingSource,
  NormalizedListing,
  PropertyType,
  RawListingInput,
  TransactionType,
} from "./types.ts";

export const CAMPINAS_CENTER = {
  lat: -22.9103015,
  lon: -47.0595007,
};

export const CAMPINAS_BBOX = {
  minLat: -23.2,
  maxLat: -22.6,
  minLon: -47.4,
  maxLon: -46.7,
};

export function normalizeText(value: string | null | undefined): string {
  if (!value) return "";
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function haversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
}

export function isValidCampinasCoord(
  lat: number | null | undefined,
  lon: number | null | undefined
): boolean {
  if (typeof lat !== "number" || typeof lon !== "number") return false;
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return false;
  if (
    lat < CAMPINAS_BBOX.minLat ||
    lat > CAMPINAS_BBOX.maxLat ||
    lon < CAMPINAS_BBOX.minLon ||
    lon > CAMPINAS_BBOX.maxLon
  ) {
    return false;
  }
  return haversineKm(CAMPINAS_CENTER.lat, CAMPINAS_CENTER.lon, lat, lon) <= 45;
}

function parseLocaleDecimal(raw: string): number | null {
  let cleaned = raw.trim();
  if (!cleaned) return null;
  if (cleaned.includes(",") && cleaned.includes(".")) {
    if (cleaned.lastIndexOf(",") > cleaned.lastIndexOf(".")) {
      cleaned = cleaned.replace(/\./g, "").replace(",", ".");
    } else {
      cleaned = cleaned.replace(/,/g, "");
    }
  } else if (cleaned.includes(",")) {
    cleaned = cleaned.replace(",", ".");
  } else if (/^\d{1,3}(\.\d{3})+$/.test(cleaned)) {
    cleaned = cleaned.replace(/\./g, "");
  }
  const parsed = Number.parseFloat(cleaned.replace(/[^\d.]/g, ""));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export function parseBrlToCents(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "number") {
    if (!Number.isFinite(value) || value <= 0) return null;
    return Math.round(value * 100);
  }
  const cleaned = String(value).replace(/R\$/gi, "").replace(/\s+/g, "").trim();
  const parsed = parseLocaleDecimal(cleaned);
  return parsed === null ? null : Math.round(parsed * 100);
}

export function parseInteger(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "number") {
    return Number.isFinite(value) && value >= 0 ? Math.round(value) : null;
  }
  const match = String(value).match(/\d+/);
  if (!match) return null;
  const parsed = Number.parseInt(match[0], 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

export function parseAreaM2(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "number") {
    return Number.isFinite(value) && value > 0 && value < 50000
      ? Number(value.toFixed(2))
      : null;
  }
  const match = String(value).match(/(\d+(?:[.,]\d+)*)/);
  if (!match) return null;
  const parsed = parseLocaleDecimal(match[1]);
  return parsed !== null && parsed > 0 && parsed < 50000
    ? Number(parsed.toFixed(2))
    : null;
}

const EXACT_DROP_PARAMS = new Set([
  "source",
  "fbclid",
  "gclid",
  "ref",
  "position",
  "search",
]);

export function sanitizeCanonicalUrl(
  rawUrl: string | undefined | null
): string | null {
  if (!rawUrl || typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (/house-item-\d+/i.test(trimmed)) return null;
  if (!/^https?:\/\//i.test(trimmed)) return null;
  try {
    const parsed = new URL(trimmed);
    for (const key of Array.from(parsed.searchParams.keys())) {
      const low = key.toLowerCase();
      if (low.startsWith("utm_") || EXACT_DROP_PARAMS.has(low)) {
        parsed.searchParams.delete(key);
      }
    }
    parsed.hash = "";
    if (parsed.pathname.length > 1 && parsed.pathname.endsWith("/")) {
      parsed.pathname = parsed.pathname.slice(0, -1);
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function extractNeighborhood(
  rawAddress: string,
  knownNeighborhoodNorms: Map<string, string> = new Map()
): string | null {
  if (!rawAddress) return null;
  const collapsed = rawAddress.replace(/\s+/g, " ").trim();

  const afterEm = collapsed.match(
    /\bem\s+([^,•|]+?)(?:,\s*campinas|\s*-\s*campinas|$)/i
  );
  if (afterEm && afterEm[1]) {
    const candidate = afterEm[1].replace(/\s*-\s*SP$/i, "").trim();
    if (candidate.length >= 2 && candidate.length <= 80 && !/\d{3,}/.test(candidate)) {
      return candidate;
    }
  }

  const campinasFirst = collapsed.match(
    /^campinas\s*[,|-]\s*([^,•|]+?)(?:\s*-\s*sp|$)/i
  );
  if (campinasFirst && campinasFirst[1]) {
    const candidate = campinasFirst[1].trim();
    if (candidate.length >= 2 && candidate.length <= 80) {
      return candidate;
    }
  }

  const dashSplit = collapsed.match(/[-–]\s*([^,\-–]+?),\s*campinas/i);
  if (dashSplit && dashSplit[1]) {
    const candidate = dashSplit[1].trim();
    if (candidate.length >= 2 && candidate.length <= 80) {
      return candidate;
    }
  }

  if (knownNeighborhoodNorms.size > 0) {
    const normAddress = ` ${normalizeText(collapsed)} `;
    let bestMatch: string | null = null;
    for (const [normKey, displayName] of knownNeighborhoodNorms.entries()) {
      if (normKey.length < 4) continue;
      if (normAddress.includes(` ${normKey} `)) {
        if (!bestMatch || normKey.length > normalizeText(bestMatch).length) {
          bestMatch = displayName;
        }
      }
    }
    if (bestMatch) return bestMatch;
  }

  const beforeCampinas = collapsed.match(/^([^,•|]+?),\s*campinas/i);
  if (beforeCampinas && beforeCampinas[1]) {
    const candidate = beforeCampinas[1].trim();
    if (
      candidate.length >= 2 &&
      candidate.length <= 60 &&
      !/^casa\s+para\b/i.test(candidate)
    ) {
      return candidate;
    }
  }

  return null;
}

function readFromLegacyDescription(
  description: RawListingInput["description"],
  keys: string[]
): string | null {
  if (!Array.isArray(description)) return null;
  for (const entry of description) {
    if (!entry || typeof entry !== "object") continue;
    for (const k of keys) {
      if (entry[k] !== undefined && entry[k] !== null && entry[k] !== "") {
        return String(entry[k]);
      }
    }
  }
  return null;
}

export function buildListingId(
  source: ListingSource,
  transactionType: TransactionType,
  canonicalUrl: string
): string {
  const hash = createHash("sha256")
    .update(`${source}|${transactionType}|${canonicalUrl}`)
    .digest("hex")
    .slice(0, 16);
  return `${source}_${transactionType}_${hash}`;
}

export function buildFingerprint(params: {
  transactionType: TransactionType;
  neighborhoodNorm: string | null;
  areaM2: number | null;
  rooms: number | null;
  priceCents: number | null;
}): string {
  const areaBucket = params.areaM2 ? Math.round(params.areaM2 / 5) * 5 : 0;
  const priceBucket = params.priceCents
    ? params.transactionType === "rent"
      ? Math.round(params.priceCents / 10000) * 100
      : Math.round(params.priceCents / 1000000) * 10000
    : 0;
  return [
    params.transactionType,
    params.neighborhoodNorm || "unknown",
    areaBucket,
    params.rooms || 0,
    priceBucket,
  ].join("|");
}

export function buildSearchTextNorm(parts: {
  neighborhood?: string | null;
  addressRaw?: string | null;
  title?: string | null;
  street?: string | null;
}): string {
  return normalizeText(
    [parts.neighborhood, parts.street, parts.addressRaw, parts.title]
      .filter(Boolean)
      .join(" ")
  );
}

const VALID_PROPERTY_TYPES = new Set<PropertyType>([
  "house",
  "apartment",
  "kitnet",
  "other",
]);

const KITNET_RE = /\b(kitnet|kitinete|quitinete|conjugado|studio|loft|flat)\b/;
const APARTMENT_RE = /\b(apartamento|cobertura|edificio)\b|\bapto\b(?!\s+(?:a|para|ao)\b)|\bed\s+(?=[a-z0-9]{3,})/;
const HOUSE_RE = /\b(casa|sobrado|village|vilage|residencia)\b/;

function classifyFromText(raw: string): PropertyType | null {
  const norm = normalizeText(raw);
  if (!norm) return null;
  if (KITNET_RE.test(norm) && !HOUSE_RE.test(norm)) {
    return "kitnet";
  }
  if (APARTMENT_RE.test(norm) && !/^casa\b/.test(norm)) {
    return "apartment";
  }
  if (HOUSE_RE.test(norm)) {
    return "house";
  }
  if (KITNET_RE.test(norm)) {
    return "kitnet";
  }
  return null;
}

export function inferPropertyType(input: {
  propertyType?: string | null;
  title?: string | null;
  canonicalUrl?: string | null;
  addressRaw?: string | null;
}): PropertyType {
  const explicit = input.propertyType?.trim().toLowerCase() as
    | PropertyType
    | undefined;
  if (explicit && VALID_PROPERTY_TYPES.has(explicit)) {
    return explicit;
  }

  // Prioritize title over URL/address to avoid false positives from street names or URL slugs.
  return (
    classifyFromText(input.title || "") ||
    classifyFromText(input.canonicalUrl || "") ||
    classifyFromText(input.addressRaw || "") ||
    "other"
  );
}

export function normalizeListingInput(
  source: ListingSource,
  transactionType: TransactionType,
  input: RawListingInput,
  knownNeighborhoodNorms: Map<string, string> = new Map()
): NormalizedListing | null {
  const originalUrl = (
    input.originalUrl ||
    input.canonicalUrl ||
    input.link ||
    ""
  ).trim();
  const canonicalUrl = sanitizeCanonicalUrl(input.canonicalUrl || input.link);
  if (!canonicalUrl) return null;

  const addressRaw = String(
    input.addressRaw || input.address || input.title || ""
  ).trim();
  const neighborhoodRaw =
    input.neighborhood?.trim() ||
    extractNeighborhood(addressRaw, knownNeighborhoodNorms);
  const neighborhoodNorm = neighborhoodRaw
    ? normalizeText(neighborhoodRaw)
    : null;

  const priceCents =
    typeof input.priceCents === "number" && input.priceCents > 0
      ? Math.round(input.priceCents)
      : parseBrlToCents(
          input.price ??
            readFromLegacyDescription(input.description, ["Price", "price"])
        );

  const condoFeeCents =
    typeof input.condoFeeCents === "number" && input.condoFeeCents > 0
      ? Math.round(input.condoFeeCents)
      : parseBrlToCents(input.condoFee);

  const iptuCents =
    typeof input.iptuCents === "number" && input.iptuCents > 0
      ? Math.round(input.iptuCents)
      : parseBrlToCents(input.iptu);

  const areaM2 = parseAreaM2(
    input.areaM2 ??
      readFromLegacyDescription(input.description, [
        "floorSize",
        "Tamanho do imóvel",
      ])
  );

  const rooms = parseInteger(
    input.rooms ??
      readFromLegacyDescription(input.description, [
        "numberOfRooms",
        "Quantidade de quartos",
      ])
  );

  const bathrooms = parseInteger(
    input.bathrooms ??
      readFromLegacyDescription(input.description, [
        "numberOfBathroomsTotal",
        "Quantidade de banheiros",
      ])
  );

  const parkingSpaces = parseInteger(
    input.parkingSpaces ??
      readFromLegacyDescription(input.description, [
        "numberOfParkingSpaces",
        "Quantidade de vagas de garagem",
      ])
  );

  const images = Array.isArray(input.images)
    ? Array.from(
        new Set(
          input.images
            .filter((img): img is string => typeof img === "string")
            .map((img) => img.trim())
            .filter((img) => /^https?:\/\//i.test(img))
        )
      ).slice(0, 12)
    : [];

  const advertisers = Array.isArray(input.advertisers)
    ? input.advertisers.slice(0, 10)
    : [];

  const validCoords = isValidCampinasCoord(input.lat, input.lon);

  let publishedAt: string | null = null;
  if (input.publishedAt) {
    const parsedDate = new Date(input.publishedAt);
    if (!Number.isNaN(parsedDate.getTime())) {
      publishedAt = parsedDate.toISOString();
    }
  }

  const title = input.title?.trim() || null;
  const street = input.street?.trim() || null;
  const neighborhood = neighborhoodRaw || null;

  const propertyType = inferPropertyType({
    propertyType: input.propertyType,
    title,
    canonicalUrl,
    addressRaw,
  });

  return {
    source,
    transactionType,
    propertyType,
    canonicalUrl,
    originalUrl: originalUrl || canonicalUrl,
    fingerprint: buildFingerprint({
      transactionType,
      neighborhoodNorm,
      areaM2,
      rooms,
      priceCents,
    }),
    title,
    addressRaw,
    street,
    neighborhood,
    neighborhoodNorm,
    searchTextNorm: buildSearchTextNorm({
      neighborhood,
      street,
      addressRaw,
      title,
    }),
    city: input.city?.trim() || "Campinas",
    state: input.state?.trim() || "SP",
    priceCents,
    condoFeeCents,
    iptuCents,
    areaM2,
    rooms,
    bathrooms,
    parkingSpaces,
    images,
    advertisers,
    lat: validCoords ? (input.lat as number) : null,
    lon: validCoords ? (input.lon as number) : null,
    publishedAt,
    rawJson: input.raw ? JSON.stringify(input.raw).slice(0, 8000) : null,
  };
}
