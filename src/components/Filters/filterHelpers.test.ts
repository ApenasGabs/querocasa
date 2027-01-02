import { describe, expect, it } from "vitest";
import { defaultFilters, LocationOption } from "../../services/dataService";
import {
  buildSearchFromFilters,
  countActiveFilters,
  countMoreFilters,
  countTabletExtraFilters,
  filterLocationsByQuery,
  getActiveFilterChips,
  normalizeSearchText,
  parseOptionalPositiveInt,
  readFiltersFromSearch,
  removeFilterChip,
} from "./filterHelpers";

describe("filterHelpers", () => {
  it("normalizes accents with NFD and filters 394-style neighborhood options", () => {
    expect(normalizeSearchText("  Chácara da Barra  ")).toBe("chacara da barra");
    expect(normalizeSearchText("São Bernardo")).toBe("sao bernardo");

    const locations: LocationOption[] = [
      { label: "Cambuí", value: "Cambuí" },
      { label: "Chácara da Barra", value: "Chácara da Barra" },
      { label: "Taquaral", value: "Taquaral" },
      { label: "São Bernardo", value: "São Bernardo" },
    ];

    expect(filterLocationsByQuery(locations, "cambui")).toEqual([
      { label: "Cambuí", value: "Cambuí" },
    ]);
    expect(filterLocationsByQuery(locations, "sao bernardo")).toEqual([
      { label: "São Bernardo", value: "São Bernardo" },
    ]);
    expect(filterLocationsByQuery(locations, "")).toHaveLength(4);
  });

  it("parses optional positive integers safely", () => {
    expect(parseOptionalPositiveInt("70")).toBe(70);
    expect(parseOptionalPositiveInt(" 150000 ")).toBe(150000);
    expect(parseOptionalPositiveInt("0")).toBeNull();
    expect(parseOptionalPositiveInt("-10")).toBeNull();
    expect(parseOptionalPositiveInt("")).toBeNull();
    expect(parseOptionalPositiveInt(null)).toBeNull();
  });

  it("counts extra filters in Mais (N) and Tablet Filtros (N)", () => {
    const base = defaultFilters("sale");
    expect(countMoreFilters(base)).toBe(0);
    expect(countTabletExtraFilters(base)).toBe(0);

    const withMinArea = { ...base, minArea: 70 };
    expect(countMoreFilters(withMinArea)).toBe(1);

    const withBoth = { ...base, minArea: 70, bathrooms: 2 };
    expect(countMoreFilters(withBoth)).toBe(2);
    expect(countTabletExtraFilters(withBoth)).toBe(2);

    const withTabletExtras = {
      ...withBoth,
      parking: 1,
      maxDistanceKm: 10,
    };
    expect(countMoreFilters(withTabletExtras)).toBe(2);
    expect(countTabletExtraFilters(withTabletExtras)).toBe(4);
  });

  it("builds removable chips and removes each filter individually while resetting page to 1", () => {
    const active = {
      ...defaultFilters("sale"),
      q: "Cambuí",
      propertyType: "house" as const,
      rooms: 3,
      bathrooms: 2,
      parking: 1,
      minArea: 70,
      minPrice: 200000,
      maxPrice: 800000,
      maxDistanceKm: 15,
      source: "zap" as const,
      sort: "price_asc" as const,
      page: 3,
    };

    const chips = getActiveFilterChips(active);
    expect(chips.map((c) => c.label)).toEqual([
      "Cambuí",
      "Casa",
      "3+ qtos",
      "2+ ban",
      "1+ vaga",
      "70+ m²",
      "Mín R$ 200.000",
      "Máx R$ 800.000",
      "Até 15 km",
      "ZAP",
      "Menor preço",
    ]);
    expect(countActiveFilters(active)).toBe(11);

    const houseChip = chips.find((c) => c.id === "propertyType")!;
    const afterRemovingHouse = removeFilterChip(active, houseChip);
    expect(afterRemovingHouse.propertyType).toBe("");
    expect(afterRemovingHouse.rooms).toBe(3);
    expect(afterRemovingHouse.bathrooms).toBe(2);
    expect(afterRemovingHouse.page).toBe(1);

    const areaChip = chips.find((c) => c.id === "minArea")!;
    const afterRemovingArea = removeFilterChip(afterRemovingHouse, areaChip);
    expect(afterRemovingArea.minArea).toBeNull();
    expect(countMoreFilters(afterRemovingArea)).toBe(1);
  });

  it("syncs all 12 filters bidirectionally with URL and resets without hidden price ceiling", () => {
    const fullQuery =
      "?tipo=aluguel&q=Cambu%C3%AD&min=1500&max=4000&imovel=apartment&quartos=2&banheiros=2&vagas=1&area=65&dist=10&portal=vivareal&ordenar=price_m2_asc&pagina=2";
    const parsed = readFiltersFromSearch(fullQuery);

    expect(parsed).toEqual({
      transactionType: "rent",
      q: "Cambuí",
      minPrice: 1500,
      maxPrice: 4000,
      propertyType: "apartment",
      rooms: 2,
      bathrooms: 2,
      parking: 1,
      minArea: 65,
      maxDistanceKm: 10,
      source: "vivareal",
      sort: "price_m2_asc",
      page: 2,
      limit: 24,
    });

    const roundTripped = readFiltersFromSearch(`?${buildSearchFromFilters(parsed)}`);
    expect(roundTripped).toEqual(parsed);

    const resetSale = defaultFilters("sale");
    expect(resetSale.maxPrice).toBeNull();
    expect(resetSale.minPrice).toBeNull();
    expect(buildSearchFromFilters(resetSale)).toBe("");
    expect(countActiveFilters(resetSale)).toBe(0);
  });
});
