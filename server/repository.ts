import { randomUUID } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { Geocoder } from "./geocoder.ts";
import {
  buildListingId,
  CAMPINAS_CENTER,
  haversineKm,
  normalizeListingInput,
  normalizeText,
} from "./normalizer.ts";
import type {
  ListingQueryFilters,
  ListingRecord,
  ListingSource,
  ListingsResponse,
  PropertyType,
  RawListingInput,
  TransactionType,
} from "./types.ts";

const MIN_SEEN_FOR_REMOVAL = 5;
const MAX_CONSECUTIVE_MISSES = 3;

export class ListingRepository {
  private readonly db: DatabaseSync;
  public readonly geocoder: Geocoder;

  constructor(db: DatabaseSync, options: { allowRemoteGeocode?: boolean } = {}) {
    this.db = db;
    this.geocoder = new Geocoder(db, {
      allowRemoteLookup: options.allowRemoteGeocode ?? false,
    });
  }

  startRun(source: ListingSource, transactionType: TransactionType): string {
    const id = randomUUID();
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO scrape_runs (id, source, transaction_type, started_at, status)
         VALUES (?, ?, ?, ?, 'running')`
      )
      .run(id, source, transactionType, now);
    return id;
  }

  async upsertListingsBatch(
    source: ListingSource,
    transactionType: TransactionType,
    rawItems: RawListingInput[],
    runId?: string
  ): Promise<{
    received: number;
    accepted: number;
    rejected: number;
    added: number;
    updated: number;
    canonicalUrls: string[];
  }> {
    const now = new Date().toISOString();
    const known = this.geocoder.getKnownNeighborhoodNorms();
    const canonicalUrls: string[] = [];

    let added = 0;
    let updated = 0;
    let rejected = 0;

    const selectExisting = this.db.prepare(
      `SELECT id, price_cents, condo_fee_cents, first_seen_at, lat, lon, distance_to_center_km, published_at, status
       FROM listings
       WHERE source = ? AND transaction_type = ? AND canonical_url = ?`
    );

    const insertListing = this.db.prepare(`
      INSERT INTO listings (
        id, source, transaction_type, property_type, canonical_url, original_url, fingerprint,
        title, address_raw, street, neighborhood, neighborhood_norm, search_text_norm,
        city, state, price_cents, condo_fee_cents, iptu_cents, area_m2, rooms, bathrooms,
        parking_spaces, images_json, advertisers_json, lat, lon, distance_to_center_km,
        published_at, first_seen_at, last_seen_at, status, consecutive_misses, raw_json
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?,
        ?, ?, ?, 'active', 0, ?
      )
    `);

    const updateListing = this.db.prepare(`
      UPDATE listings SET
        original_url = ?,
        property_type = CASE WHEN ? = 'other' AND property_type != 'other' THEN property_type ELSE ? END,
        fingerprint = ?,
        title = COALESCE(?, title),
        address_raw = ?,
        street = COALESCE(?, street),
        neighborhood = COALESCE(?, neighborhood),
        neighborhood_norm = COALESCE(?, neighborhood_norm),
        search_text_norm = ?,
        price_cents = COALESCE(?, price_cents),
        condo_fee_cents = COALESCE(?, condo_fee_cents),
        iptu_cents = COALESCE(?, iptu_cents),
        area_m2 = COALESCE(?, area_m2),
        rooms = COALESCE(?, rooms),
        bathrooms = COALESCE(?, bathrooms),
        parking_spaces = COALESCE(?, parking_spaces),
        images_json = CASE WHEN ? != '[]' THEN ? ELSE images_json END,
        advertisers_json = CASE WHEN ? != '[]' THEN ? ELSE advertisers_json END,
        lat = COALESCE(?, lat),
        lon = COALESCE(?, lon),
        distance_to_center_km = COALESCE(?, distance_to_center_km),
        published_at = COALESCE(?, published_at),
        last_seen_at = ?,
        status = 'active',
        consecutive_misses = 0,
        raw_json = COALESCE(?, raw_json)
      WHERE id = ?
    `);

    const insertPriceHistory = this.db.prepare(`
      INSERT INTO price_history (listing_id, price_cents, condo_fee_cents, recorded_at)
      VALUES (?, ?, ?, ?)
    `);

    // Resolve cached coords synchronously; queue missing neighborhoods asynchronously
    // so HTTP /api/ingest/listings never hits worker timeouts waiting on Nominatim.
    const prepared = [];
    const missingNeighborhoods = new Map<
      string,
      { neighborhood: string; city: string; state: string }
    >();
    for (const raw of rawItems) {
      const normalized = normalizeListingInput(source, transactionType, raw, known);
      if (!normalized) {
        rejected++;
        continue;
      }

      let lat = normalized.lat;
      let lon = normalized.lon;
      let distanceToCenterKm: number | null = null;
      if (lat !== null && lon !== null) {
        distanceToCenterKm = haversineKm(
          CAMPINAS_CENTER.lat,
          CAMPINAS_CENTER.lon,
          lat,
          lon
        );
      } else {
        const geo = this.geocoder.resolveSync(normalized.neighborhood);
        if (geo) {
          lat = geo.lat;
          lon = geo.lon;
          distanceToCenterKm = geo.distanceToCenterKm;
        } else if (normalized.neighborhood && normalized.neighborhoodNorm) {
          missingNeighborhoods.set(normalized.neighborhoodNorm, {
            neighborhood: normalized.neighborhood,
            city: normalized.city,
            state: normalized.state,
          });
        }
      }
      prepared.push({ normalized, lat, lon, distanceToCenterKm });
    }

    this.db.exec("BEGIN;");
    try {
      for (const { normalized, lat, lon, distanceToCenterKm } of prepared) {
        const imagesJson = JSON.stringify(normalized.images);
        const advertisersJson = JSON.stringify(normalized.advertisers);
        const existing = selectExisting.get(
          source,
          transactionType,
          normalized.canonicalUrl
        );

        canonicalUrls.push(normalized.canonicalUrl);

        if (!existing) {
          const id = buildListingId(source, transactionType, normalized.canonicalUrl);
          insertListing.run(
            id,
            source,
            transactionType,
            normalized.propertyType,
            normalized.canonicalUrl,
            normalized.originalUrl,
            normalized.fingerprint,
            normalized.title,
            normalized.addressRaw,
            normalized.street,
            normalized.neighborhood,
            normalized.neighborhoodNorm,
            normalized.searchTextNorm,
            normalized.city,
            normalized.state,
            normalized.priceCents,
            normalized.condoFeeCents,
            normalized.iptuCents,
            normalized.areaM2,
            normalized.rooms,
            normalized.bathrooms,
            normalized.parkingSpaces,
            imagesJson,
            advertisersJson,
            lat,
            lon,
            distanceToCenterKm,
            normalized.publishedAt,
            now,
            now,
            normalized.rawJson
          );
          if (normalized.priceCents !== null) {
            insertPriceHistory.run(
              id,
              normalized.priceCents,
              normalized.condoFeeCents,
              now
            );
          }
          added++;
        } else {
          const existingId = String(existing.id);
          const prevPrice =
            existing.price_cents === null ? null : Number(existing.price_cents);
          const prevCondo =
            existing.condo_fee_cents === null
              ? null
              : Number(existing.condo_fee_cents);

          updateListing.run(
            normalized.originalUrl,
            normalized.propertyType,
            normalized.propertyType,
            normalized.fingerprint,
            normalized.title,
            normalized.addressRaw,
            normalized.street,
            normalized.neighborhood,
            normalized.neighborhoodNorm,
            normalized.searchTextNorm,
            normalized.priceCents,
            normalized.condoFeeCents,
            normalized.iptuCents,
            normalized.areaM2,
            normalized.rooms,
            normalized.bathrooms,
            normalized.parkingSpaces,
            imagesJson,
            imagesJson,
            advertisersJson,
            advertisersJson,
            lat,
            lon,
            distanceToCenterKm,
            normalized.publishedAt,
            now,
            normalized.rawJson,
            existingId
          );

          if (
            normalized.priceCents !== null &&
            (prevPrice !== normalized.priceCents ||
              (normalized.condoFeeCents !== null &&
                prevCondo !== normalized.condoFeeCents))
          ) {
            insertPriceHistory.run(
              existingId,
              normalized.priceCents,
              normalized.condoFeeCents,
              now
            );
          }
          updated++;
        }
      }

      if (runId) {
        this.db
          .prepare(
            `UPDATE scrape_runs SET
              items_received = items_received + ?,
              items_added = items_added + ?,
              items_updated = items_updated + ?
             WHERE id = ?`
          )
          .run(prepared.length, added, updated, runId);
      }

      this.db.exec("COMMIT;");
    } catch (err) {
      this.db.exec("ROLLBACK;");
      throw err;
    }

    if (missingNeighborhoods.size > 0) {
      this.scheduleAsyncGeocode(Array.from(missingNeighborhoods.values()));
    }

    return {
      received: rawItems.length,
      accepted: prepared.length,
      rejected,
      added,
      updated,
      canonicalUrls,
    };
  }

  private scheduleAsyncGeocode(
    targets: Array<{ neighborhood: string; city: string; state: string }>
  ): void {
    const limited = targets.slice(0, 10);
    setImmediate(async () => {
      const updateCoords = this.db.prepare(
        `UPDATE listings SET lat = ?, lon = ?, distance_to_center_km = ?
         WHERE neighborhood_norm = ? AND (lat IS NULL OR lon IS NULL)`
      );
      for (const target of limited) {
        try {
          const geo = await this.geocoder.resolve(
            target.neighborhood,
            target.city,
            target.state
          );
          if (!geo) continue;
          updateCoords.run(
            geo.lat,
            geo.lon,
            geo.distanceToCenterKm,
            normalizeText(target.neighborhood)
          );
        } catch (err) {
          console.warn(
            `[querocasa] async geocode failed for "${target.neighborhood}":`,
            err instanceof Error ? err.message : String(err)
          );
        }
      }
    });
  }

  finishRun(
    runId: string,
    params: {
      status: "success" | "partial" | "failed" | "blocked";
      pagesScraped?: number;
      seenUrls?: string[];
      errorMessage?: string | null;
      isFullScan?: boolean;
    }
  ): { removed: number; missesIncremented: number } {
    const run = this.db
      .prepare("SELECT source, transaction_type FROM scrape_runs WHERE id = ?")
      .get(runId);
    if (!run) {
      throw new Error(`Run not found: ${runId}`);
    }

    const source = String(run.source);
    const transactionType = String(run.transaction_type);
    const now = new Date().toISOString();
    const seenSet = new Set(params.seenUrls ?? []);

    let removed = 0;
    let missesIncremented = 0;

    // Issue #41 fix: only increment misses when the scrape run completed cleanly
    // across the full listing set (isFullScan === true) with a healthy number of seen URLs.
    if (
      params.status === "success" &&
      params.isFullScan === true &&
      seenSet.size >= MIN_SEEN_FOR_REMOVAL
    ) {
      const activeRows = this.db
        .prepare(
          `SELECT id, canonical_url, consecutive_misses
           FROM listings
           WHERE source = ? AND transaction_type = ? AND status = 'active'`
        )
        .all(source, transactionType);

      const updateMiss = this.db.prepare(
        `UPDATE listings SET consecutive_misses = ?, status = ? WHERE id = ?`
      );

      this.db.exec("BEGIN;");
      try {
        for (const row of activeRows) {
          const url = String(row.canonical_url);
          if (seenSet.has(url)) continue;
          const nextMisses = Number(row.consecutive_misses) + 1;
          const nextStatus =
            nextMisses >= MAX_CONSECUTIVE_MISSES ? "removed" : "active";
          updateMiss.run(nextMisses, nextStatus, String(row.id));
          missesIncremented++;
          if (nextStatus === "removed") removed++;
        }
        this.db.exec("COMMIT;");
      } catch (err) {
        this.db.exec("ROLLBACK;");
        throw err;
      }
    }

    this.db
      .prepare(
        `UPDATE scrape_runs SET
          finished_at = ?,
          status = ?,
          pages_scraped = ?,
          items_removed = ?,
          error_message = ?
         WHERE id = ?`
      )
      .run(
        now,
        params.status,
        params.pagesScraped ?? 0,
        removed,
        params.errorMessage ?? null,
        runId
      );

    return { removed, missesIncremented };
  }

  queryListings(filters: ListingQueryFilters = {}): ListingsResponse {
    const page = Math.max(1, filters.page ?? 1);
    const limit = Math.min(100, Math.max(1, filters.limit ?? 24));
    const offset = (page - 1) * limit;

    const whereClauses: string[] = [];
    const params: Array<string | number | null> = [];

    if (!filters.includeRemoved) {
      whereClauses.push("l.status = 'active'");
    }
    if (filters.transactionType) {
      whereClauses.push("l.transaction_type = ?");
      params.push(filters.transactionType);
    }
    if (filters.propertyType) {
      whereClauses.push("l.property_type = ?");
      params.push(filters.propertyType);
    }
    if (filters.source) {
      whereClauses.push("l.source = ?");
      params.push(filters.source);
    }
    if (filters.minPrice !== undefined && filters.minPrice > 0) {
      whereClauses.push("l.price_cents >= ?");
      params.push(Math.round(filters.minPrice * 100));
    }
    if (filters.maxPrice !== undefined && filters.maxPrice > 0) {
      whereClauses.push("l.price_cents <= ?");
      params.push(Math.round(filters.maxPrice * 100));
    }
    if (filters.minArea !== undefined && filters.minArea > 0) {
      whereClauses.push("l.area_m2 >= ?");
      params.push(filters.minArea);
    }
    if (filters.rooms !== undefined && filters.rooms > 0) {
      whereClauses.push("l.rooms >= ?");
      params.push(filters.rooms);
    }
    if (filters.bathrooms !== undefined && filters.bathrooms > 0) {
      whereClauses.push("l.bathrooms >= ?");
      params.push(filters.bathrooms);
    }
    if (filters.parking !== undefined && filters.parking > 0) {
      whereClauses.push("l.parking_spaces >= ?");
      params.push(filters.parking);
    }
    if (filters.maxDistanceKm !== undefined && filters.maxDistanceKm > 0) {
      whereClauses.push("l.distance_to_center_km IS NOT NULL AND l.distance_to_center_km <= ?");
      params.push(filters.maxDistanceKm);
    }
    if (filters.q && filters.q.trim()) {
      // Issue #52 fix: accent-insensitive search across neighborhood, street, address and title
      const normQ = normalizeText(filters.q);
      if (normQ) {
        whereClauses.push("(l.search_text_norm LIKE ? OR l.neighborhood_norm LIKE ?)");
        params.push(`%${normQ}%`, `%${normQ}%`);
      }
    }

    const whereSql = whereClauses.length ? `WHERE ${whereClauses.join(" AND ")}` : "";

    let orderSql = "COALESCE(l.published_at, l.first_seen_at) DESC, l.last_seen_at DESC";
    switch (filters.sort) {
      case "price_asc":
        orderSql = "CASE WHEN l.price_cents IS NULL THEN 1 ELSE 0 END, l.price_cents ASC";
        break;
      case "price_desc":
        orderSql = "CASE WHEN l.price_cents IS NULL THEN 1 ELSE 0 END, l.price_cents DESC";
        break;
      case "price_m2_asc":
        orderSql =
          "CASE WHEN l.price_cents IS NULL OR l.area_m2 IS NULL OR l.area_m2 <= 0 THEN 1 ELSE 0 END, (l.price_cents / l.area_m2) ASC";
        break;
      case "distance_asc":
        orderSql =
          "CASE WHEN l.distance_to_center_km IS NULL THEN 1 ELSE 0 END, l.distance_to_center_km ASC";
        break;
      case "recent":
      default:
        break;
    }

    const totalRow = this.db
      .prepare(`SELECT COUNT(*) AS total FROM listings l ${whereSql}`)
      .get(...params);
    const total = Number(totalRow?.total ?? 0);

    const rows = this.db
      .prepare(
        `SELECT l.*,
          (
            SELECT ph.price_cents FROM price_history ph
            WHERE ph.listing_id = l.id AND ph.price_cents != l.price_cents
            ORDER BY ph.recorded_at DESC
            LIMIT 1
          ) AS previous_price_cents
         FROM listings l
         ${whereSql}
         ORDER BY ${orderSql}
         LIMIT ? OFFSET ?`
      )
      .all(...params, limit, offset);

    const items: ListingRecord[] = rows.map((row) => ({
      id: String(row.id),
      source: String(row.source) as ListingSource,
      transactionType: String(row.transaction_type) as TransactionType,
      propertyType: String(row.property_type || "house") as PropertyType,
      canonicalUrl: String(row.canonical_url),
      originalUrl: String(row.original_url),
      fingerprint: String(row.fingerprint),
      title: row.title ? String(row.title) : null,
      addressRaw: String(row.address_raw),
      street: row.street ? String(row.street) : null,
      neighborhood: row.neighborhood ? String(row.neighborhood) : null,
      city: String(row.city),
      state: String(row.state),
      priceCents: row.price_cents === null ? null : Number(row.price_cents),
      condoFeeCents:
        row.condo_fee_cents === null ? null : Number(row.condo_fee_cents),
      iptuCents: row.iptu_cents === null ? null : Number(row.iptu_cents),
      areaM2: row.area_m2 === null ? null : Number(row.area_m2),
      rooms: row.rooms === null ? null : Number(row.rooms),
      bathrooms: row.bathrooms === null ? null : Number(row.bathrooms),
      parkingSpaces:
        row.parking_spaces === null ? null : Number(row.parking_spaces),
      images: safeParseStringArray(row.images_json),
      lat: row.lat === null ? null : Number(row.lat),
      lon: row.lon === null ? null : Number(row.lon),
      distanceToCenterKm:
        row.distance_to_center_km === null
          ? null
          : Number(row.distance_to_center_km),
      publishedAt: row.published_at ? String(row.published_at) : null,
      firstSeenAt: String(row.first_seen_at),
      lastSeenAt: String(row.last_seen_at),
      status: String(row.status) as "active" | "removed",
      previousPriceCents:
        row.previous_price_cents === null
          ? null
          : Number(row.previous_price_cents),
    }));

    const countsRows = this.db
      .prepare(
        `SELECT transaction_type, COUNT(*) AS cnt FROM listings WHERE status = 'active' GROUP BY transaction_type`
      )
      .all();
    const counts = { sale: 0, rent: 0 };
    for (const r of countsRows) {
      if (r.transaction_type === "sale") counts.sale = Number(r.cnt);
      if (r.transaction_type === "rent") counts.rent = Number(r.cnt);
    }

    const sourceRows = this.db
      .prepare(
        `SELECT source, COUNT(*) AS cnt FROM listings WHERE status = 'active' ${
          filters.transactionType ? "AND transaction_type = ?" : ""
        } GROUP BY source`
      )
      .all(...(filters.transactionType ? [filters.transactionType] : []));
    const sources: Record<string, number> = {};
    for (const r of sourceRows) {
      sources[String(r.source)] = Number(r.cnt);
    }

    const lastRow = this.db
      .prepare(`SELECT MAX(last_seen_at) AS last_updated FROM listings`)
      .get();

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      counts,
      sources,
      lastUpdatedAt: lastRow?.last_updated ? String(lastRow.last_updated) : null,
    };
  }

  getStats() {
    const countsRows = this.db
      .prepare(
        `SELECT transaction_type, status, COUNT(*) AS cnt
         FROM listings
         GROUP BY transaction_type, status`
      )
      .all();
    const active = { sale: 0, rent: 0 };
    const removed = { sale: 0, rent: 0 };
    for (const r of countsRows) {
      const tt = r.transaction_type === "rent" ? "rent" : "sale";
      if (r.status === "active") active[tt] = Number(r.cnt);
      else removed[tt] = Number(r.cnt);
    }
    const lastRun = this.db
      .prepare(
        `SELECT * FROM scrape_runs ORDER BY started_at DESC LIMIT 10`
      )
      .all();
    const geoCountRow = this.db
      .prepare(`SELECT COUNT(*) AS cnt FROM geocode_cache`)
      .get();
    return {
      active,
      removed,
      cachedNeighborhoods: Number(geoCountRow?.cnt ?? 0),
      recentRuns: lastRun,
    };
  }
}

function safeParseStringArray(value: unknown): string[] {
  if (typeof value !== "string") return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === "string")
      : [];
  } catch {
    return [];
  }
}
