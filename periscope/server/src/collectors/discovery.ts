// Company auto-discovery. Given a domain or URL, guesses the company name,
// likely RSS feeds, sitemap, and ATS board by politely probing well-known
// paths. Works without a live network (returns sensible guesses) so the
// "Add company" flow is usable in seeded mode too.

import * as cheerio from "cheerio";
import { politeFetch } from "./polite.js";
import type { DiscoveryResult } from "@periscope/shared";

function normalizeDomain(input: string): { domain: string; website: string } {
  let url = input.trim();
  if (!/^https?:\/\//i.test(url)) url = "https://" + url;
  const u = new URL(url);
  return { domain: u.hostname.replace(/^www\./, ""), website: u.origin };
}

export async function discoverCompany(input: string): Promise<DiscoveryResult> {
  const { domain, website } = normalizeDomain(input);
  const notes: string[] = [];
  const guessedRss: string[] = [];
  let guessedSitemap: string | null = null;
  let name: string | null = null;
  const guessedAts: string[] = [];

  // Try the homepage for the title + feed/sitemap hints.
  const home = await politeFetch(website);
  if (home.ok && home.body) {
    const $ = cheerio.load(home.body);
    name =
      $('meta[property="og:site_name"]').attr("content")?.trim() ||
      $("title").first().text().trim().split(/[|\-–—]/)[0].trim() ||
      null;
    $('link[type="application/rss+xml"], link[type="application/atom+xml"]').each((_, el) => {
      const href = $(el).attr("href");
      if (href) guessedRss.push(href.startsWith("http") ? href : new URL(href, website).toString());
    });
    notes.push("read homepage");
  } else {
    notes.push(home.blockedReason ? `homepage ${home.blockedReason}` : "homepage unavailable; using conventions");
  }

  // Convention-based guesses (always returned, even offline).
  if (!guessedRss.length) {
    guessedRss.push(`${website}/feed`, `${website}/blog/rss.xml`);
    notes.push("guessed conventional feeds");
  }
  guessedSitemap = `${website}/sitemap.xml`;

  // Greenhouse is the most common public ATS for SMBs.
  const slug = domain.split(".")[0];
  guessedAts.push(`https://boards.greenhouse.io/${slug}`, `${website}/careers`);
  notes.push("guessed ATS boards (verify before saving)");

  if (!name) name = slug.charAt(0).toUpperCase() + slug.slice(1);

  return { domain, name, website, guessedRss, guessedSitemap, guessedAts, notes };
}
