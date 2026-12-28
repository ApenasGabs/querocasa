import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { DatabaseSync } from "node:sqlite";
import { createApp } from "./app.ts";
import { openDatabase } from "./db.ts";
import { ListingRepository } from "./repository.ts";

describe("QueroCasa API", () => {
  let db: DatabaseSync;
  let app: ReturnType<typeof createApp>;
  const token = "test-secret-token";

  beforeEach(() => {
    db = openDatabase(":memory:");
    const repo = new ListingRepository(db, { allowRemoteGeocode: false });
    app = createApp(repo, { ingestApiKey: token });
  });

  afterEach(() => {
    db.close();
  });

  it("exposes healthz, ping, geolocations and listings publicly", async () => {
    const ping = await app.request("/api/ping");
    expect(ping.status).toBe(200);
    expect(await ping.json()).toEqual({ message: "pong" });

    const health = await app.request("/api/healthz");
    expect(health.status).toBe(200);
    const healthBody = (await health.json()) as { status: string; cachedNeighborhoods: number };
    expect(healthBody.status).toBe("ok");
    expect(healthBody.cachedNeighborhoods).toBeGreaterThan(100);

    const geo = await app.request("/api/geolocations");
    expect(geo.status).toBe(200);
  });

  it("protects /api/ingest/* with bearer token", async () => {
    const unauth = await app.request("/api/ingest/runs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ source: "olx", transactionType: "sale" }),
    });
    expect(unauth.status).toBe(401);

    const runResp = await app.request("/api/ingest/runs", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ source: "olx", transactionType: "rent" }),
    });
    expect(runResp.status).toBe(201);
    const { runId } = (await runResp.json()) as { runId: string };

    const ingestResp = await app.request("/api/ingest/listings", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        runId,
        source: "olx",
        transactionType: "rent",
        items: [
          {
            canonicalUrl: "https://sp.olx.com.br/grande-campinas/imoveis/rent-1",
            neighborhood: "Taquaral",
            price: "R$ 2.800",
            areaM2: 110,
            rooms: 2,
          },
          {
            canonicalUrl: "https://www.zapimoveis.com.br/imovel/house-item-99",
            price: "R$ 2.500",
          },
        ],
      }),
    });
    expect(ingestResp.status).toBe(200);
    const ingestJson = (await ingestResp.json()) as { accepted: number; rejected: number };
    expect(ingestJson.accepted).toBe(1);
    expect(ingestJson.rejected).toBe(1);

    const finishResp = await app.request(`/api/ingest/runs/${runId}/finish`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status: "success", pagesScraped: 1, seenUrls: [] }),
    });
    expect(finishResp.status).toBe(200);

    const listResp = await app.request("/api/listings?transactionType=rent");
    expect(listResp.status).toBe(200);
    const listJson = (await listResp.json()) as { total: number; counts: { rent: number } };
    expect(listJson.total).toBe(1);
    expect(listJson.counts.rent).toBe(1);
  });
});
