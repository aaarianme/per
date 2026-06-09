// ATS jobs collector. Supports the common public Greenhouse JSON board API
// (boards-api.greenhouse.io) and falls back to politely parsing a careers page
// for job links. New postings become signals + job rows. Never touches Indeed.

import * as cheerio from "cheerio";
import { politeFetch } from "./polite.js";
import { jobs, signals } from "../db/repo.js";
import type { Company } from "@periscope/shared";
import type { CollectorOutcome } from "./website.js";

function greenhouseSlug(board: string): string | null {
  const m = board.match(/greenhouse\.io\/(?:embed\/job_board\?for=)?([a-z0-9_-]+)/i);
  return m ? m[1] : null;
}

export async function collectAts(company: Company): Promise<CollectorOutcome> {
  if (!company.atsBoards.length) {
    return { source: "ats", company: company.name, collected: 0, note: "no ATS boards configured" };
  }
  let collected = 0;
  const notes: string[] = [];

  for (const board of company.atsBoards) {
    const slug = greenhouseSlug(board);
    if (slug) {
      const api = `https://boards-api.greenhouse.io/v1/boards/${slug}/jobs?content=false`;
      const res = await politeFetch(api);
      if (res.ok && res.body) {
        try {
          const data = JSON.parse(res.body) as {
            jobs: { id: number; title: string; location?: { name: string }; absolute_url: string; updated_at: string }[];
          };
          for (const jb of data.jobs ?? []) {
            if (jobs.exists(company.id, jb.absolute_url)) continue;
            jobs.add({
              companyId: company.id,
              title: jb.title,
              location: jb.location?.name ?? null,
              department: null,
              url: jb.absolute_url,
              postedAt: jb.updated_at ?? new Date().toISOString(),
              firstSeenAt: new Date().toISOString(),
            });
            signals.add({
              companyId: company.id,
              source: "ats",
              title: `New job: ${jb.title}`,
              summary: jb.location?.name ? `Location: ${jb.location.name}` : null,
              url: jb.absolute_url,
              severity: "low",
              observedAt: new Date().toISOString(),
              meta: { ats: "greenhouse" },
            });
            collected++;
          }
          notes.push(`greenhouse:${slug}`);
          continue;
        } catch {
          /* fall through to HTML parse */
        }
      }
    }
    // Generic careers-page fallback: collect job-like links.
    const res = await politeFetch(board);
    if (res.ok && res.body) {
      const $ = cheerio.load(res.body);
      let found = 0;
      $("a").each((_, el) => {
        const href = $(el).attr("href") || "";
        const text = $(el).text().trim();
        if (/job|career|position|opening/i.test(href) && text.length > 3 && found < 15) {
          const abs = href.startsWith("http") ? href : new URL(href, board).toString();
          if (!jobs.exists(company.id, abs)) {
            jobs.add({
              companyId: company.id,
              title: text.slice(0, 120),
              location: null,
              department: null,
              url: abs,
              postedAt: new Date().toISOString(),
              firstSeenAt: new Date().toISOString(),
            });
            collected++;
            found++;
          }
        }
      });
      notes.push(`html:${found}`);
    } else {
      notes.push(res.blockedReason ? `skipped(${res.blockedReason})` : "no content");
    }
  }
  return { source: "ats", company: company.name, collected, note: notes.join(", ") || "using seed" };
}
