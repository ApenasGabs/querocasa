import { timingSafeEqual } from "node:crypto";
import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, join, resolve, sep } from "node:path";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { z } from "zod";
import type { ListingRepository } from "./repository.ts";
import type {
  ListingSource,
  PropertyType,
  SortOption,
  TransactionType,
} from "./types.ts";

const sourceEnum = z.enum(["zap", "olx", "vivareal", "chavesnamao"]);
const txEnum = z.enum(["sale", "rent"]);
const propertyTypeEnum = z.enum(["house", "apartment", "kitnet", "other"]);
const sortEnum = z.enum([
  "recent",
  "price_asc",
  "price_desc",
  "price_m2_asc",
  "distance_asc",
]);

const startRunSchema = z.object({
  source: sourceEnum,
  transactionType: txEnum,
});

const rawListingSchema = z
  .object({
    canonicalUrl: z.string().optional(),
    link: z.string().optional(),
    originalUrl: z.string().optional(),
    propertyType: propertyTypeEnum.nullable().optional(),
    title: z.string().optional(),
    address: z.string().optional(),
    addressRaw: z.string().optional(),
    street: z.string().nullable().optional(),
    neighborhood: z.string().nullable().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    price: z.union([z.string(), z.number()]).nullable().optional(),
    priceCents: z.number().nullable().optional(),
    condoFee: z.union([z.string(), z.number()]).nullable().optional(),
    condoFeeCents: z.number().nullable().optional(),
    iptu: z.union([z.string(), z.number()]).nullable().optional(),
    iptuCents: z.number().nullable().optional(),
    areaM2: z.union([z.string(), z.number()]).nullable().optional(),
    rooms: z.union([z.string(), z.number()]).nullable().optional(),
    bathrooms: z.union([z.string(), z.number()]).nullable().optional(),
    parkingSpaces: z.union([z.string(), z.number()]).nullable().optional(),
    images: z.array(z.string()).optional(),
    advertisers: z
      .array(z.object({ name: z.string().optional(), url: z.string().optional() }))
      .optional(),
    lat: z.number().nullable().optional(),
    lon: z.number().nullable().optional(),
    publishedAt: z.string().nullable().optional(),
    scrapedAt: z.string().nullable().optional(),
    description: z.union([z.array(z.record(z.unknown())), z.string()]).nullable().optional(),
    raw: z.unknown().optional(),
  })
  .passthrough();

const ingestBatchSchema = z.object({
  runId: z.string().optional(),
  source: sourceEnum,
  transactionType: txEnum,
  items: z.array(rawListingSchema).max(500),
});

const finishRunSchema = z.object({
  status: z.enum(["success", "partial", "failed", "blocked"]),
  pagesScraped: z.number().int().min(0).optional(),
  seenUrls: z.array(z.string()).optional(),
  errorMessage: z.string().nullable().optional(),
  isFullScan: z.boolean().optional(),
});

function verifyBearerToken(headerValue: string | undefined, expected: string): boolean {
  if (!expected || !headerValue) return false;
  const match = headerValue.match(/^Bearer\s+(.+)$/i);
  if (!match) return false;
  const provided = Buffer.from(match[1].trim(), "utf-8");
  const target = Buffer.from(expected, "utf-8");
  if (provided.length !== target.length) return false;
  return timingSafeEqual(provided, target);
}

const MIME_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

function parseOptionalNumber(raw: string | undefined): number | undefined {
  if (raw === undefined || raw === "") return undefined;
  const n = Number(raw);
  return Number.isFinite(n) ? n : undefined;
}

export function createApp(
  repository: ListingRepository,
  options: { ingestApiKey?: string; staticDir?: string } = {}
): Hono {
  const app = new Hono();
  const ingestApiKey = options.ingestApiKey ?? process.env.INGEST_API_KEY ?? "";
  const staticDir = resolve(options.staticDir ?? join(process.cwd(), "dist"));

  app.use("/api/*", cors());

  app.get("/api/ping", (c) => c.json({ message: "pong" }));

  app.get("/api/healthz", (c) => {
    const stats = repository.getStats();
    return c.json({
      status: "ok",
      timestamp: new Date().toISOString(),
      counts: stats.active,
      removed: stats.removed,
      cachedNeighborhoods: stats.cachedNeighborhoods,
    });
  });

  app.get("/api/runs", (c) => {
    const stats = repository.getStats();
    return c.json({
      active: stats.active,
      removed: stats.removed,
      runs: stats.recentRuns,
    });
  });

  app.get("/api/geolocations", (c) => {
    return c.json(repository.geocoder.getAllLocations());
  });

  app.get("/api/listings", (c) => {
    const txRaw = c.req.query("transactionType");
    const ptRaw = c.req.query("propertyType");
    const sourceRaw = c.req.query("source");
    const sortRaw = c.req.query("sort");

    const transactionType: TransactionType | undefined =
      txRaw === "sale" || txRaw === "rent" ? txRaw : undefined;
    const propertyType: PropertyType | undefined =
      propertyTypeEnum.safeParse(ptRaw).success
        ? (ptRaw as PropertyType)
        : undefined;
    const source: ListingSource | undefined = sourceEnum.safeParse(sourceRaw).success
      ? (sourceRaw as ListingSource)
      : undefined;
    const sort: SortOption = sortEnum.safeParse(sortRaw).success
      ? (sortRaw as SortOption)
      : "recent";

    const response = repository.queryListings({
      transactionType,
      propertyType,
      source,
      minPrice: parseOptionalNumber(c.req.query("minPrice")),
      maxPrice: parseOptionalNumber(c.req.query("maxPrice")),
      minArea: parseOptionalNumber(c.req.query("minArea")),
      rooms: parseOptionalNumber(c.req.query("rooms")),
      bathrooms: parseOptionalNumber(c.req.query("bathrooms")),
      parking: parseOptionalNumber(c.req.query("parking")),
      q: c.req.query("q"),
      maxDistanceKm: parseOptionalNumber(c.req.query("maxDistanceKm")),
      sort,
      page: parseOptionalNumber(c.req.query("page")),
      limit: parseOptionalNumber(c.req.query("limit")),
    });

    return c.json(response);
  });

  // Protected ingestion endpoints for queroDados worker
  app.use("/api/ingest/*", async (c, next) => {
    if (!ingestApiKey) {
      return c.json(
        { error: "INGEST_API_KEY not configured on server" },
        503
      );
    }
    if (!verifyBearerToken(c.req.header("authorization"), ingestApiKey)) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    await next();
  });

  app.post("/api/ingest/runs", async (c) => {
    const body = await c.req.json().catch(() => null);
    const parsed = startRunSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        { error: "Invalid payload", details: parsed.error.flatten() },
        400
      );
    }
    const runId = repository.startRun(
      parsed.data.source,
      parsed.data.transactionType
    );
    return c.json({ runId }, 201);
  });

  app.post("/api/ingest/listings", async (c) => {
    const body = await c.req.json().catch(() => null);
    const parsed = ingestBatchSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        { error: "Invalid payload", details: parsed.error.flatten() },
        400
      );
    }
    const result = await repository.upsertListingsBatch(
      parsed.data.source,
      parsed.data.transactionType,
      parsed.data.items,
      parsed.data.runId
    );
    return c.json(result);
  });

  app.post("/api/ingest/runs/:runId/finish", async (c) => {
    const runId = c.req.param("runId");
    const body = await c.req.json().catch(() => null);
    const parsed = finishRunSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        { error: "Invalid payload", details: parsed.error.flatten() },
        400
      );
    }
    try {
      const result = repository.finishRun(runId, parsed.data);
      return c.json({ ok: true, ...result });
    } catch (err) {
      return c.json(
        { error: err instanceof Error ? err.message : "Failed to finish run" },
        404
      );
    }
  });

  // Static files + SPA fallback
  app.get("*", (c) => {
    if (c.req.path.startsWith("/api/")) {
      return c.json({ error: "Not found" }, 404);
    }
    if (!existsSync(staticDir)) {
      return c.text("Frontend build not found. Run npm run build.", 404);
    }

    const reqPath = c.req.path === "/" ? "index.html" : c.req.path.replace(/^\/+/, "");
    const candidate = resolve(staticDir, reqPath);
    if (
      (candidate === staticDir || candidate.startsWith(staticDir + sep)) &&
      existsSync(candidate) &&
      statSync(candidate).isFile()
    ) {
      const ext = extname(candidate).toLowerCase();
      const body = readFileSync(candidate);
      return new Response(body, {
        status: 200,
        headers: {
          "Content-Type": MIME_TYPES[ext] ?? "application/octet-stream",
          "Cache-Control":
            ext === ".html" ? "no-cache" : "public, max-age=31536000, immutable",
        },
      });
    }

    const indexPath = join(staticDir, "index.html");
    if (existsSync(indexPath)) {
      const html = readFileSync(indexPath);
      return new Response(html, {
        status: 200,
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-cache",
        },
      });
    }
    return c.text("Not found", 404);
  });

  return app;
}
