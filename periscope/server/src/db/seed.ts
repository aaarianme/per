import crypto from "node:crypto";
import { db, initSchema, setMeta } from "./index.js";
import { companies, signals, jobs, snapshots, assessments, actions } from "./repo.js";
import { SELF, COMPETITORS, type SeedCompany } from "./seed-data.js";
import type { EvidenceRef } from "@periscope/shared";

function isoDaysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}

function hash(text: string): string {
  return crypto.createHash("sha256").update(text).digest("hex").slice(0, 16);
}

export function seedDatabase(opts: { reset?: boolean } = {}) {
  initSchema();

  const existing = companies.all();
  if (existing.length > 0 && !opts.reset) {
    return { skipped: true, companies: existing.length };
  }

  if (opts.reset) {
    db.exec(
      "DELETE FROM actions; DELETE FROM assessments; DELETE FROM jobs; DELETE FROM snapshots; DELETE FROM signals; DELETE FROM companies; DELETE FROM intel_cache;",
    );
  }

  const all: SeedCompany[] = [SELF, ...COMPETITORS];

  for (const sc of all) {
    const company = companies.create({
      name: sc.name,
      kind: sc.kind,
      website: sc.website,
      domain: sc.domain,
      hq: sc.hq,
      niche: sc.niche,
      description: sc.description,
      rssFeeds: sc.rssFeeds,
      atsBoards: sc.atsBoards,
      subreddits: sc.subreddits,
      sitemap: sc.sitemap,
      logoColor: sc.logoColor,
    });

    for (const s of sc.seedSignals) {
      signals.add({
        companyId: company.id,
        source: s.source,
        title: s.title,
        summary: s.summary,
        url: s.url,
        severity: s.severity,
        observedAt: isoDaysAgo(s.daysAgo),
        meta: { seeded: true },
      });
    }

    for (const jb of sc.seedJobs) {
      jobs.add({
        companyId: company.id,
        title: jb.title,
        location: jb.location,
        department: jb.department,
        url: jb.url,
        postedAt: isoDaysAgo(jb.daysAgo),
        firstSeenAt: isoDaysAgo(jb.daysAgo),
      });
    }

    for (const sn of sc.seedSnapshots) {
      snapshots.add({
        companyId: company.id,
        url: sn.url,
        title: sn.title,
        contentHash: hash(sn.older),
        text: sn.older,
        capturedAt: isoDaysAgo(sn.olderDaysAgo),
      });
      snapshots.add({
        companyId: company.id,
        url: sn.url,
        title: sn.title,
        contentHash: hash(sn.newer),
        text: sn.newer,
        capturedAt: isoDaysAgo(sn.newerDaysAgo),
      });
    }

    // Build evidence refs from the company's signals.
    const companySignals = signals.list({ companyId: company.id });
    const evidence: EvidenceRef[] = companySignals.slice(0, 4).map((s) => ({
      label: s.title,
      url: s.url,
      source: s.source,
      observedAt: s.observedAt,
    }));

    assessments.add({
      companyId: company.id,
      headline: sc.seedAssessment.headline,
      threatLevel: sc.seedAssessment.threatLevel,
      confidence: sc.seedAssessment.confidence,
      summary: sc.seedAssessment.summary,
      movements: sc.seedAssessment.movements,
      implications: sc.seedAssessment.implications,
      recommendedActions: sc.seedAssessment.recommendedActions,
      evidence,
      generatedBy: "seed",
      generatedAt: isoDaysAgo(0),
    });

    // Seed action items from "now"/"soon" recommendations of competitors.
    if (sc.kind === "competitor") {
      for (const rec of sc.seedAssessment.recommendedActions) {
        if (!actions.existsByTitle(rec.title)) {
          actions.create({
            companyId: company.id,
            title: rec.title,
            detail: rec.rationale,
            priority: rec.priority,
            origin: "intel",
            status: "open",
          });
        }
      }
    }
  }

  setMeta("lastSeedAt", new Date().toISOString());
  setMeta("lastRunAt", new Date().toISOString());

  return { skipped: false, companies: all.length };
}

// Allow running directly: `npm run seed`
if (import.meta.url === `file://${process.argv[1]}`) {
  const reset = process.argv.includes("--reset");
  const result = seedDatabase({ reset });
  // eslint-disable-next-line no-console
  console.log("[seed]", result);
}
