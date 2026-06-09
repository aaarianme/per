// Intelligence pipeline. For each competitor it gathers recent evidence,
// asks Claude for an assessment (when LIVE + key present), validates with zod,
// and falls back to a deterministic seed analyzer otherwise. Also builds the
// portfolio-wide Daily Brief.

import { companies, signals, assessments, actions } from "../db/repo.js";
import { assessWithClaude, briefWithClaude, claudeAvailable } from "./claude.js";
import { config } from "../config.js";
import type {
  Assessment,
  DailyBrief,
  DailyBriefSection,
  EvidenceRef,
  ThreatLevel,
  Company,
} from "@periscope/shared";

const THREAT_RANK: Record<ThreatLevel, number> = { calm: 0, watch: 1, elevated: 2, critical: 3 };

function severityToThreat(company: Company): ThreatLevel {
  // Deterministic fallback scoring from this company's recent signals.
  const recent = signals.list({ companyId: company.id, limit: 50 });
  let score = 0;
  for (const s of recent) {
    score +=
      s.severity === "high" ? 3 : s.severity === "medium" ? 2 : s.severity === "low" ? 1 : 0.25;
  }
  if (score >= 7) return "elevated";
  if (score >= 9) return "critical";
  if (score >= 3) return "watch";
  return "calm";
}

function evidenceFor(company: Company): EvidenceRef[] {
  return signals.list({ companyId: company.id, limit: 6 }).map((s) => ({
    label: s.title,
    url: s.url,
    source: s.source,
    observedAt: s.observedAt,
  }));
}

/** Build a deterministic seed assessment from the latest stored assessment or
 *  derived signal data — guarantees the demo works with no API key. */
function seedAssessment(company: Company): Assessment {
  const prior = assessments.latestForCompany(company.id);
  if (prior) return { ...prior, generatedBy: "seed" };
  const threat = severityToThreat(company);
  const evidence = evidenceFor(company);
  return {
    id: 0,
    companyId: company.id,
    headline: `${company.name}: ${threat} — derived from ${evidence.length} recent signal(s)`,
    threatLevel: threat,
    confidence: 0.6,
    summary: `Seed analysis of ${company.name} based on observed public signals in its niche (${company.niche ?? "n/a"}).`,
    movements: evidence.slice(0, 4).map((e) => e.label),
    implications: ["Monitor for further movement", "Evidence is from public sources only"],
    recommendedActions: [
      { title: `Review ${company.name} signals weekly`, rationale: "Maintain situational awareness.", priority: "watch" },
    ],
    evidence,
    generatedBy: "seed",
    generatedAt: new Date().toISOString(),
  };
}

/** Generate (or regenerate) assessments for all competitors. Persists results. */
export async function runAssessments(): Promise<{ generatedBy: "claude" | "seed"; count: number }> {
  const competitors = companies.all().filter((c) => c.kind === "competitor");
  let usedClaude = false;
  for (const company of competitors) {
    const evidence = signals.list({ companyId: company.id, limit: 10 }).map((s) => ({
      source: s.source,
      title: s.title,
      summary: s.summary,
      observedAt: s.observedAt,
    }));
    let assessment: Assessment;
    const claude = await assessWithClaude({ company: company.name, niche: company.niche, evidence });
    if (claude) {
      usedClaude = true;
      assessment = assessments.add({
        companyId: company.id,
        headline: claude.headline,
        threatLevel: claude.threatLevel,
        confidence: claude.confidence,
        summary: claude.summary,
        movements: claude.movements,
        implications: claude.implications,
        recommendedActions: claude.recommendedActions,
        evidence: evidenceFor(company),
        generatedBy: "claude",
        generatedAt: new Date().toISOString(),
      });
    } else {
      // Seed path: keep the existing seeded assessment (already in DB).
      assessment = seedAssessment(company);
    }
    // Promote "now" actions into the Actions board.
    for (const rec of assessment.recommendedActions) {
      if (rec.priority === "now" && !actions.existsByTitle(rec.title)) {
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
  return { generatedBy: usedClaude ? "claude" : "seed", count: competitors.length };
}

export function buildDailyBrief(): DailyBrief {
  const competitors = companies.all().filter((c) => c.kind === "competitor");
  const sections: DailyBriefSection[] = competitors.map((company) => {
    const a = assessments.latestForCompany(company.id) ?? seedAssessment(company);
    const bullets = [...a.movements.slice(0, 2), ...a.implications.slice(0, 1)];
    return {
      companyId: company.id,
      companyName: company.name,
      threatLevel: a.threatLevel,
      headline: a.headline,
      bullets,
      evidence: a.evidence,
    };
  });

  const portfolioThreat = sections.reduce<ThreatLevel>(
    (max, s) => (THREAT_RANK[s.threatLevel] > THREAT_RANK[max] ? s.threatLevel : max),
    "calm",
  );

  const topActions = competitors
    .flatMap((c) => assessments.latestForCompany(c.id)?.recommendedActions ?? [])
    .sort(
      (a, b) =>
        ({ now: 0, soon: 1, watch: 2 })[a.priority] - ({ now: 0, soon: 1, watch: 2 })[b.priority],
    )
    .slice(0, 4);

  const highest = sections.find((s) => s.threatLevel === portfolioThreat);
  const topLine = highest
    ? `${highest.companyName} is the period's leading development: ${highest.headline}.`
    : "No material competitive movement detected this period.";

  const generatedBy: "claude" | "seed" = claudeAvailable() ? "claude" : "seed";

  return {
    date: new Date().toISOString().slice(0, 10),
    mode: config.liveCapable ? "LIVE" : "SEEDED",
    topLine,
    portfolioThreat,
    sections,
    topActions,
    generatedBy,
    generatedAt: new Date().toISOString(),
  };
}
