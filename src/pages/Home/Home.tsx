import {
  ArrowLeft,
  ArrowRight,
  List,
  RotateCcw,
  Search,
  TriangleAlert,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import {
  buildSearchFromFilters,
  readFiltersFromSearch,
} from "../../components/Filters/filterHelpers";
import PropertyNavbarFilters from "../../components/Filters/PropertyNavbarFilters";
import PropertyMap from "../../components/Map/Map";
import { toggleMapState } from "../../components/Map/mapHelpers";
import Navbar from "../../components/Navbar/Navbar";
import PropertyList from "../../components/PropertyList/PropertyList";
import { getPropertyGridClassName } from "../../components/PropertyList/propertyListHelpers";
import ThemeSelector from "../../components/ThemeSelector/ThemeSelector";
import {
  defaultFilters,
  fetchListings,
  formatFreshnessLabel,
  formatListingCount,
  formatRelativeDate,
  formatTabCount,
  ListingFilters,
  ListingsResponse,
  TransactionType,
} from "../../services/dataService";
import {
  formatErrorDisplayMessage,
  getNextPage,
  getPaginationState,
  getShowAllFilters,
  resolveHomeViewState,
} from "./homeHelpers";

function readFiltersFromUrl(): ListingFilters {
  return readFiltersFromSearch(window.location.search);
}

function writeFiltersToUrl(filters: ListingFilters): void {
  const query = buildSearchFromFilters(filters);
  const nextUrl = query
    ? `${window.location.pathname}?${query}`
    : window.location.pathname;
  window.history.replaceState(null, "", nextUrl);
}

const Home = () => {
  const [filters, setFilters] = useState<ListingFilters>(() =>
    readFiltersFromUrl()
  );
  const [response, setResponse] = useState<ListingsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showMap, setShowMap] = useState(false);
  const [retryToken, setRetryToken] = useState(0);

  const updateFilters = useCallback((next: ListingFilters) => {
    setFilters(next);
    writeFiltersToUrl(next);
  }, []);

  const handleTransactionChange = (transactionType: TransactionType) => {
    updateFilters({
      ...defaultFilters(transactionType),
      q: filters.q,
      sort: filters.sort,
    });
  };

  const handleResetFilters = () => {
    updateFilters(defaultFilters(filters.transactionType));
  };

  const handleShowAllListings = () => {
    updateFilters(getShowAllFilters(filters, response?.counts));
  };

  const handleRetry = () => {
    setRetryToken((prev) => prev + 1);
  };

  const handlePageChange = (direction: "prev" | "next") => {
    const targetPage = getNextPage(
      filters.page,
      direction,
      response?.totalPages ?? 1
    );
    if (targetPage === filters.page) return;
    updateFilters({ ...filters, page: targetPage });
    if (typeof window !== "undefined" && typeof window.scrollTo === "function") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    fetchListings(filters, controller.signal)
      .then((data) => {
        setResponse(data);
      })
      .catch((err) => {
        if ((err as Error).name !== "AbortError") {
          setError(
            err instanceof Error ? err.message : "Erro ao carregar imóveis"
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [filters, retryToken]);

  const counts = response?.counts ?? { sale: 0, rent: 0 };
  const lastUpdatedLabel = formatRelativeDate(response?.lastUpdatedAt);
  const freshnessFull = formatFreshnessLabel(lastUpdatedLabel, false);
  const freshnessCompact = formatFreshnessLabel(lastUpdatedLabel, true);
  const countText = formatListingCount(response?.total, loading);

  const viewState = resolveHomeViewState({
    loading,
    error,
    itemCount: response?.items.length ?? 0,
  });

  const pagination = getPaginationState(
    response?.page ?? filters.page,
    response?.totalPages ?? 1
  );

  const transactionTabs = (
    <div className="flex w-full items-center gap-2 md:w-auto">
      <div
        role="tablist"
        aria-label="Tipo de transação"
        className={`grid grid-cols-2 md:inline-flex ${
          showMap ? "flex-1 min-w-0" : "w-full"
        } md:w-auto items-center rounded-token-md border border-[var(--color-border-subtle)] bg-[var(--color-bg-subtle)] p-0.5 gap-1`}
      >
        <button
          type="button"
          role="tab"
          aria-selected={filters.transactionType === "sale"}
          onClick={() => handleTransactionChange("sale")}
          className={`inline-flex min-h-[44px] items-center justify-center rounded-token-sm px-3 lg:px-4 text-[14px] font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] ${
            filters.transactionType === "sale"
              ? "bg-[var(--color-brand-primary)] text-[var(--color-brand-on-primary)]"
              : "bg-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
          }`}
        >
          <span>Comprar</span>
          <span className={showMap ? "hidden md:inline" : ""}>
            &nbsp;({formatTabCount(counts.sale)})
          </span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={filters.transactionType === "rent"}
          onClick={() => handleTransactionChange("rent")}
          className={`inline-flex min-h-[44px] items-center justify-center rounded-token-sm px-3 lg:px-4 text-[14px] font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] ${
            filters.transactionType === "rent"
              ? "bg-[var(--color-brand-primary)] text-[var(--color-brand-on-primary)]"
              : "bg-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
          }`}
        >
          <span>Alugar</span>
          <span className={showMap ? "hidden md:inline" : ""}>
            &nbsp;({formatTabCount(counts.rent)})
          </span>
        </button>
      </div>

      {showMap && (
        <button
          type="button"
          onClick={() => setShowMap((prev) => toggleMapState(prev))}
          data-testid="mobile-map-list-button"
          aria-label="Voltar para lista de imóveis"
          className="inline-flex md:hidden h-[44px] min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-token-sm bg-[var(--color-brand-primary)] px-3.5 text-[14px] font-semibold text-[var(--color-brand-on-primary)] whitespace-nowrap transition-opacity hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)]"
        >
          <List className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Lista</span>
        </button>
      )}
    </div>
  );

  return (
    <div
      className={
        showMap
          ? "h-[100dvh] flex flex-col overflow-hidden md:block md:h-auto md:overflow-visible bg-[var(--color-bg-page)] text-[var(--color-text-primary)]"
          : "min-h-screen bg-[var(--color-bg-page)] text-[var(--color-text-primary)]"
      }
    >
      <Navbar
        tabsSlot={transactionTabs}
        countText={countText}
        freshnessFull={freshnessFull}
        freshnessCompact={freshnessCompact}
        navbarEndButton={<ThemeSelector />}
        hideMobileMeta={showMap}
      />
      <div className={showMap ? "hidden md:block" : ""}>
        <PropertyNavbarFilters
          filters={filters}
          onFilterChange={updateFilters}
          onResetFilters={handleResetFilters}
          showMap={showMap}
          onToggleMap={() => setShowMap((prev) => toggleMapState(prev))}
        />
      </div>

      <main
        className={
          showMap
            ? "flex-1 min-h-0 p-0 md:px-6 md:py-5 lg:py-6"
            : "px-3.5 md:px-6 py-4 md:py-5 lg:py-6"
        }
      >
        <div
          className={`flex flex-col ${
            showMap ? "h-full md:h-auto md:flex-row gap-0 md:gap-4" : ""
          }`}
        >
          <section
            className={
              showMap
                ? "hidden md:block md:w-1/2 lg:w-7/12 xl:w-[60%] min-w-0"
                : "w-full"
            }
          >
            {viewState === "loading" && (
              <div data-testid="loading-state">
                <p
                  role="status"
                  aria-live="polite"
                  className="mb-4 text-[14px] font-medium text-[var(--color-text-secondary)]"
                >
                  Buscando imóveis em Campinas
                </p>
                <div className={getPropertyGridClassName(showMap)}>
                  {Array.from({ length: 8 }).map((_, index) => (
                    <div
                      key={index}
                      className="flex flex-col overflow-hidden rounded-token-md border border-[var(--color-border-default)] bg-[var(--color-bg-surface)]"
                    >
                      <div className="h-48 w-full animate-pulse bg-[var(--color-bg-subtle)]" />
                      <div className="flex flex-col gap-2.5 p-4">
                        <div className="h-5 w-1/2 animate-pulse rounded-token-sm bg-[var(--color-bg-subtle)]" />
                        <div className="h-4 w-3/4 animate-pulse rounded-token-sm bg-[var(--color-bg-subtle)]" />
                        <div className="h-4 w-5/6 animate-pulse rounded-token-sm bg-[var(--color-bg-subtle)]" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {viewState === "error" && (
              <div
                role="alert"
                data-testid="error-state"
                className="mx-auto mt-4 sm:mt-8 flex max-w-md flex-col items-center rounded-token-lg border border-[var(--color-border-default)] bg-[var(--color-status-error-soft)] p-6 sm:p-8 text-center"
              >
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--color-bg-surface)] text-[var(--color-status-error)]">
                  <TriangleAlert className="h-7 w-7" aria-hidden="true" />
                </div>
                <h2 className="mb-2 text-[20px] font-semibold leading-[1.2] text-[var(--color-status-error)]">
                  Falha ao carregar imóveis
                </h2>
                <p className="mb-6 text-[14px] text-[var(--color-text-primary)]">
                  {error ? formatErrorDisplayMessage(error) : ""}
                </p>
                <button
                  type="button"
                  onClick={handleRetry}
                  className="inline-flex h-[44px] min-h-[44px] w-full items-center justify-center gap-2 rounded-token-md bg-[var(--color-status-error)] px-5 text-[16px] font-medium text-[var(--color-bg-surface)] transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-status-error)]"
                >
                  <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Tentar novamente</span>
                </button>
              </div>
            )}

            {viewState === "ready" && response && (
              <>
                <PropertyList properties={response.items} showMap={showMap} />
                {pagination.showPagination && (
                  <nav
                    aria-label="Paginação"
                    data-testid="pagination-controls"
                    className="mt-6 flex flex-wrap items-center justify-center gap-3"
                  >
                    <button
                      type="button"
                      disabled={!pagination.canPrev}
                      onClick={() => handlePageChange("prev")}
                      className={`inline-flex h-[44px] min-h-[44px] items-center justify-center gap-1.5 rounded-token-md border px-4 text-[14px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] ${
                        pagination.canPrev
                          ? "border-[var(--color-border-default)] bg-[var(--color-bg-surface)] text-[var(--color-text-primary)] hover:bg-[var(--color-bg-subtle)]"
                          : "cursor-not-allowed border-[var(--color-border-subtle)] bg-[var(--color-bg-subtle)] text-[var(--color-text-secondary)] opacity-60"
                      }`}
                    >
                      <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Anterior</span>
                    </button>

                    <span className="px-2 text-[14px] font-medium text-[var(--color-text-primary)] whitespace-nowrap">
                      {pagination.label}
                    </span>

                    <button
                      type="button"
                      disabled={!pagination.canNext}
                      onClick={() => handlePageChange("next")}
                      className={`inline-flex h-[44px] min-h-[44px] items-center justify-center gap-1.5 rounded-token-md border px-4 text-[14px] font-semibold transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] ${
                        pagination.canNext
                          ? "border-transparent bg-[var(--color-brand-primary)] text-[var(--color-brand-on-primary)] hover:opacity-90"
                          : "cursor-not-allowed border-[var(--color-border-subtle)] bg-[var(--color-bg-subtle)] text-[var(--color-text-secondary)] opacity-60"
                      }`}
                    >
                      <span>Próxima</span>
                      <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                    </button>
                  </nav>
                )}
              </>
            )}

            {viewState === "empty" && (
              <div
                data-testid="empty-state"
                className="mx-auto mt-4 sm:mt-8 flex max-w-md flex-col items-center rounded-token-lg border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-6 sm:p-8 text-center"
              >
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-token-lg bg-[var(--color-brand-primary-soft)] text-[var(--color-brand-primary)]">
                  <Search className="h-7 w-7" aria-hidden="true" />
                </div>
                <h2 className="mb-2 text-[20px] font-semibold leading-[1.2] text-[var(--color-text-primary)]">
                  Nenhum imóvel encontrado
                </h2>
                <p className="mb-6 text-[14px] text-[var(--color-text-secondary)]">
                  Ajuste os filtros ou limpe a busca para ver todos os imóveis em
                  Campinas
                </p>
                <div className="flex w-full flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="inline-flex h-[44px] min-h-[44px] w-full items-center justify-center rounded-token-md bg-[var(--color-brand-primary)] px-4 text-[16px] font-medium text-[var(--color-brand-on-primary)] transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)]"
                  >
                    Limpar filtros
                  </button>
                  <button
                    type="button"
                    onClick={handleShowAllListings}
                    className="inline-flex h-[44px] min-h-[44px] w-full items-center justify-center rounded-token-md border border-[var(--color-border-default)] bg-[var(--color-bg-subtle)] px-4 text-[16px] font-medium text-[var(--color-text-primary)] transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)]"
                  >
                    Ver todos os imóveis
                  </button>
                </div>
              </div>
            )}
          </section>

          {showMap && (
            <aside className="h-full w-full md:h-auto md:w-1/2 lg:w-5/12 xl:w-[40%] md:sticky md:top-4 md:self-start min-w-0">
              <PropertyMap
                properties={response?.items ?? []}
                maxDistanceKm={filters.maxDistanceKm}
                totalCount={response?.total ?? null}
                onSwitchToList={() => setShowMap(false)}
              />
            </aside>
          )}
        </div>
      </main>
    </div>
  );
};

export default Home;
