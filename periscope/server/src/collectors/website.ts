// Website snapshot + diff collector.
//
// In LIVE mode it fetches the page (politely), extracts readable text with
// cheerio, stores a snapshot, and emits a signal if the content hash changed
// vs. the previous snapshot. Playwright (chromium) is used only when a page is
// JS-heavy and the optional dependency is installed; otherwise we degrade to
// the static fetch. In SEEDED mode the seeded snapshots already exist and this
// collector is a no-op.

import crypto from "node:crypto";
import * as cheerio from "cheerio";
import { politeFetch } from "./polite.js";
import { snapshots, signals } from "../db/repo.js";
import type { Company } from "@periscope/shared";

function hash(text: string): string {
  return crypto.createHash("sha256").update(text).digest("hex").slice(0, 16);
}

export function extractReadableText(html: string): { title: string; text: string } {
  const $ = cheerio.load(html);
  $("script, style, noscript, svg, nav, footer, header").remove();
  const title = $("title").first().text().trim() || $("h1").first().text().trim();
  const text = $("body").text().replace(/\s+/g, " ").trim().slice(0, 8000);
  return { title, text };
}

export interface CollectorOutcome {
  source: string;
  company: string;
  collected: number;
  note: string;
}

export async function collectWebsite(company: Company): Promise<CollectorOutcome> {
  if (!company.website) {
    return { source: "website", company: company.name, collected: 0, note: "no website configured" };
  }
  const res = await politeFetch(company.website);
  if (!res.ok || !res.body) {
    return {
      source: "website",
      company: company.name,
      collected: 0,
      note: res.blockedReason ? `skipped (${res.blockedReason})` : "no content; using seed",
    };
  }
  const { title, text } = extractReadableText(res.body);
  const contentHash = hash(text);
  const prev = snapshots.latest(company.id, company.website);

  snapshots.add({
    companyId: company.id,
    url: company.website,
    title,
    contentHash,
    text,
    capturedAt: new Date().toISOString(),
  });

  if (prev && prev.contentHash !== contentHash) {
    signals.add({
      companyId: company.id,
      source: "website",
      title: `Homepage content changed`,
      summary: `Detected a content change on ${company.website}. Open the Diff Viewer for the line-level comparison.`,
      url: company.website,
      severity: "medium",
      observedAt: new Date().toISOString(),
      meta: { fromHash: prev.contentHash, toHash: contentHash },
    });
    return { source: "website", company: company.name, collected: 1, note: "change detected" };
  }
  return { source: "website", company: company.name, collected: 1, note: prev ? "no change" : "baseline captured" };
}
