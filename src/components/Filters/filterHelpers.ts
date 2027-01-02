import {
  ListingFilters,
  ListingSource,
  LocationOption,
  PropertyType,
  SortOption,
  TransactionType,
} from "../../services/dataService";

export const VALID_SORTS: readonly SortOption[] = [
  "recent",
  "price_asc",
  "price_desc",
  "price_m2_asc",
  "distance_asc",
];

export const VALID_SOURCES: readonly ListingSource[] = [
  "zap",
  "olx",
  "vivareal",
  "chavesnamao",
];

export const VALID_PROPERTY_TYPES: readonly PropertyType[] = [
  "house",
  "apartment",
  "kitnet",
  "other",
];

export const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  house: "Casa",
  apartment: "Apartamento",
  kitnet: "Kitnet / Studio",
  other: "Outros",
};

export const PROPERTY_TYPE_SHORT_LABELS: Record<PropertyType, string> = {
  house: "Casa",
  apartment: "Apto",
  kitnet: "Kitnet",
  other: "Outros",
};

export const SOURCE_LABELS: Record<ListingSource, string> = {
  olx: "OLX",
  zap: "ZAP",
  vivareal: "VivaReal",
  chavesnamao: "Chaves na Mão",
};

export const SORT_LABELS: Record<SortOption, string> = {
  recent: "Mais recentes",
  price_asc: "Menor preço",
  price_desc: "Maior preço",
  price_m2_asc: "Menor R$/m²",
  distance_asc: "Mais perto do centro",
};

export interface ActiveFilterChip {
  id: string;
  label: string;
  clearPatch: Partial<ListingFilters>;
}

/** Normalizes text with Unicode NFD decomposition, stripping diacritics for accent-insensitive search. */
export function normalizeSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

/** Filters neighborhood autocomplete options using accent-insensitive NFD matching. */
export function filterLocationsByQuery(
  locations: LocationOption[],
  query: string
): LocationOption[] {
  const normalizedQuery = normalizeSearchText(query);
  if (!normalizedQuery) return locations;
  return locations.filter((loc) =>
    normalizeSearchText(loc.label).includes(normalizedQuery)
  );
}

/** Parses an optional positive integer from user input or URL query string. */
export function parseOptionalPositiveInt(
  raw: string | null | undefined
): number | null {
  if (!raw || !raw.trim()) return null;
  const n = Number.parseInt(raw.trim(), 10);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** Reads all 12 listing filters and pagination state from a URL search string. */
export function readFiltersFromSearch(search: string): ListingFilters {
  const params = new URLSearchParams(search);
  const txParam = params.get("tipo");
  const transactionType: TransactionType = txParam === "aluguel" ? "rent" : "sale";
  const rawSort = params.get("ordenar");
  const sort: SortOption = VALID_SORTS.includes(rawSort as SortOption)
    ? (rawSort as SortOption)
    : "recent";
  const rawSource = params.get("portal");
  const source: ListingSource | "" = VALID_SOURCES.includes(
    rawSource as ListingSource
  )
    ? (rawSource as ListingSource)
    : "";
  const rawPropertyType = params.get("imovel");
  const propertyType: PropertyType | "" = VALID_PROPERTY_TYPES.includes(
    rawPropertyType as PropertyType
  )
    ? (rawPropertyType as PropertyType)
    : "";

  return {
    transactionType,
    propertyType,
    source,
    minPrice: parseOptionalPositiveInt(params.get("min")),
    maxPrice: parseOptionalPositiveInt(params.get("max")),
    minArea: parseOptionalPositiveInt(params.get("area")),
    rooms: parseOptionalPositiveInt(params.get("quartos")),
    bathrooms: parseOptionalPositiveInt(params.get("banheiros")),
    parking: parseOptionalPositiveInt(params.get("vagas")),
    q: params.get("q") || "",
    maxDistanceKm: parseOptionalPositiveInt(params.get("dist")),
    sort,
    page: parseOptionalPositiveInt(params.get("pagina")) || 1,
    limit: 24,
  };
}

/** Serializes active listing filters into a URL query string without hidden defaults. */
export function buildSearchFromFilters(filters: ListingFilters): string {
  const params = new URLSearchParams();
  if (filters.transactionType === "rent") params.set("tipo", "aluguel");
  if (filters.propertyType) params.set("imovel", filters.propertyType);
  if (filters.source) params.set("portal", filters.source);
  if (filters.minPrice && filters.minPrice > 0) {
    params.set("min", String(filters.minPrice));
  }
  if (filters.maxPrice && filters.maxPrice > 0) {
    params.set("max", String(filters.maxPrice));
  }
  if (filters.minArea && filters.minArea > 0) {
    params.set("area", String(filters.minArea));
  }
  if (filters.rooms && filters.rooms > 0) {
    params.set("quartos", String(filters.rooms));
  }
  if (filters.bathrooms && filters.bathrooms > 0) {
    params.set("banheiros", String(filters.bathrooms));
  }
  if (filters.parking && filters.parking > 0) {
    params.set("vagas", String(filters.parking));
  }
  if (filters.q.trim()) params.set("q", filters.q.trim());
  if (filters.maxDistanceKm && filters.maxDistanceKm > 0) {
    params.set("dist", String(filters.maxDistanceKm));
  }
  if (filters.sort !== "recent") params.set("ordenar", filters.sort);
  if (filters.page > 1) params.set("pagina", String(filters.page));

  return params.toString();
}

/** Counts extra filters exposed inside the Desktop "Mais filtros" popover. */
export function countMoreFilters(filters: ListingFilters): number {
  let count = 0;
  if (filters.minArea && filters.minArea > 0) count += 1;
  if (filters.bathrooms && filters.bathrooms > 0) count += 1;
  return count;
}

/** Counts filters not shown directly in the 2-row Tablet bar (for the Tablet "Filtros (N)" badge). */
export function countTabletExtraFilters(filters: ListingFilters): number {
  let count = countMoreFilters(filters);
  if (filters.parking && filters.parking > 0) count += 1;
  if (filters.maxDistanceKm && filters.maxDistanceKm > 0) count += 1;
  return count;
}

function formatCompactBrl(value: number): string {
  return `R$ ${value.toLocaleString("pt-BR")}`;
}

/** Builds removable filter chips for all currently active filters. */
export function getActiveFilterChips(filters: ListingFilters): ActiveFilterChip[] {
  const chips: ActiveFilterChip[] = [];

  if (filters.q.trim()) {
    chips.push({
      id: "q",
      label: filters.q.trim(),
      clearPatch: { q: "" },
    });
  }
  if (filters.propertyType) {
    chips.push({
      id: "propertyType",
      label: PROPERTY_TYPE_SHORT_LABELS[filters.propertyType],
      clearPatch: { propertyType: "" },
    });
  }
  if (filters.rooms && filters.rooms > 0) {
    chips.push({
      id: "rooms",
      label: `${filters.rooms}+ qtos`,
      clearPatch: { rooms: null },
    });
  }
  if (filters.bathrooms && filters.bathrooms > 0) {
    chips.push({
      id: "bathrooms",
      label: `${filters.bathrooms}+ ban`,
      clearPatch: { bathrooms: null },
    });
  }
  if (filters.parking && filters.parking > 0) {
    chips.push({
      id: "parking",
      label: `${filters.parking}+ ${filters.parking === 1 ? "vaga" : "vagas"}`,
      clearPatch: { parking: null },
    });
  }
  if (filters.minArea && filters.minArea > 0) {
    chips.push({
      id: "minArea",
      label: `${filters.minArea}+ m²`,
      clearPatch: { minArea: null },
    });
  }
  if (filters.minPrice && filters.minPrice > 0) {
    chips.push({
      id: "minPrice",
      label: `Mín ${formatCompactBrl(filters.minPrice)}`,
      clearPatch: { minPrice: null },
    });
  }
  if (filters.maxPrice && filters.maxPrice > 0) {
    chips.push({
      id: "maxPrice",
      label: `Máx ${formatCompactBrl(filters.maxPrice)}`,
      clearPatch: { maxPrice: null },
    });
  }
  if (filters.maxDistanceKm && filters.maxDistanceKm > 0) {
    chips.push({
      id: "maxDistanceKm",
      label: `Até ${filters.maxDistanceKm} km`,
      clearPatch: { maxDistanceKm: null },
    });
  }
  if (filters.source) {
    chips.push({
      id: "source",
      label: SOURCE_LABELS[filters.source],
      clearPatch: { source: "" },
    });
  }
  if (filters.sort !== "recent") {
    chips.push({
      id: "sort",
      label: SORT_LABELS[filters.sort],
      clearPatch: { sort: "recent" },
    });
  }

  return chips;
}

/** Counts all active filters shown on the Mobile "Filtros" trigger badge. */
export function countActiveFilters(filters: ListingFilters): number {
  return getActiveFilterChips(filters).length;
}

/** Produces the next filter state when removing a single chip, resetting pagination to page 1. */
export function removeFilterChip(
  filters: ListingFilters,
  chip: ActiveFilterChip
): ListingFilters {
  return {
    ...filters,
    ...chip.clearPatch,
    page: 1,
  };
}
