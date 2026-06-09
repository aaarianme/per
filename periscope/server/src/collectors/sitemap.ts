// Sitemap collector — fetches sitemap.xml, finds newly-added URLs vs. the last
// run, and emits low-severity signals for new pages (a strong proxy for new
// services/locations). Degrades to no-op in SEEDED mode.

import * as cheerio from "cheerio";
import { politeFetch } from "./polite.js";
import { signals } from "../db/repo.js";
import { getMeta, setMeta } from "../db/index.js";
import type { Company } from "@periscope/shared";
import type { CollectorOutcome } from "./website.js";

export async function collectSitemap(company: Company): Promise<CollectorOutcome> {
  if (!company.sitemap) {
    return { source: "sitemap", company: company.name, collected: 0, note: "no sitemap configured" };
  }
  const res = await politeFetch(company.sitemap);
  if (!res.ok || !res.body) {
    return {
      source: "sitemap",
      company: company.name,
      collected: 0,
      note: res.blockedReason ? `skipped (${res.blockedReason})` : "no content; using seed",
    };
  }
  const $ = cheerio.load(res.body, { xmlMode: true });
  const urls: string[] = [];
  $("url > loc, sitemap > loc").each((_, el) => {
    const u = $(el).text().trim();
    if (u) urls.push(u);
  });

  const metaKey = `sitemap:${company.id}`;
  const prev = new Set<string>(JSON.parse(getMeta(metaKey) || "[]"));
  const fresh = urls.filter((u) => !prev.has(u));
  setMeta(metaKey, JSON.stringify(urls.slice(0, 2000)));

  let collected = 0;
  for (const u of fresh.slice(0, 10)) {
    signals.add({
      companyId: company.id,
      source: "sitemap",
      title: `New page in sitemap`,
      summary: u,
      url: u,
      severity: "low",
      observedAt: new Date().toISOString(),
      meta: { discovered: true },
    });
    collected++;
  }
  return {
    source: "sitemap",
    company: company.name,
    collected,
    note: prev.size === 0 ? `baseline (${urls.length} urls)` : `${collected} new page(s)`,
  };
}
