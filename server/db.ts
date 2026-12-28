import { mkdirSync, readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import {
  buildSearchTextNorm,
  inferPropertyType,
  isValidCampinasCoord,
  normalizeText,
} from "./normalizer.ts";

const DEFAULT_SEED_PATH = join(
  process.cwd(),
  "server",
  "seed",
  "campinas-neighborhoods.json"
);

export function openDatabase(dbPath: string): DatabaseSync {
  if (dbPath !== ":memory:") {
    mkdirSync(dirname(dbPath), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec("PRAGMA busy_timeout = 5000;");

  db.exec(`
    CREATE TABLE IF NOT EXISTS listings (
      id TEXT PRIMARY KEY,
      source TEXT NOT NULL,
      transaction_type TEXT NOT NULL,
      property_type TEXT NOT NULL DEFAULT 'house',
      canonical_url TEXT NOT NULL,
      original_url TEXT NOT NULL,
      fingerprint TEXT NOT NULL,
      title TEXT,
      address_raw TEXT NOT NULL,
      street TEXT,
      neighborhood TEXT,
      neighborhood_norm TEXT,
      search_text_norm TEXT NOT NULL DEFAULT '',
      city TEXT NOT NULL DEFAULT 'Campinas',
      state TEXT NOT NULL DEFAULT 'SP',
      price_cents INTEGER,
      condo_fee_cents INTEGER,
      iptu_cents INTEGER,
      area_m2 REAL,
      rooms INTEGER,
      bathrooms INTEGER,
      parking_spaces INTEGER,
      images_json TEXT NOT NULL DEFAULT '[]',
      advertisers_json TEXT NOT NULL DEFAULT '[]',
      lat REAL,
      lon REAL,
      distance_to_center_km REAL,
      published_at TEXT,
      first_seen_at TEXT NOT NULL,
      last_seen_at TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      consecutive_misses INTEGER NOT NULL DEFAULT 0,
      raw_json TEXT,
      UNIQUE(source, transaction_type, canonical_url)
    );

    CREATE INDEX IF NOT EXISTS idx_listings_query
      ON listings (transaction_type, status, published_at, first_seen_at);
    CREATE INDEX IF NOT EXISTS idx_listings_price
      ON listings (transaction_type, status, price_cents);
    CREATE INDEX IF NOT EXISTS idx_listings_neighborhood
      ON listings (neighborhood_norm);
    CREATE INDEX IF NOT EXISTS idx_listings_source
      ON listings (source, transaction_type, status);

    CREATE TABLE IF NOT EXISTS price_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      listing_id TEXT NOT NULL,
      price_cents INTEGER,
      condo_fee_cents INTEGER,
      recorded_at TEXT NOT NULL,
      FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_price_history_listing
      ON price_history (listing_id, recorded_at DESC);

    CREATE TABLE IF NOT EXISTS geocode_cache (
      query_key TEXT PRIMARY KEY,
      neighborhood TEXT NOT NULL,
      city TEXT NOT NULL DEFAULT 'Campinas',
      lat REAL NOT NULL,
      lon REAL NOT NULL,
      distance_to_center_km REAL NOT NULL,
      source TEXT NOT NULL DEFAULT 'seed',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS scrape_runs (
      id TEXT PRIMARY KEY,
      source TEXT NOT NULL,
      transaction_type TEXT NOT NULL,
      started_at TEXT NOT NULL,
      finished_at TEXT,
      status TEXT NOT NULL DEFAULT 'running',
      pages_scraped INTEGER NOT NULL DEFAULT 0,
      items_received INTEGER NOT NULL DEFAULT 0,
      items_added INTEGER NOT NULL DEFAULT 0,
      items_updated INTEGER NOT NULL DEFAULT 0,
      items_removed INTEGER NOT NULL DEFAULT 0,
      error_message TEXT
    );
  `);

  migrateSearchTextNorm(db);
  migratePropertyType(db);
  seedNeighborhoods(db);
  return db;
}

function migratePropertyType(db: DatabaseSync): void {
  const cols = db.prepare("PRAGMA table_info(listings)").all();
  const hasCol = cols.some((c) => c.name === "property_type");
  if (!hasCol) {
    db.exec(
      "ALTER TABLE listings ADD COLUMN property_type TEXT NOT NULL DEFAULT 'house';"
    );
  }
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_listings_property_type
      ON listings (transaction_type, status, property_type);
  `);
  const rows = db
    .prepare(
      "SELECT id, property_type, title, canonical_url, address_raw FROM listings"
    )
    .all();
  const update = db.prepare(
    "UPDATE listings SET property_type = ? WHERE id = ?"
  );
  db.exec("BEGIN;");
  try {
    for (const row of rows) {
      const current = String(row.property_type || "house");
      if (current !== "house") continue;
      const inferred = inferPropertyType({
        title: row.title ? String(row.title) : null,
        canonicalUrl: row.canonical_url ? String(row.canonical_url) : null,
        addressRaw: row.address_raw ? String(row.address_raw) : null,
      });
      if (inferred === "apartment" || inferred === "kitnet") {
        update.run(inferred, String(row.id));
      }
    }
    db.exec("COMMIT;");
  } catch (err) {
    db.exec("ROLLBACK;");
    throw err;
  }
}

function migrateSearchTextNorm(db: DatabaseSync): void {
  const cols = db.prepare("PRAGMA table_info(listings)").all();
  const hasCol = cols.some((c) => c.name === "search_text_norm");
  if (!hasCol) {
    db.exec(
      "ALTER TABLE listings ADD COLUMN search_text_norm TEXT NOT NULL DEFAULT '';"
    );
  }
  const missing = db
    .prepare(
      "SELECT id, neighborhood, street, address_raw, title FROM listings WHERE search_text_norm = ''"
    )
    .all();
  if (missing.length === 0) return;

  const update = db.prepare(
    "UPDATE listings SET search_text_norm = ? WHERE id = ?"
  );
  db.exec("BEGIN;");
  try {
    for (const row of missing) {
      const norm = buildSearchTextNorm({
        neighborhood: row.neighborhood ? String(row.neighborhood) : null,
        street: row.street ? String(row.street) : null,
        addressRaw: row.address_raw ? String(row.address_raw) : null,
        title: row.title ? String(row.title) : null,
      });
      update.run(norm, String(row.id));
    }
    db.exec("COMMIT;");
  } catch (err) {
    db.exec("ROLLBACK;");
    throw err;
  }
}

export function seedNeighborhoods(
  db: DatabaseSync,
  seedPath: string = DEFAULT_SEED_PATH
): number {
  if (!existsSync(seedPath)) return 0;
  const content = readFileSync(seedPath, "utf-8");
  const parsed = JSON.parse(content) as Record<
    string,
    { lat: number; lon: number; distanceToCenterKm: number }
  >;
  const now = new Date().toISOString();
  const stmt = db.prepare(`
    INSERT OR IGNORE INTO geocode_cache (
      query_key, neighborhood, city, lat, lon, distance_to_center_km, source, updated_at
    ) VALUES (?, ?, 'Campinas', ?, ?, ?, 'seed', ?)
  `);

  let inserted = 0;
  db.exec("BEGIN;");
  try {
    for (const [name, coords] of Object.entries(parsed)) {
      if (!isValidCampinasCoord(coords.lat, coords.lon)) continue;
      const key = normalizeText(name);
      if (!key) continue;
      const res = stmt.run(
        key,
        name.trim(),
        coords.lat,
        coords.lon,
        coords.distanceToCenterKm,
        now
      );
      if (Number(res.changes) > 0) inserted++;
    }
    db.exec("COMMIT;");
  } catch (err) {
    db.exec("ROLLBACK;");
    throw err;
  }
  return inserted;
}
