import { describe, expect, it } from "vitest";
import { defaultFilters } from "../../services/dataService";
import {
  formatErrorDisplayMessage,
  getNextPage,
  getPaginationState,
  getShowAllFilters,
  resolveHomeViewState,
} from "./homeHelpers";

describe("homeHelpers", () => {
  it("resolves loading, error, empty and ready view states in priority order", () => {
    expect(
      resolveHomeViewState({ loading: true, error: "HTTP 500", itemCount: 0 })
    ).toBe("loading");
    expect(
      resolveHomeViewState({ loading: false, error: "HTTP 500", itemCount: 5 })
    ).toBe("error");
    expect(
      resolveHomeViewState({ loading: false, error: null, itemCount: 0 })
    ).toBe("empty");
    expect(
      resolveHomeViewState({ loading: false, error: null, itemCount: 24 })
    ).toBe("ready");
  });

  it("computes pagination state for first, middle, last and single page", () => {
    expect(getPaginationState(1, 1)).toEqual({
      showPagination: false,
      page: 1,
      totalPages: 1,
      canPrev: false,
      canNext: false,
      label: "Página 1 de 1",
    });

    expect(getPaginationState(1, 46)).toEqual({
      showPagination: true,
      page: 1,
      totalPages: 46,
      canPrev: false,
      canNext: true,
      label: "Página 1 de 46",
    });

    expect(getPaginationState(2, 46)).toEqual({
      showPagination: true,
      page: 2,
      totalPages: 46,
      canPrev: true,
      canNext: true,
      label: "Página 2 de 46",
    });

    expect(getPaginationState(46, 46)).toEqual({
      showPagination: true,
      page: 46,
      totalPages: 46,
      canPrev: true,
      canNext: false,
      label: "Página 46 de 46",
    });

    expect(getNextPage(1, "prev", 46)).toBe(1);
    expect(getNextPage(1, "next", 46)).toBe(2);
    expect(getNextPage(46, "next", 46)).toBe(46);
    expect(getNextPage(3, "prev", 46)).toBe(2);
  });

  it("formats API error display message with HTTP status", () => {
    expect(formatErrorDisplayMessage("Falha ao buscar imóveis (HTTP 500)")).toBe(
      "Não foi possível conectar com a API no momento (HTTP 500)"
    );
    expect(formatErrorDisplayMessage("Network error")).toBe("Network error");
  });

  it("builds clean filters for 'Ver todos os imóveis' CTA", () => {
    const filteredRent = {
      ...defaultFilters("rent"),
      q: "Bairro inexistente",
      rooms: 3,
      page: 4,
    };

    expect(getShowAllFilters(filteredRent, { sale: 1098, rent: 1610 })).toEqual(
      defaultFilters("rent")
    );
    expect(getShowAllFilters(filteredRent, { sale: 1098, rent: 0 })).toEqual(
      defaultFilters("sale")
    );
  });
});
