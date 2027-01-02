import { formatBrlFromCents, Listing } from "../../services/dataService";

export const SOURCE_LABELS: Record<Listing["source"], string> = {
  olx: "OLX",
  zap: "ZAP",
  vivareal: "VivaReal",
  chavesnamao: "Chaves na Mão",
};

export const PROPERTY_TYPE_LABELS: Record<Listing["propertyType"], string> = {
  house: "Casa",
  apartment: "Apto",
  kitnet: "Kitnet",
  other: "Imóvel",
};

const HOURS_48_MS = 48 * 60 * 60 * 1000;

/** Calculates rounded BRL price per square meter when price and area are positive. */
export function calculatePricePerM2(
  priceCents: number | null | undefined,
  areaM2: number | null | undefined
): number | null {
  if (
    priceCents === null ||
    priceCents === undefined ||
    !Number.isFinite(priceCents) ||
    priceCents <= 0 ||
    areaM2 === null ||
    areaM2 === undefined ||
    !Number.isFinite(areaM2) ||
    areaM2 <= 0
  ) {
    return null;
  }
  return Math.round(priceCents / 100 / areaM2);
}

/** Formats R$/m² label for sale listings when price and area are valid. */
export function formatPricePerM2(
  priceCents: number | null | undefined,
  areaM2: number | null | undefined,
  transactionType: Listing["transactionType"]
): string | null {
  if (transactionType !== "sale") return null;
  const pricePerM2 = calculatePricePerM2(priceCents, areaM2);
  if (pricePerM2 === null) return null;
  return `R$ ${pricePerM2.toLocaleString("pt-BR")}/m²`;
}

/** Returns true when the listing was published or first seen within the last 48 hours. */
export function isRecentListing(
  publishedAt: string | null | undefined,
  firstSeenAt: string | null | undefined,
  nowMs: number = Date.now()
): boolean {
  const refDate = publishedAt || firstSeenAt;
  if (!refDate) return false;
  const refMs = new Date(refDate).getTime();
  if (!Number.isFinite(refMs)) return false;
  const diffMs = nowMs - refMs;
  return diffMs >= 0 && diffMs <= HOURS_48_MS;
}

/** Returns true when a valid current price is strictly lower than a valid previous price. */
export function hasPriceDrop(
  priceCents: number | null | undefined,
  previousPriceCents: number | null | undefined
): boolean {
  if (
    priceCents === null ||
    priceCents === undefined ||
    previousPriceCents === null ||
    previousPriceCents === undefined ||
    !Number.isFinite(priceCents) ||
    !Number.isFinite(previousPriceCents) ||
    priceCents <= 0 ||
    previousPriceCents <= 0
  ) {
    return false;
  }
  return priceCents < previousPriceCents;
}

/** Formats the strikethrough previous price label when a price drop occurred. */
export function formatPreviousPriceLabel(
  property: Pick<Listing, "priceCents" | "previousPriceCents" | "transactionType">
): string | null {
  if (!hasPriceDrop(property.priceCents, property.previousPriceCents)) {
    return null;
  }
  const suffix = property.transactionType === "rent" ? "/mês" : "";
  return `Antes: ${formatBrlFromCents(property.previousPriceCents)}${suffix}`;
}

/** Formats the primary price string and optional /mês suffix for rent listings. */
export function formatListingPrice(
  priceCents: number | null | undefined,
  transactionType: Listing["transactionType"]
): { amount: string; suffix: string | null } {
  const amount = formatBrlFromCents(priceCents);
  const hasNumericPrice =
    priceCents !== null &&
    priceCents !== undefined &&
    Number.isFinite(priceCents) &&
    priceCents > 0;

  return {
    amount,
    suffix: hasNumericPrice && transactionType === "rent" ? "/mês" : null,
  };
}

/** Formats condo fee and IPTU line when either value is positive. */
export function formatExtraFees(
  condoFeeCents: number | null | undefined,
  iptuCents: number | null | undefined
): string | null {
  const parts: string[] = [];
  if (condoFeeCents && Number.isFinite(condoFeeCents) && condoFeeCents > 0) {
    parts.push(`Cond. ${formatBrlFromCents(condoFeeCents)}`);
  }
  if (iptuCents && Number.isFinite(iptuCents) && iptuCents > 0) {
    parts.push(`IPTU ${formatBrlFromCents(iptuCents)}`);
  }
  return parts.length > 0 ? parts.join(" • ") : null;
}

/** Formats compact property specs line (e.g. 95 m² • 3 qts • 2 ban • 2 vagas). */
export function formatPropertySpecs(
  property: Pick<Listing, "areaM2" | "rooms" | "bathrooms" | "parkingSpaces">
): string {
  const parts = [
    property.areaM2 && property.areaM2 > 0
      ? `${Math.round(property.areaM2)} m²`
      : null,
    property.rooms && property.rooms > 0
      ? `${property.rooms} ${property.rooms > 1 ? "qts" : "qt"}`
      : null,
    property.bathrooms && property.bathrooms > 0
      ? `${property.bathrooms} ban`
      : null,
    property.parkingSpaces && property.parkingSpaces > 0
      ? `${property.parkingSpaces} ${property.parkingSpaces > 1 ? "vagas" : "vaga"}`
      : null,
  ].filter(Boolean);

  return parts.length > 0 ? parts.join(" • ") : "Detalhes não informados";
}

/** Formats neighborhood/city display text with safe fallback. */
export function formatLocationLabel(
  property: Pick<Listing, "neighborhood" | "city" | "addressRaw">
): string {
  if (property.neighborhood) {
    return `${property.neighborhood}${property.city ? `, ${property.city}` : ""}`;
  }
  return property.addressRaw || "Localização não informada";
}

/** Returns non-empty listing image URLs or a single-item fallback list. */
export function getValidImages(
  images: string[] | null | undefined,
  fallbackImage: string
): string[] {
  if (!Array.isArray(images)) return [fallbackImage];
  const filtered = images.filter(
    (img) => typeof img === "string" && img.trim().length > 0
  );
  return filtered.length > 0 ? filtered : [fallbackImage];
}
