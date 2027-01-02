import { describe, expect, it } from "vitest";
import {
  calculatePricePerM2,
  formatExtraFees,
  formatListingPrice,
  formatLocationLabel,
  formatPreviousPriceLabel,
  formatPricePerM2,
  formatPropertySpecs,
  getValidImages,
  hasPriceDrop,
  isRecentListing,
} from "./propertyCardHelpers";

describe("propertyCardHelpers", () => {
  it("calculates and formats R$/m² only for sale listings with positive price and area", () => {
    expect(calculatePricePerM2(45900000, 95)).toBe(4832);
    expect(formatPricePerM2(45900000, 95, "sale")).toBe("R$ 4.832/m²");
    expect(formatPricePerM2(54000000, 80, "sale")).toBe("R$ 6.750/m²");
    expect(formatPricePerM2(285000, 74, "rent")).toBeNull();
    expect(formatPricePerM2(null, 80, "sale")).toBeNull();
    expect(formatPricePerM2(45900000, 0, "sale")).toBeNull();
    expect(formatPricePerM2(45900000, null, "sale")).toBeNull();
  });

  it("detects Novo badge for listings published or seen within 48 hours", () => {
    const now = new Date("2027-01-02T12:00:00Z").getTime();
    const within2h = "2027-01-02T10:00:00Z";
    const exactly48h = "2026-12-31T12:00:00Z";
    const over48h = "2026-12-31T11:59:00Z";
    const futureDate = "2027-01-03T12:00:00Z";

    expect(isRecentListing(within2h, over48h, now)).toBe(true);
    expect(isRecentListing(exactly48h, over48h, now)).toBe(true);
    expect(isRecentListing(null, within2h, now)).toBe(true);
    expect(isRecentListing(over48h, within2h, now)).toBe(false);
    expect(isRecentListing(futureDate, within2h, now)).toBe(false);
    expect(isRecentListing(null, null, now)).toBe(false);
    expect(isRecentListing("invalid-date", null, now)).toBe(false);
  });

  it("detects price drops and formats 'Antes: R$ ...' label", () => {
    expect(hasPriceDrop(45900000, 51000000)).toBe(true);
    expect(hasPriceDrop(51000000, 51000000)).toBe(false);
    expect(hasPriceDrop(52000000, 51000000)).toBe(false);
    expect(hasPriceDrop(null, 51000000)).toBe(false);
    expect(hasPriceDrop(45900000, null)).toBe(false);

    expect(
      formatPreviousPriceLabel({
        priceCents: 45900000,
        previousPriceCents: 51000000,
        transactionType: "sale",
      })
    ).toBe("Antes: R$\u00a0510.000");

    expect(
      formatPreviousPriceLabel({
        priceCents: 285000,
        previousPriceCents: 310000,
        transactionType: "rent",
      })
    ).toBe("Antes: R$\u00a03.100/mês");

    expect(
      formatPreviousPriceLabel({
        priceCents: 54000000,
        previousPriceCents: null,
        transactionType: "sale",
      })
    ).toBeNull();
  });

  it("formats listing price with /mês on rent and 'Preço sob consulta' when missing", () => {
    expect(formatListingPrice(null, "sale")).toEqual({
      amount: "Preço sob consulta",
      suffix: null,
    });
    expect(formatListingPrice(0, "rent")).toEqual({
      amount: "Preço sob consulta",
      suffix: null,
    });
    expect(formatListingPrice(285000, "rent")).toEqual({
      amount: "R$\u00a02.850",
      suffix: "/mês",
    });
    expect(formatListingPrice(45900000, "sale")).toEqual({
      amount: "R$\u00a0459.000",
      suffix: null,
    });
  });

  it("formats condo/IPTU fees, compact specs, location, and valid image fallbacks", () => {
    expect(formatExtraFees(42000, 11600)).toBe("Cond. R$\u00a0420 • IPTU R$\u00a0116");
    expect(formatExtraFees(null, 9500)).toBe("IPTU R$\u00a095");
    expect(formatExtraFees(null, null)).toBeNull();

    expect(
      formatPropertySpecs({
        areaM2: 95,
        rooms: 3,
        bathrooms: 2,
        parkingSpaces: 2,
      })
    ).toBe("95 m² • 3 qts • 2 ban • 2 vagas");

    expect(
      formatPropertySpecs({
        areaM2: 38,
        rooms: 1,
        bathrooms: 1,
        parkingSpaces: null,
      })
    ).toBe("38 m² • 1 qt • 1 ban");

    expect(
      formatPropertySpecs({
        areaM2: null,
        rooms: null,
        bathrooms: null,
        parkingSpaces: null,
      })
    ).toBe("Detalhes não informados");

    expect(
      formatLocationLabel({
        neighborhood: "Vila Iza",
        city: "Campinas",
        addressRaw: "Rua X",
      })
    ).toBe("Vila Iza, Campinas");

    expect(
      formatLocationLabel({
        neighborhood: null,
        city: "Campinas",
        addressRaw: "Centro, Campinas",
      })
    ).toBe("Centro, Campinas");

    expect(getValidImages(["", "  "], "/fallback.png")).toEqual(["/fallback.png"]);
    expect(getValidImages(["https://img.example/1.jpg", ""], "/fallback.png")).toEqual([
      "https://img.example/1.jpg",
    ]);
  });
});
