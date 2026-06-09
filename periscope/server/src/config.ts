import { fileURLToPath } from "node:url";
import path from "node:path";
import fs from "node:fs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Lightweight .env loader (avoids a dependency). Reads server/.env then root .env.
function loadEnv() {
  const candidates = [
    path.resolve(__dirname, "../../.env"), // server/.env
    path.resolve(__dirname, "../../../.env"), // monorepo root .env
  ];
  for (const file of candidates) {
    if (!fs.existsSync(file)) continue;
    const raw = fs.readFileSync(file, "utf8");
    for (const line of raw.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (process.env[key] === undefined) process.env[key] = val;
    }
  }
}

loadEnv();

// ANTHROPIC_API_KEY is read from the server environment ONLY.
const apiKey = process.env.ANTHROPIC_API_KEY?.trim() || "";

// PERISCOPE_MODE: "seed" forces seeded; "live" attempts live (needs key).
const requestedMode = (process.env.PERISCOPE_MODE || "seed").toLowerCase();

export const config = {
  rootDir: path.resolve(__dirname, "../../.."),
  serverDir: path.resolve(__dirname, ".."),
  dbPath: path.resolve(__dirname, "../../../data/periscope.db"),
  cacheDir: path.resolve(__dirname, "../../../data/.cache"),
  port: Number(process.env.PORT || 8000),
  anthropicApiKey: apiKey,
  anthropicModel: process.env.ANTHROPIC_MODEL || "claude-3-5-sonnet-latest",
  requestedMode,
  // We only ever attempt live work when explicitly asked AND a key exists.
  liveCapable: requestedMode === "live" && apiKey.length > 0,
  collect: {
    rateLimitMs: Number(process.env.COLLECT_RATE_LIMIT_MS || 4000),
    respectRobots:
      (process.env.COLLECT_RESPECT_ROBOTS || "true").toLowerCase() === "true",
    cacheTtlMin: Number(process.env.COLLECT_CACHE_TTL_MIN || 720),
    // Hard blocklist — Periscope never collects these per the spec.
    blockedHosts: [
      "indeed.com",
      "glassdoor.com",
      "google.com/maps",
      "google.com/local",
      "yelp.com",
    ],
  },
  version: "1.0.0",
} as const;

export function isHostBlocked(url: string): boolean {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, "");
    return config.collect.blockedHosts.some(
      (b) => host === b || host.endsWith("." + b) || (b.includes("/") && url.includes(b)),
    );
  } catch {
    return false;
  }
}
