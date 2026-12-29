import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { DatabaseSync } from "node:sqlite";
import { openDatabase } from "./db.ts";
import { ListingRepository } from "./repository.ts";

describe("ListingRepository", () => {
  let db: DatabaseSync;
  let repo: ListingRepository;

  beforeEach(() => {
    db = openDatabase(":memory:");
    repo = new ListingRepository(db, { allowRemoteGeocode: false });
  });

  afterEach(() => {
    db.close();
  });

  it("deduplicates by canonical url and records price history on drops", async () => {
    const url = "https://sp.olx.com.br/grande-campinas/imoveis/casa-teste-1";
    const first = await repo.upsertListingsBatch("olx", "sale", [
      {
        canonicalUrl: url,
        neighborhood: "Parque São Jorge",
        address: "Campinas, Parque São Jorge",
        price: "R$ 450.000",
        areaM2: 140,
        rooms: 3,
      },
    ]);
    expect(first.added).toBe(1);

    const second = await repo.upsertListingsBatch("olx", "sale", [
      {
        canonicalUrl: url + "?utm_source=test",
        neighborhood: "Parque São Jorge",
        address: "Campinas, Parque São Jorge",
        price: "R$ 420.000",
        areaM2: 140,
        rooms: 3,
      },
    ]);
    expect(second.added).toBe(0);
    expect(second.updated).toBe(1);

    const res = repo.queryListings({ transactionType: "sale" });
    expect(res.total).toBe(1);
    expect(res.items[0].priceCents).toBe(42000000);
    expect(res.items[0].previousPriceCents).toBe(45000000);
    expect(res.items[0].lat).not.toBeNull();
  });

  it("searches neighborhoods, streets and titles accent-insensitively (Issue #52)", async () => {
    await repo.upsertListingsBatch("olx", "rent", [
      {
        canonicalUrl: "https://sp.olx.com.br/grande-campinas/imoveis/aluguel-1",
        neighborhood: "Parque São Jorge",
        street: "Rua José Bonifácio",
        address: "Campinas, Parque São Jorge",
        price: "R$ 2.500",
      },
      {
        canonicalUrl: "https://sp.olx.com.br/grande-campinas/imoveis/aluguel-2",
        neighborhood: "Taquaral",
        title: "Casa próxima à Lagoa",
        address: "Campinas, Taquaral",
        price: "R$ 3.500",
      },
    ]);

    expect(repo.queryListings({ transactionType: "rent", q: "sao jorge" }).total).toBe(1);
    expect(repo.queryListings({ transactionType: "rent", q: "jose bonifacio" }).total).toBe(1);
    expect(repo.queryListings({ transactionType: "rent", q: "proxima a lagoa" }).total).toBe(1);
  });

  it("restores full dataset when filters are cleared (Issue #53)", async () => {
    await repo.upsertListingsBatch("zap", "sale", [
      {
        canonicalUrl: "https://www.zapimoveis.com.br/imovel/casa-a-id-1",
        neighborhood: "Taquaral",
        price: "R$ 400.000",
        rooms: 2,
      },
      {
        canonicalUrl: "https://www.zapimoveis.com.br/imovel/casa-b-id-2",
        neighborhood: "Cambuí",
        price: "R$ 1.500.000",
        rooms: 4,
      },
    ]);

    const unfiltered = repo.queryListings({ transactionType: "sale" });
    expect(unfiltered.total).toBe(2);

    const filtered = repo.queryListings({
      transactionType: "sale",
      maxPrice: 500000,
    });
    expect(filtered.total).toBe(1);

    const reset = repo.queryListings({ transactionType: "sale" });
    expect(reset.total).toBe(unfiltered.total);
  });

  it("never removes active listings on failed/partial/small runs (Issue #41)", async () => {
    const urls = Array.from({ length: 6 }, (_, i) =>
      `https://sp.olx.com.br/grande-campinas/imoveis/casa-keep-${i}`
    );
    await repo.upsertListingsBatch(
      "olx",
      "sale",
      urls.map((u) => ({ canonicalUrl: u, price: "R$ 300.000" }))
    );

    // 4 blocked/partial or truncated runs (isFullScan: false) must not increment misses
    for (let i = 0; i < 4; i++) {
      const runId = repo.startRun("olx", "sale");
      repo.finishRun(runId, { status: "blocked", seenUrls: [] });
      const truncatedRunId = repo.startRun("olx", "sale");
      repo.finishRun(truncatedRunId, {
        status: "success",
        seenUrls: urls.slice(1),
        pagesScraped: 2,
        isFullScan: false,
      });
    }
    expect(repo.queryListings({ transactionType: "sale" }).total).toBe(6);

    // 3 successful full runs missing urls[0] mark it as removed
    const seen = urls.slice(1);
    for (let i = 0; i < 3; i++) {
      const runId = repo.startRun("olx", "sale");
      repo.finishRun(runId, {
        status: "success",
        seenUrls: seen,
        pagesScraped: 2,
        isFullScan: true,
      });
    }
    expect(repo.queryListings({ transactionType: "sale" }).total).toBe(5);
  });

  it("orders by most recent first by default", async () => {
    await repo.upsertListingsBatch("olx", "sale", [
      {
        canonicalUrl: "https://sp.olx.com.br/grande-campinas/imoveis/casa-antiga",
        price: "R$ 200.000",
        publishedAt: "2026-12-01T10:00:00.000Z",
      },
      {
        canonicalUrl: "https://sp.olx.com.br/grande-campinas/imoveis/casa-nova",
        price: "R$ 490.000",
        publishedAt: "2026-12-28T12:00:00.000Z",
      },
    ]);

    const res = repo.queryListings({ transactionType: "sale", sort: "recent" });
    expect(res.items[0].canonicalUrl).toContain("casa-nova");
    expect(res.items[1].canonicalUrl).toContain("casa-antiga");
  });

  it("filters by propertyType and minimum parking spaces", async () => {
    await repo.upsertListingsBatch("olx", "rent", [
      {
        canonicalUrl: "https://sp.olx.com.br/grande-campinas/imoveis/casa-2-vagas",
        title: "Casa para alugar",
        propertyType: "house",
        price: "R$ 3.500",
        parkingSpaces: 2,
      },
      {
        canonicalUrl: "https://sp.olx.com.br/grande-campinas/imoveis/apto-1-vaga",
        title: "Apartamento para alugar",
        propertyType: "apartment",
        price: "R$ 2.600",
        parkingSpaces: 1,
      },
      {
        canonicalUrl: "https://sp.olx.com.br/grande-campinas/imoveis/kitnet-0-vaga",
        title: "Kitnet para alugar",
        propertyType: "kitnet",
        price: "R$ 1.300",
        parkingSpaces: 0,
      },
    ]);

    expect(
      repo.queryListings({ transactionType: "rent", propertyType: "apartment" }).total
    ).toBe(1);
    expect(
      repo.queryListings({ transactionType: "rent", propertyType: "kitnet" }).total
    ).toBe(1);
    expect(
      repo.queryListings({ transactionType: "rent", parking: 2 }).total
    ).toBe(1);
    expect(
      repo.queryListings({ transactionType: "rent", parking: 1 }).total
    ).toBe(2);
  });
});
