import { describe, expect, it } from "vitest";
import { Listing } from "../../services/dataService";
import {
  formatClusterPopupTitle,
  formatMapListingPrice,
  formatMapListingSpecs,
  formatMapPeekSummary,
  groupListingsByCoordinate,
  resolveSelectedCluster,
  shouldClosePopupOnContainerResize,
  toggleMapState,
} from "./mapHelpers";

function makeListing(overrides: Partial<Listing> = {}): Listing {
  return {
    id: "listing-1",
    source: "zap",
    transactionType: "sale",
    propertyType: "apartment",
    canonicalUrl: "https://example.com/imovel-1",
    originalUrl: "https://example.com/imovel-1",
    fingerprint: "fp-1",
    title: "Apartamento no Cambuí",
    addressRaw: "Cambuí, Campinas",
    street: null,
    neighborhood: "Cambuí",
    city: "Campinas",
    state: "SP",
    priceCents: 54000000,
    condoFeeCents: 68000,
    iptuCents: 14500,
    areaM2: 80,
    rooms: 3,
    bathrooms: 2,
    parkingSpaces: 2,
    images: [],
    lat: -22.89514,
    lon: -47.05321,
    distanceToCenterKm: 1.8,
    publishedAt: "2027-01-01T12:00:00Z",
    firstSeenAt: "2027-01-01T12:00:00Z",
    lastSeenAt: "2027-01-01T12:00:00Z",
    status: "active",
    previousPriceCents: null,
    ...overrides,
  };
}

describe("mapHelpers", () => {
  it("groups listings by 4-decimal coordinate key and skips null/non-finite coords", () => {
    const properties: Listing[] = [
      makeListing({ id: "a", lat: -22.89511, lon: -47.05324, neighborhood: "Cambuí" }),
      makeListing({ id: "b", lat: -22.89514, lon: -47.05321, neighborhood: "Cambuí" }),
      makeListing({ id: "c", lat: -22.82001, lon: -47.08001, neighborhood: "Barão Geraldo" }),
      makeListing({ id: "d", lat: null, lon: -47.05 }),
      makeListing({ id: "e", lat: -22.9, lon: Number.NaN }),
    ];

    const groups = groupListingsByCoordinate(properties);
    expect(groups).toHaveLength(2);
    expect(groups[0]).toMatchObject({
      key: "-22.8951_-47.0532",
      neighborhood: "Cambuí",
      count: 2,
    });
    expect(groups[0].items.map((item) => item.id)).toEqual(["a", "b"]);
    expect(groups[1]).toMatchObject({
      key: "-22.8200_-47.0800",
      neighborhood: "Barão Geraldo",
      count: 1,
    });
  });

  it("resolves selected cluster and returns null when filtered out", () => {
    const groups = groupListingsByCoordinate([
      makeListing({ id: "a", lat: -22.8951, lon: -47.0532 }),
    ]);

    expect(resolveSelectedCluster(groups, "-22.8951_-47.0532")?.count).toBe(1);
    expect(resolveSelectedCluster(groups, "-22.0000_-47.0000")).toBeNull();
    expect(resolveSelectedCluster(groups, null)).toBeNull();
  });

  it("formats desktop and mobile popup headers with singular/plural nouns", () => {
    expect(formatClusterPopupTitle("Cambuí", "Campinas", 3, "desktop")).toBe(
      "Cambuí (3 imóveis)"
    );
    expect(formatClusterPopupTitle("Cambuí", "Campinas", 1, "desktop")).toBe(
      "Cambuí (1 imóvel)"
    );
    expect(formatClusterPopupTitle("Cambuí", "Campinas", 3, "mobile")).toBe(
      "Cambuí · 3 imóveis"
    );
    expect(formatClusterPopupTitle(null, "Campinas", 2, "mobile")).toBe(
      "Campinas · 2 imóveis"
    );
  });

  it("formats map listing price and specs cleanly", () => {
    expect(formatMapListingPrice(54000000, "sale")).toBe("R$\u00a0540.000");
    expect(formatMapListingPrice(285000, "rent")).toBe("R$\u00a02.850/mês");
    expect(formatMapListingPrice(null, "rent")).toBe("Preço sob consulta");

    expect(
      formatMapListingSpecs({
        areaM2: 80,
        rooms: 3,
        bathrooms: 2,
        parkingSpaces: 1,
      })
    ).toBe("80 m² • 3 qts • 2 ban • 1 vaga");
  });

  it("formats mobile peek summary and toggles map state", () => {
    expect(formatMapPeekSummary(1098, 24)).toBe(
      "Toque em um marcador ou veja 1.098 imóveis"
    );
    expect(formatMapPeekSummary(null, 1)).toBe(
      "Toque em um marcador ou veja 1 imóvel"
    );
    expect(toggleMapState(false)).toBe(true);
    expect(toggleMapState(true)).toBe(false);
  });

  it("closes open popup only when container width changes significantly", () => {
    expect(shouldClosePopupOnContainerResize(557, 352)).toBe(true);
    expect(shouldClosePopupOnContainerResize(352, 557)).toBe(true);
    expect(shouldClosePopupOnContainerResize(557, 557)).toBe(false);
    expect(shouldClosePopupOnContainerResize(557, 558)).toBe(false);
    expect(shouldClosePopupOnContainerResize(0, 352)).toBe(false);
    expect(shouldClosePopupOnContainerResize(352, 0)).toBe(false);
  });
});
