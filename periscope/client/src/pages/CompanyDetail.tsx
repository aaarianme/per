import { Link, useParams } from "react-router-dom";
import { useCompany } from "../lib/queries";
import { Panel, Spinner, ThreatBadge, SeverityDot, EvidenceLink } from "../components/ui";

export function CompanyDetailPage() {
  const { id } = useParams();
  const companyId = Number(id);
  const { data, isLoading } = useCompany(companyId);

  if (isLoading || !data) return <Spinner label="Loading dossier" />;
  const { company, signals, jobs, assessment } = data;

  return (
    <div className="space-y-5" data-testid="page-company-detail">
      <Link to="/companies" className="link-evidence text-xs" data-testid="link-back">
        ← Companies
      </Link>

      <div className="flex items-start gap-3">
        <span
          className="mt-1 inline-block h-12 w-1.5 rounded"
          style={{ background: company.logoColor ?? "#C9A96E" }}
        />
        <div className="flex-1">
          <div className="eyebrow text-[10px] text-gold-dim">
            {company.kind === "self" ? "Own organization" : "Competitor dossier"}
          </div>
          <h1 className="font-display text-2xl font-700 text-steel-100">{company.name}</h1>
          <div className="text-sm text-steel-400">
            {company.hq} · {company.niche}
          </div>
        </div>
        {assessment && <ThreatBadge level={assessment.threatLevel} testid="badge-threat" />}
      </div>

      {company.description && (
        <p className="max-w-3xl text-sm leading-relaxed text-steel-300">{company.description}</p>
      )}

      {assessment && (
        <Panel eyebrow={`Assessment · ${assessment.generatedBy}`} title={assessment.headline} testid="panel-assessment">
          <p className="mb-4 text-sm leading-relaxed text-steel-200">{assessment.summary}</p>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <div className="eyebrow mb-1.5 text-[9px] text-steel-500">Movements</div>
              <ul className="space-y-1.5">
                {assessment.movements.map((m, i) => (
                  <li key={i} className="flex gap-2 text-sm text-steel-300">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-gold" />
                    {m}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <div className="eyebrow mb-1.5 text-[9px] text-steel-500">Implications</div>
              <ul className="space-y-1.5">
                {assessment.implications.map((m, i) => (
                  <li key={i} className="flex gap-2 text-sm text-steel-300">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-steel-400" />
                    {m}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="mt-4 flex items-center gap-3 border-t border-ink-600 pt-3">
            <span className="eyebrow text-[9px] text-steel-500">Confidence</span>
            <div className="h-1.5 w-40 overflow-hidden rounded bg-ink-600">
              <div className="h-full bg-gold" style={{ width: `${assessment.confidence * 100}%` }} />
            </div>
            <span className="tnum text-xs text-steel-300">
              {Math.round(assessment.confidence * 100)}%
            </span>
          </div>
        </Panel>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel eyebrow="Public sources" title={`Signals (${signals.length})`} testid="panel-signals">
          <ul className="space-y-3">
            {signals.length === 0 && <li className="text-sm text-steel-500">No signals yet.</li>}
            {signals.map((s) => (
              <li key={s.id} className="border-b border-ink-700 pb-2.5 last:border-0" data-testid={`row-signal-${s.id}`}>
                <div className="mb-0.5 flex items-center gap-2">
                  <span className="classification text-[9px] text-gold-dim">{s.source.toUpperCase()}</span>
                  <SeverityDot sev={s.severity} />
                  <span className="tnum ml-auto text-[10px] text-steel-500">
                    {new Date(s.observedAt).toLocaleDateString("en-CA")}
                  </span>
                </div>
                <div className="text-sm text-steel-100">{s.title}</div>
                {s.summary && <div className="text-xs text-steel-400">{s.summary}</div>}
                {s.url && (
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="link-evidence text-xs">
                    evidence ↗
                  </a>
                )}
              </li>
            ))}
          </ul>
        </Panel>

        <Panel eyebrow="Hiring intel" title={`Open Roles (${jobs.length})`} testid="panel-jobs">
          <ul className="space-y-2.5">
            {jobs.length === 0 && <li className="text-sm text-steel-500">No tracked postings.</li>}
            {jobs.map((j) => (
              <li key={j.id} className="flex items-start justify-between gap-3" data-testid={`row-job-${j.id}`}>
                <div>
                  <a href={j.url} target="_blank" rel="noopener noreferrer" className="text-sm text-steel-100 hover:text-gold">
                    {j.title}
                  </a>
                  <div className="text-xs text-steel-500">
                    {[j.location, j.department].filter(Boolean).join(" · ")}
                  </div>
                </div>
                <span className="tnum shrink-0 text-[10px] text-steel-500">
                  {new Date(j.postedAt).toLocaleDateString("en-CA")}
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      {assessment && assessment.evidence.length > 0 && (
        <Panel eyebrow="Citations" title="Evidence trail" testid="panel-evidence">
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {assessment.evidence.map((ev, i) => (
              <EvidenceLink key={i} ev={ev} />
            ))}
          </div>
        </Panel>
      )}

      <div className="text-right">
        <Link to="/diff" className="link-evidence text-xs" data-testid="link-goto-diff">
          Inspect site changes in Diff Viewer ↗
        </Link>
      </div>
    </div>
  );
}
