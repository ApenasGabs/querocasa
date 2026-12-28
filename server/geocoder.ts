import type { DatabaseSync } from "node:sqlite";
import {
  haversineKm,
  isValidCampinasCoord,
  normalizeText,
  CAMPINAS_CENTER,
} from "./normalizer.ts";
import type { GeoLocationEntry } from "./types.ts";

export class Geocoder {
  private readonly db: DatabaseSync;
  private readonly allowRemoteLookup: boolean;
  private lastRemoteCallAt = 0;
  private readonly knownNeighborhoods = new Map<string, string>();
  private readonly cache = new Map<string, GeoLocationEntry>();

  constructor(db: DatabaseSync, options: { allowRemoteLookup?: boolean } = {}) {
    this.db = db;
    this.allowRemoteLookup = options.allowRemoteLookup ?? true;
    this.warmCache();
  }

  private warmCache(): void {
    const rows = this.db
      .prepare(
        "SELECT query_key, neighborhood, lat, lon, distance_to_center_km FROM geocode_cache"
      )
      .all();
    for (const row of rows) {
      const key = String(row.query_key);
      const neighborhood = String(row.neighborhood);
      this.knownNeighborhoods.set(key, neighborhood);
      this.cache.set(key, {
        lat: Number(row.lat),
        lon: Number(row.lon),
        distanceToCenterKm: Number(row.distance_to_center_km),
      });
    }
  }

  getKnownNeighborhoodNorms(): Map<string, string> {
    return this.knownNeighborhoods;
  }

  getAllLocations(): Record<string, GeoLocationEntry> {
    const result: Record<string, GeoLocationEntry> = {};
    const rows = this.db
      .prepare(
        "SELECT neighborhood, lat, lon, distance_to_center_km FROM geocode_cache ORDER BY neighborhood ASC"
      )
      .all();
    for (const row of rows) {
      result[String(row.neighborhood)] = {
        lat: Number(row.lat),
        lon: Number(row.lon),
        distanceToCenterKm: Number(row.distance_to_center_km),
      };
    }
    return result;
  }

  resolveSync(neighborhood: string | null): GeoLocationEntry | null {
    if (!neighborhood) return null;
    const key = normalizeText(neighborhood);
    if (!key) return null;
    const exact = this.cache.get(key);
    if (exact) return exact;

    // Fallback fuzzy substring match on known neighborhoods (both sides >= 5 chars)
    if (key.length >= 5) {
      for (const [knownKey, entry] of this.cache.entries()) {
        if (knownKey.length >= 5 && (key.includes(knownKey) || knownKey.includes(key))) {
          return entry;
        }
      }
    }
    return null;
  }

  async resolve(
    neighborhood: string | null,
    city = "Campinas",
    state = "SP"
  ): Promise<GeoLocationEntry | null> {
    const cached = this.resolveSync(neighborhood);
    if (cached) return cached;
    if (!this.allowRemoteLookup || !neighborhood) return null;

    const key = normalizeText(neighborhood);
    if (!key || key.length < 3) return null;

    // Rate limit Nominatim strictly to 1 req/s
    const elapsed = Date.now() - this.lastRemoteCallAt;
    if (elapsed < 1100) {
      await new Promise((r) => setTimeout(r, 1100 - elapsed));
    }
    this.lastRemoteCallAt = Date.now();

    try {
      const url = new URL("https://nominatim.openstreetmap.org/search");
      url.searchParams.set("format", "json");
      url.searchParams.set("limit", "1");
      url.searchParams.set("countrycodes", "br");
      url.searchParams.set("q", `${neighborhood}, ${city}, ${state}, Brasil`);

      const resp = await fetch(url.toString(), {
        headers: {
          "User-Agent": "QueroCasa/1.0 (https://querocasa.apenasgabs.dev/)",
        },
        signal: AbortSignal.timeout(5000),
      });
      if (!resp.ok) return null;

      const data = (await resp.json()) as Array<{ lat?: string; lon?: string }>;
      if (!Array.isArray(data) || data.length === 0) return null;
      const lat = Number.parseFloat(data[0].lat ?? "");
      const lon = Number.parseFloat(data[0].lon ?? "");
      if (!isValidCampinasCoord(lat, lon)) return null;

      const distanceToCenterKm = haversineKm(
        CAMPINAS_CENTER.lat,
        CAMPINAS_CENTER.lon,
        lat,
        lon
      );
      const entry: GeoLocationEntry = { lat, lon, distanceToCenterKm };
      this.db
        .prepare(
          `INSERT OR REPLACE INTO geocode_cache (
            query_key, neighborhood, city, lat, lon, distance_to_center_km, source, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, 'nominatim', ?)`
        )
        .run(
          key,
          neighborhood.trim(),
          city,
          lat,
          lon,
          distanceToCenterKm,
          new Date().toISOString()
        );
      this.knownNeighborhoods.set(key, neighborhood.trim());
      this.cache.set(key, entry);
      return entry;
    } catch {
      return null;
    }
  }
}
