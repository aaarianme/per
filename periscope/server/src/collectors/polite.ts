// Polite collection toolkit: robots.txt honoring, per-host rate limiting,
// and an on-disk cache. Every outbound collector request must go through
// `politeFetch` so the politeness guarantees in the spec hold centrally.

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { config, isHostBlocked } from "../config.js";

const lastHit = new Map<string, number>();
const robotsCache = new Map<string, { rules: string[]; fetchedAt: number }>();

const USER_AGENT = "PeriscopeBot/1.0 (+local competitive-intelligence; respectful)";

function cacheKey(url: string): string {
  return crypto.createHash("sha256").update(url).digest("hex");
}

function cachePath(url: string): string {
  return path.join(config.cacheDir, cacheKey(url) + ".json");
}

function readCache(url: string): { body: string; status: number } | null {
  try {
    const p = cachePath(url);
    if (!fs.existsSync(p)) return null;
    const raw = JSON.parse(fs.readFileSync(p, "utf8"));
    const ageMin = (Date.now() - raw.at) / 60000;
    if (ageMin > config.collect.cacheTtlMin) return null;
    return { body: raw.body, status: raw.status };
  } catch {
    return null;
  }
}

function writeCache(url: string, status: number, body: string) {
  try {
    fs.writeFileSync(cachePath(url), JSON.stringify({ at: Date.now(), status, body }));
  } catch {
    /* cache is best-effort */
  }
}

async function delay(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function enforceRateLimit(host: string) {
  const last = lastHit.get(host) ?? 0;
  const wait = config.collect.rateLimitMs - (Date.now() - last);
  if (wait > 0) await delay(wait);
  lastHit.set(host, Date.now());
}

async function getRobots(origin: string): Promise<string[]> {
  const cached = robotsCache.get(origin);
  if (cached && Date.now() - cached.fetchedAt < 3600_000) return cached.rules;
  try {
    const res = await fetch(origin + "/robots.txt", {
      headers: { "User-Agent": USER_AGENT },
      signal: AbortSignal.timeout(8000),
    });
    const text = res.ok ? await res.text() : "";
    // Minimal parse: collect Disallow paths that apply to * or our agent.
    const rules: string[] = [];
    let applies = false;
    for (const line of text.split("\n")) {
      const l = line.trim().toLowerCase();
      if (l.startsWith("user-agent:")) {
        const ua = l.split(":")[1].trim();
        applies = ua === "*" || ua.includes("periscope");
      } else if (applies && l.startsWith("disallow:")) {
        const p = line.split(":")[1]?.trim();
        if (p) rules.push(p);
      }
    }
    robotsCache.set(origin, { rules, fetchedAt: Date.now() });
    return rules;
  } catch {
    robotsCache.set(origin, { rules: [], fetchedAt: Date.now() });
    return [];
  }
}

function robotsAllows(url: string, rules: string[]): boolean {
  try {
    const pathOnly = new URL(url).pathname;
    return !rules.some((r) => r !== "/" && pathOnly.startsWith(r) || r === "/");
  } catch {
    return true;
  }
}

export interface PoliteResult {
  ok: boolean;
  status: number;
  body: string;
  fromCache: boolean;
  blockedReason?: string;
}

/**
 * Fetch a URL politely. Returns { ok:false, blockedReason } when the host is
 * on the hard blocklist, robots disallows it, or the request fails. Collectors
 * treat a non-ok result as "no live data" and fall back to seeded content.
 */
export async function politeFetch(url: string): Promise<PoliteResult> {
  if (isHostBlocked(url)) {
    return { ok: false, status: 0, body: "", fromCache: false, blockedReason: "blocked-host" };
  }

  const cached = readCache(url);
  if (cached) {
    return { ok: cached.status >= 200 && cached.status < 400, status: cached.status, body: cached.body, fromCache: true };
  }

  let origin: string;
  let host: string;
  try {
    const u = new URL(url);
    origin = u.origin;
    host = u.hostname;
  } catch {
    return { ok: false, status: 0, body: "", fromCache: false, blockedReason: "bad-url" };
  }

  if (config.collect.respectRobots) {
    const rules = await getRobots(origin);
    if (!robotsAllows(url, rules)) {
      return { ok: false, status: 0, body: "", fromCache: false, blockedReason: "robots-disallow" };
    }
  }

  await enforceRateLimit(host);

  try {
    const res = await fetch(url, {
      headers: { "User-Agent": USER_AGENT, Accept: "text/html,application/xml,application/json,*/*" },
      signal: AbortSignal.timeout(15000),
      redirect: "follow",
    });
    const body = await res.text();
    writeCache(url, res.status, body);
    return { ok: res.ok, status: res.status, body, fromCache: false };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      body: "",
      fromCache: false,
      blockedReason: err instanceof Error ? err.message : "fetch-error",
    };
  }
}

export { USER_AGENT };
