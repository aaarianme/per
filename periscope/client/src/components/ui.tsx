import type { ReactNode } from "react";
import type { ThreatLevel, SignalSeverity, EvidenceRef } from "@periscope/shared";

const THREAT_META: Record<ThreatLevel, { label: string; color: string; bg: string }> = {
  calm: { label: "CALM", color: "#6DAA45", bg: "rgba(109,170,69,0.12)" },
  watch: { label: "WATCH", color: "#D19900", bg: "rgba(209,153,0,0.12)" },
  elevated: { label: "ELEVATED", color: "#C97A35", bg: "rgba(201,122,53,0.14)" },
  critical: { label: "CRITICAL", color: "#C0392B", bg: "rgba(192,57,43,0.16)" },
};

const SEV_META: Record<SignalSeverity, { color: string; label: string }> = {
  info: { color: "#6C6F79", label: "INFO" },
  low: { color: "#9598A1", label: "LOW" },
  medium: { color: "#D19900", label: "MED" },
  high: { color: "#C0392B", label: "HIGH" },
};

export function ThreatBadge({ level, testid }: { level: ThreatLevel; testid?: string }) {
  const m = THREAT_META[level];
  return (
    <span
      className="classification inline-flex items-center gap-1.5 rounded-sm px-2 py-0.5 text-[10px] font-semibold"
      style={{ color: m.color, background: m.bg, border: `1px solid ${m.color}55` }}
      data-testid={testid}
    >
      <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ background: m.color }} />
      {m.label}
    </span>
  );
}

export function SeverityDot({ sev }: { sev: SignalSeverity }) {
  const m = SEV_META[sev];
  return (
    <span
      className="classification inline-flex items-center gap-1.5 text-[10px]"
      style={{ color: m.color }}
      title={m.label}
    >
      <span className="inline-block h-2 w-2 rounded-full" style={{ background: m.color }} />
      {m.label}
    </span>
  );
}

export function Panel({
  children,
  className = "",
  title,
  eyebrow,
  right,
  testid,
}: {
  children: ReactNode;
  className?: string;
  title?: string;
  eyebrow?: string;
  right?: ReactNode;
  testid?: string;
}) {
  return (
    <section
      className={`rounded-md border border-ink-600 bg-ink-800 shadow-panel ${className}`}
      data-testid={testid}
    >
      {(title || eyebrow || right) && (
        <header className="flex items-center justify-between border-b border-ink-600 px-4 py-3">
          <div>
            {eyebrow && <div className="eyebrow text-[10px] text-gold-dim">{eyebrow}</div>}
            {title && <h2 className="font-display text-lg font-600 text-steel-100">{title}</h2>}
          </div>
          {right}
        </header>
      )}
      <div className="p-4">{children}</div>
    </section>
  );
}

export function EvidenceLink({ ev }: { ev: EvidenceRef }) {
  const date = ev.observedAt ? new Date(ev.observedAt).toLocaleDateString("en-CA") : "";
  if (!ev.url) {
    return (
      <span className="text-xs text-steel-400" data-testid="text-evidence">
        {ev.label} {date && <span className="tnum text-steel-500">· {date}</span>}
      </span>
    );
  }
  return (
    <a
      href={ev.url}
      target="_blank"
      rel="noopener noreferrer"
      className="link-evidence text-xs"
      data-testid="link-evidence"
    >
      {ev.label} {date && <span className="tnum opacity-70">· {date}</span>} ↗
    </a>
  );
}

export function Spinner({ label = "Loading" }: { label?: string }) {
  return (
    <div className="flex items-center gap-2 py-8 text-sm text-steel-400" data-testid="status-loading">
      <span className="h-3 w-3 animate-spin rounded-full border-2 border-gold/40 border-t-gold" />
      {label}…
    </div>
  );
}

export function Empty({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="rounded-md border border-dashed border-ink-600 px-4 py-10 text-center">
      <div className="font-display text-base text-steel-300">{title}</div>
      {hint && <div className="mt-1 text-xs text-steel-500">{hint}</div>}
    </div>
  );
}

export function SkeletonRows({ n = 4 }: { n?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: n }).map((_, i) => (
        <div key={i} className="h-10 animate-pulse rounded bg-ink-700" />
      ))}
    </div>
  );
}

export { THREAT_META, SEV_META };
