import { defaultFilters, ListingFilters } from "../../services/dataService";

export type HomeViewState = "loading" | "error" | "empty" | "ready";

export interface ResolveHomeViewStateInput {
  loading: boolean;
  error: string | null;
  itemCount: number;
}

export interface PaginationState {
  showPagination: boolean;
  page: number;
  totalPages: number;
  canPrev: boolean;
  canNext: boolean;
  label: string;
}

/** Resolves the mutually exclusive content state for the Home listings section. */
export function resolveHomeViewState({
  loading,
  error,
  itemCount,
}: ResolveHomeViewStateInput): HomeViewState {
  if (loading) return "loading";
  if (error) return "error";
  if (itemCount > 0) return "ready";
  return "empty";
}

/** Computes pagination controls state, clamped page bounds, and human-readable label. */
export function getPaginationState(
  page: number,
  totalPages: number
): PaginationState {
  const safeTotal =
    Number.isFinite(totalPages) && totalPages > 0 ? Math.floor(totalPages) : 1;
  const safePage =
    Number.isFinite(page) && page > 0
      ? Math.min(Math.floor(page), safeTotal)
      : 1;

  return {
    showPagination: safeTotal > 1,
    page: safePage,
    totalPages: safeTotal,
    canPrev: safePage > 1,
    canNext: safePage < safeTotal,
    label: `Página ${safePage} de ${safeTotal}`,
  };
}

/** Calculates target page number for prev/next pagination navigation. */
export function getNextPage(
  currentPage: number,
  direction: "prev" | "next",
  totalPages: number
): number {
  const { page, totalPages: safeTotal } = getPaginationState(
    currentPage,
    totalPages
  );
  if (direction === "prev") return Math.max(1, page - 1);
  return Math.min(safeTotal, page + 1);
}

/** Formats API error message preserving HTTP status details when present. */
export function formatErrorDisplayMessage(error: string): string {
  const trimmed = error.trim();
  const httpMatch = trimmed.match(/HTTP\s+\d{3}/i);
  if (httpMatch) {
    return `Não foi possível conectar com a API no momento (${httpMatch[0].toUpperCase()})`;
  }
  return trimmed || "Não foi possível conectar com a API no momento";
}

/** Builds clean filters for the "Ver todos os imóveis" CTA in the empty state. */
export function getShowAllFilters(
  currentFilters: ListingFilters,
  counts?: { sale: number; rent: number } | null
): ListingFilters {
  if (
    counts &&
    counts[currentFilters.transactionType] === 0 &&
    counts.sale > 0
  ) {
    return defaultFilters("sale");
  }
  return defaultFilters(currentFilters.transactionType);
}
