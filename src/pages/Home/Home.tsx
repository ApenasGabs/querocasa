import { useCallback, useEffect, useState } from "react";
import PropertyNavbarFilters from "../../components/Filters/PropertyNavbarFilters";
import PropertyMap from "../../components/Map/Map";
import Navbar from "../../components/Navbar/Navbar";
import PropertyList from "../../components/PropertyList/PropertyList";
import ThemeSelector from "../../components/ThemeSelector/ThemeSelector";
import {
  defaultFilters,
  fetchListings,
  formatFreshnessLabel,
  formatListingCount,
  formatRelativeDate,
  formatTabCount,
  ListingFilters,
  ListingSource,
  ListingsResponse,
  PropertyType,
  SortOption,
  TransactionType,
} from "../../services/dataService";

const VALID_SORTS: SortOption[] = [
  "recent",
  "price_asc",
  "price_desc",
  "price_m2_asc",
  "distance_asc",
];
const VALID_SOURCES: ListingSource[] = [
  "zap",
  "olx",
  "vivareal",
  "chavesnamao",
];
const VALID_PROPERTY_TYPES: PropertyType[] = [
  "house",
  "apartment",
  "kitnet",
  "other",
];

function readFiltersFromUrl(): ListingFilters {
  const params = new URLSearchParams(window.location.search);
  const txParam = params.get("tipo");
  const transactionType: TransactionType = txParam === "aluguel" ? "rent" : "sale";
  const rawSort = params.get("ordenar");
  const sortParam: SortOption = VALID_SORTS.includes(rawSort as SortOption)
    ? (rawSort as SortOption)
    : "recent";
  const rawSource = params.get("portal");
  const sourceParam: ListingSource | "" = VALID_SOURCES.includes(
    rawSource as ListingSource
  )
    ? (rawSource as ListingSource)
    : "";
  const rawPropertyType = params.get("imovel");
  const propertyTypeParam: PropertyType | "" = VALID_PROPERTY_TYPES.includes(
    rawPropertyType as PropertyType
  )
    ? (rawPropertyType as PropertyType)
    : "";
  const parseNum = (v: string | null): number | null => {
    if (!v) return null;
    const n = Number.parseInt(v, 10);
    return Number.isFinite(n) && n > 0 ? n : null;
  };
  return {
    transactionType,
    propertyType: propertyTypeParam,
    source: sourceParam,
    minPrice: parseNum(params.get("min")),
    maxPrice: parseNum(params.get("max")),
    minArea: parseNum(params.get("area")),
    rooms: parseNum(params.get("quartos")),
    bathrooms: parseNum(params.get("banheiros")),
    parking: parseNum(params.get("vagas")),
    q: params.get("q") || "",
    maxDistanceKm: parseNum(params.get("dist")),
    sort: sortParam,
    page: parseNum(params.get("pagina")) || 1,
    limit: 24,
  };
}

function writeFiltersToUrl(filters: ListingFilters): void {
  const params = new URLSearchParams();
  if (filters.transactionType === "rent") params.set("tipo", "aluguel");
  if (filters.propertyType) params.set("imovel", filters.propertyType);
  if (filters.source) params.set("portal", filters.source);
  if (filters.minPrice) params.set("min", String(filters.minPrice));
  if (filters.maxPrice) params.set("max", String(filters.maxPrice));
  if (filters.minArea) params.set("area", String(filters.minArea));
  if (filters.rooms) params.set("quartos", String(filters.rooms));
  if (filters.bathrooms) params.set("banheiros", String(filters.bathrooms));
  if (filters.parking) params.set("vagas", String(filters.parking));
  if (filters.q.trim()) params.set("q", filters.q.trim());
  if (filters.maxDistanceKm) params.set("dist", String(filters.maxDistanceKm));
  if (filters.sort !== "recent") params.set("ordenar", filters.sort);
  if (filters.page > 1) params.set("pagina", String(filters.page));

  const query = params.toString();
  const nextUrl = query ? `${window.location.pathname}?${query}` : window.location.pathname;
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
          setError(err instanceof Error ? err.message : "Erro ao carregar imóveis");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [filters]);

  const counts = response?.counts ?? { sale: 0, rent: 0 };
  const lastUpdatedLabel = formatRelativeDate(response?.lastUpdatedAt);
  const freshnessFull = formatFreshnessLabel(lastUpdatedLabel, false);
  const freshnessCompact = formatFreshnessLabel(lastUpdatedLabel, true);
  const countText = formatListingCount(response?.total, loading);

  const transactionTabs = (
    <div
      role="tablist"
      aria-label="Tipo de transação"
      className="grid grid-cols-2 md:inline-flex w-full md:w-auto items-center rounded-token-md border border-[var(--color-border-subtle)] bg-[var(--color-bg-subtle)] p-0.5 gap-1"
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
        Comprar ({formatTabCount(counts.sale)})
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
        Alugar ({formatTabCount(counts.rent)})
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-[var(--color-bg-page)] text-[var(--color-text-primary)]">
      <Navbar
        tabsSlot={transactionTabs}
        countText={countText}
        freshnessFull={freshnessFull}
        freshnessCompact={freshnessCompact}
        navbarEndButton={<ThemeSelector />}
      />
      <PropertyNavbarFilters
        filters={filters}
        onFilterChange={updateFilters}
        onResetFilters={handleResetFilters}
        navbarEndButton={
          <button
            type="button"
            onClick={() => setShowMap((prev) => !prev)}
            className={`btn btn-sm ${showMap ? "btn-primary" : "btn-ghost"}`}
          >
            {showMap ? "Ocultar mapa" : "Mapa"}
          </button>
        }
      />

      <main className="p-4 lg:p-6">
        <div
          className={`flex flex-col ${
            showMap ? "lg:flex-row gap-4" : ""
          }`}
        >
          <section className={showMap ? "w-full lg:w-2/3" : "w-full"}>
            {error && (
              <div className="alert alert-error mb-4">
                <span>{error}</span>
              </div>
            )}

            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 justify-items-center">
                {Array.from({ length: 8 }).map((_, index) => (
                  <div className="flex w-full sm:w-80 flex-col gap-3" key={index}>
                    <div className="skeleton h-48 w-full" />
                    <div className="skeleton h-6 w-1/2" />
                    <div className="skeleton h-4 w-3/4" />
                    <div className="skeleton h-8 w-full" />
                  </div>
                ))}
              </div>
            ) : response && response.items.length > 0 ? (
              <>
                <PropertyList properties={response.items} />
                {response.totalPages > 1 && (
                  <div className="flex items-center justify-center gap-2 mt-6">
                    <button
                      type="button"
                      className="btn btn-sm"
                      disabled={filters.page <= 1}
                      onClick={() =>
                        updateFilters({ ...filters, page: filters.page - 1 })
                      }
                    >
                      Anterior
                    </button>
                    <span className="text-sm px-2">
                      Página {response.page} de {response.totalPages}
                    </span>
                    <button
                      type="button"
                      className="btn btn-sm"
                      disabled={filters.page >= response.totalPages}
                      onClick={() =>
                        updateFilters({ ...filters, page: filters.page + 1 })
                      }
                    >
                      Próxima
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="card bg-base-100 shadow p-8 text-center max-w-lg mx-auto mt-8">
                <h2 className="text-lg font-bold mb-2">
                  Nenhum imóvel encontrado
                </h2>
                <p className="text-sm opacity-70 mb-4">
                  Ajuste os filtros ou limpe a busca para visualizar todos os
                  imóveis disponíveis em Campinas.
                </p>
                <button
                  type="button"
                  className="btn btn-primary btn-sm mx-auto"
                  onClick={handleResetFilters}
                >
                  Limpar filtros
                </button>
              </div>
            )}
          </section>

          {showMap && (
            <aside className="w-full lg:w-1/3 lg:sticky lg:top-4 self-start">
              <PropertyMap
                properties={response?.items ?? []}
                maxDistanceKm={filters.maxDistanceKm}
              />
            </aside>
          )}
        </div>
      </main>
    </div>
  );
};

export default Home;
