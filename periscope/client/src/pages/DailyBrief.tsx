import { Link } from "react-router-dom";
import { useBrief, useStatus } from "../lib/queries";
import { ThreatBadge, EvidenceLink, Spinner, Panel, THREAT_META } from "../components/ui";
import type { AssessmentAction } from "@periscope/shared";

const PRIORITY_META: Record<AssessmentAction["priority"], { label: string; color: string }> = {
  now: { label: "ACT NOW", color: "#C0392B" },
  soon: { label: "SOON", color: "#D19900" },
  watch: { label: "WATCH", color: "#9598A1" },
};

export function DailyBriefPage() {
  const { data: brief, isLoading } = useBrief();
  const { data: status } = useStatus();

  if (isLoading || !brief) return <Spinner label="Compiling daily brief" />;

  const today = new Date(brief.generatedAt).toLocaleDateString("en-CA", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="space-y-5" data-testid="page-daily-brief">
      {/* PDB masthead */}
      <div className="rounded-md border border-gold-faint bg-ink-800 shadow-panel">
        <div className="flex items-center justify-between border-b border-ink-600 px-5 py-3">
          <div>
            <div className="eyebrow text-[10px] text-gold-dim">Periscope</div>
            <h1 className="font-display text-2xl font-700 tracking-wide text-steel-100">
              The Principal&apos;s Daily Brief
            </h1>
          </div>
          <div className="text-right">
            <div className="classification text-[10px] text-gold">
              {brief.generatedBy === "claude" ? "ANALYSIS · CLAUDE" : "ANALYSIS · SEEDED"}
            </div>
            <div className="tnum text-xs text-steel-400">{today}</div>
          </div>
        </div>

        <div className="grid gap-5 p-5 md:grid-cols-[1fr_auto]">
          <div>
            <div className="eyebrow mb-1 text-[10px] text-gold-dim">Top Line</div>
            <p className="text-[15px] leading-relaxed text-steel-100" data-testid="text-topline">
              {brief.topLine}
            </p>
          </div>
          <div className="flex flex-col items-start gap-2 border-t border-ink-600 pt-4 md:border-l md:border-t-0 md:pl-5 md:pt-0">
            <div className="eyebrow text-[10px] text-steel-500">Portfolio threat</div>
            <ThreatBadge level={brief.portfolioThreat} testid="badge-portfolio-threat" />
            <div className="mt-1 text-xs text-steel-500">
              {status?.counts.companies ?? 0} entities monitored
            </div>
          </div>
        </div>
      </div>

      {/* Per-competitor sections */}
      <div className="grid gap-4 lg:grid-cols-2">
        {brief.sections.map((s) => (
          <Panel
            key={s.companyId}
            testid={`panel-brief-${s.companyId}`}
            className="transition hover:border-gold-faint"
          >
            <div className="mb-2 flex items-start justify-between gap-3">
              <Link
                to={`/companies/${s.companyId}`}
                className="font-display text-base font-600 text-steel-100 hover:text-gold"
                data-testid={`link-company-${s.companyId}`}
              >
                {s.companyName}
              </Link>
              <ThreatBadge level={s.threatLevel} />
            </div>
            <p className="mb-3 text-sm leading-snug text-steel-300">{s.headline}</p>
            <ul className="mb-3 space-y-1.5">
              {s.bullets.map((b, i) => (
                <li key={i} className="flex gap-2 text-xs text-steel-300">
                  <span className="mt-1.5 inline-block h-1 w-1 shrink-0 rounded-full bg-gold-dim" />
                  {b}
                </li>
              ))}
            </ul>
            {s.evidence.length > 0 && (
              <div className="border-t border-ink-600 pt-2">
                <div className="eyebrow mb-1 text-[9px] text-steel-500">Evidence</div>
                <div className="flex flex-wrap gap-x-3 gap-y-1">
                  {s.evidence.slice(0, 3).map((ev, i) => (
                    <EvidenceLink key={i} ev={ev} />
                  ))}
                </div>
              </div>
            )}
          </Panel>
        ))}
      </div>

      {/* Recommended actions */}
      {brief.topActions.length > 0 && (
        <Panel eyebrow="Decision support" title="Recommended Actions" testid="panel-top-actions">
          <div className="space-y-2.5">
            {brief.topActions.map((a, i) => {
              const pm = PRIORITY_META[a.priority];
              return (
                <div
                  key={i}
                  className="flex items-start gap-3 rounded-sm border border-ink-600 bg-ink-750 px-3 py-2.5"
                  data-testid={`row-action-${i}`}
                >
                  <span
                    className="classification mt-0.5 shrink-0 rounded-sm px-1.5 py-0.5 text-[9px] font-semibold"
                    style={{ color: pm.color, border: `1px solid ${pm.color}66` }}
                  >
                    {pm.label}
                  </span>
                  <div>
                    <div className="text-sm text-steel-100">{a.title}</div>
                    <div className="text-xs text-steel-400">{a.rationale}</div>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-3 text-right">
            <Link
              to="/actions"
              className="link-evidence text-xs"
              data-testid="link-goto-actions"
            >
              Open Actions board ↗
            </Link>
          </div>
        </Panel>
      )}
    </div>
  );
}
