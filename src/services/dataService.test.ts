import { describe, expect, it } from "vitest";
import {
  formatBrlFromCents,
  formatFreshnessLabel,
  formatListingCount,
  formatTabCount,
} from "./dataService";

describe("dataService formatting and singular/plural counts", () => {
  it("formats listing count with singular and plural in pt-BR", () => {
    expect(formatListingCount(0, false)).toBe("0 imóveis");
    expect(formatListingCount(1, false)).toBe("1 imóvel");
    expect(formatListingCount(2, false)).toBe("2 imóveis");
    expect(formatListingCount(1098, false)).toBe("1.098 imóveis");
    expect(formatListingCount(null, false)).toBe("0 imóveis");
    expect(formatListingCount(-5, false)).toBe("0 imóveis");
    expect(formatListingCount(42, true)).toBe("Buscando...");
  });

  it("formats tab counts with pt-BR thousand separators", () => {
    expect(formatTabCount(0)).toBe("0");
    expect(formatTabCount(1098)).toBe("1.098");
    expect(formatTabCount(1610)).toBe("1.610");
    expect(formatTabCount(undefined)).toBe("0");
  });

  it("formats freshness label in full and compact variants", () => {
    expect(formatFreshnessLabel("há 4h", false)).toBe("Coleta há 4h");
    expect(formatFreshnessLabel("há 4h", true)).toBe("Há 4h");
    expect(formatFreshnessLabel("agora", false)).toBe("Coleta agora");
    expect(formatFreshnessLabel("agora", true)).toBe("Agora");
    expect(formatFreshnessLabel(null, false)).toBeNull();
    expect(formatFreshnessLabel("", true)).toBeNull();
  });

  it("formats BRL currency or fallback when price is missing", () => {
    expect(formatBrlFromCents(null)).toBe("Preço sob consulta");
    expect(formatBrlFromCents(0)).toBe("Preço sob consulta");
    expect(formatBrlFromCents(45900000)).toContain("459.000");
  });
});
