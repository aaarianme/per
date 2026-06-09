import { config } from "../config.js";
import { companies } from "../db/repo.js";
import { setMeta, getMeta } from "../db/index.js";
import { collectWebsite, type CollectorOutcome } from "./website.js";
import { collectSitemap } from "./sitemap.js";
import { collectAts } from "./ats.js";
import { collectRss } from "./rss.js";
import { collectReddit } from "./reddit.js";
import { collectReviews } from "./reviews.js";
import type { CollectorStatus, SignalSource } from "@periscope/shared";

export const COLLECTOR_DEFS: { source: SignalSource; label: string }[] = [
  { source: "website", label: "Website snapshot & diff" },
  { source: "sitemap", label: "Sitemap watch" },
  { source: "ats", label: "ATS job postings" },
  { source: "rss", label: "RSS & Google News" },
  { source: "reddit", label: "Reddit mentions" },
  { source: "review", label: "Reviews (official API only)" },
];

let running = false;

/**
 * Run all collectors across all companies. In SEEDED mode this is effectively a
 * no-op that just records a run timestamp — the seeded signals stand in for
 * live data so the demo works without any network access.
 */
export async function runCollectors(opts: { force?: boolean } = {}): Promise<{
  ran: boolean;
  mode: string;
  outcomes: CollectorOutcome[];
}> {
  if (running) return { ran: false, mode: config.requestedMode, outcomes: [] };
  running = true;
  const outcomes: CollectorOutcome[] = [];
  try {
    const live = config.liveCapable || opts.force;
    if (!live) {
      // SEEDED mode: no outbound calls. Record run and return seed status.
      setMeta("lastRunAt", new Date().toISOString());
      for (const def of COLLECTOR_DEFS) {
        setMeta(`collector:${def.source}:lastRun`, new Date().toISOString());
      }
      return {
        ran: true,
        mode: "SEEDED",
        outcomes: COLLECTOR_DEFS.map((d) => ({
          source: d.source,
          company: "all",
          collected: 0,
          note: "seeded mode — using cached intelligence",
        })),
      };
    }

    for (const company of companies.all()) {
      outcomes.push(await collectWebsite(company));
      outcomes.push(await collectSitemap(company));
      outcomes.push(await collectAts(company));
      outcomes.push(await collectRss(company));
      outcomes.push(await collectReddit(company));
      outcomes.push(await collectReviews(company));
    }
    for (const def of COLLECTOR_DEFS) {
      setMeta(`collector:${def.source}:lastRun`, new Date().toISOString());
    }
    setMeta("lastRunAt", new Date().toISOString());
    return { ran: true, mode: "LIVE", outcomes };
  } finally {
    running = false;
  }
}

export function collectorStatuses(): CollectorStatus[] {
  const live = config.liveCapable;
  return COLLECTOR_DEFS.map((d) => ({
    source: d.source,
    label: d.label,
    enabled: d.source === "review" ? false : true,
    lastRunAt: getMeta(`collector:${d.source}:lastRun`),
    note:
      d.source === "review"
        ? "no official API configured"
        : live
          ? "live collection enabled"
          : "seeded (no outbound calls)",
  }));
}
