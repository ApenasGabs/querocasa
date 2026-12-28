import { serve } from "@hono/node-server";
import { join } from "node:path";
import { createApp } from "./app.ts";
import { openDatabase } from "./db.ts";
import { ListingRepository } from "./repository.ts";

const port = Number(process.env.PORT || 3013);
const dataDir = process.env.DATA_DIR || join(process.cwd(), "data");
const dbPath = process.env.DB_PATH || join(dataDir, "querocasa.db");

const db = openDatabase(dbPath);
const repository = new ListingRepository(db, {
  allowRemoteGeocode: process.env.ALLOW_REMOTE_GEOCODE === "true",
});

const app = createApp(repository, {
  ingestApiKey: process.env.INGEST_API_KEY,
  staticDir: join(process.cwd(), "dist"),
});

serve(
  {
    fetch: app.fetch,
    port,
    hostname: "0.0.0.0",
  },
  (info) => {
    console.info(
      `[querocasa] Server listening on http://${info.address}:${info.port} (db: ${dbPath})`
    );
  }
);
