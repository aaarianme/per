// RSS + Google News RSS collector. Pulls each company's configured feeds and a
// Google News RSS query for the company name, emitting new items as signals.

import Parser from "rss-parser";
import { politeFetch } from "./polite.js";
import { signals } from "../db/repo.js";
import { getMeta, setMeta } from "../db/index.js";
import type { Company, SignalSource } from "@periscope/shared";
import type { CollectorOutcome } from "./website.js";

const parser = new Parser({ timeout: 12000 });

function googleNewsRss(query: string): string {
  return `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-CA&gl=CA&ceid=CA:en`;
}

async function ingestFeed(
  company: Company,
  url: string,
  source: SignalSource,
): Promise<number> {
  const res = await politeFetch(url);
  if (!res.ok || !res.body) return 0;
  let feed;
  try {
    feed = await parser.parseString(res.body);
  } catch {
    return 0;
  }
  const seenKey = `rss:${company.id}:${source}`;
  const seen = new Set<string>(JSON.parse(getMeta(seenKey) || "[]"));
  let collected = 0;
  const newlySeen: string[] = [];
  for (const item of (feed.items ?? []).slice(0, 20)) {
    const id = item.guid || item.link || item.title || "";
    if (!id || seen.has(id)) continue;
    newlySeen.push(id);
    signals.add({
      companyId: company.id,
      source,
      title: (item.title || "Untitled").slice(0, 200),
      summary: (item.contentSnippet || item.content || "").slice(0, 400) || null,
      url: item.link || null,
      severity: source === "news" ? "low" : "info",
      observedAt: item.isoDate || new Date().toISOString(),
      meta: { feed: url },
    });
    collected++;
  }
  setMeta(seenKey, JSON.stringify([...seen, ...newlySeen].slice(-400)));
  return collected;
}

export async function collectRss(company: Company): Promise<CollectorOutcome> {
  let collected = 0;
  for (const feed of company.rssFeeds) {
    collected += await ingestFeed(company, feed, "rss");
  }
  // Google News RSS for the company name (public, polite, cached).
  if (company.name) {
    collected += await ingestFeed(company, googleNewsRss(`"${company.name}" Alberta`), "news");
  }
  return {
    source: "rss",
    company: company.name,
    collected,
    note: collected ? `${collected} new item(s)` : "no new items; using seed",
  };
}
