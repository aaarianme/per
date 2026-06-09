// Reddit collector — uses Reddit's public JSON search endpoint (no auth) to
// find mentions of a company in its configured subreddits. Polite + cached.

import { politeFetch } from "./polite.js";
import { signals } from "../db/repo.js";
import { getMeta, setMeta } from "../db/index.js";
import type { Company } from "@periscope/shared";
import type { CollectorOutcome } from "./website.js";

interface RedditChild {
  data: {
    id: string;
    title: string;
    selftext?: string;
    permalink: string;
    subreddit: string;
    created_utc: number;
    num_comments: number;
  };
}

export async function collectReddit(company: Company): Promise<CollectorOutcome> {
  if (!company.subreddits.length) {
    return { source: "reddit", company: company.name, collected: 0, note: "no subreddits configured" };
  }
  const seenKey = `reddit:${company.id}`;
  const seen = new Set<string>(JSON.parse(getMeta(seenKey) || "[]"));
  const newlySeen: string[] = [];
  let collected = 0;

  for (const sub of company.subreddits) {
    const q = encodeURIComponent(company.name);
    const url = `https://www.reddit.com/r/${sub}/search.json?q=${q}&restrict_sr=1&sort=new&limit=10`;
    const res = await politeFetch(url);
    if (!res.ok || !res.body) continue;
    try {
      const data = JSON.parse(res.body) as { data: { children: RedditChild[] } };
      for (const c of data.data?.children ?? []) {
        if (seen.has(c.data.id)) continue;
        newlySeen.push(c.data.id);
        signals.add({
          companyId: company.id,
          source: "reddit",
          title: `r/${c.data.subreddit}: ${c.data.title}`.slice(0, 200),
          summary: (c.data.selftext || "").slice(0, 400) || null,
          url: `https://www.reddit.com${c.data.permalink}`,
          severity: "info",
          observedAt: new Date(c.data.created_utc * 1000).toISOString(),
          meta: { comments: c.data.num_comments },
        });
        collected++;
      }
    } catch {
      /* skip malformed */
    }
  }
  setMeta(seenKey, JSON.stringify([...seen, ...newlySeen].slice(-400)));
  return {
    source: "reddit",
    company: company.name,
    collected,
    note: collected ? `${collected} new mention(s)` : "no new mentions; using seed",
  };
}
