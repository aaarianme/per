import { useState } from "react";
import { Link } from "react-router-dom";
import { useTimeline } from "../lib/queries";
import { Panel, Spinner } from "../components/ui";
import type { TimelineEntry } from "@periscope/shared";

const SOURCE_COLOR: Record<string, string> = {
  website: "#5BA3C9",
  sitemap: "#7FB069",
  ats: "#C9A96E",
  rss: "#9B7FB0",
  news: "#C98B5B",
  reddit: "#C0653B",
  review: "#6C6F79",
  intel: "#D8BC85",
};

const FILTERS = ["all", "signal", "assessment"] as const;

export function TimelinePage() {
  const { data: entries, isLoading } = useTimeline();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");

  if (isLoading || !entries) return <Spinner label="Loading timeline" />;

  const shown = entries.filter((e) => filter === "all" || e.kind === filter);

  // group by day
  const byDay = new Map<string, TimelineEntry[]>();
  for (const e of shown) {
    const day = new Date(e.at).toLocaleDateString("en-CA", { month: "short", day: "numeric", year: "numeric" });
    if (!byDay.has(day)) byDay.set(day, []);
    byDay.get(day)!.push(e);
  }

  return (
    <div className="space-y-5" data-testid="page-timeline">
      <div className="flex items-end justify-between">
        <div>
          <div className="eyebrow text-[10px] text-gold-dim">Chronology</div>
          <h1 className="font-display text-2xl font-700 text-steel-100">Timeline</h1>
        </div>
        <div className="flex gap-1">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-sm border px-2.5 py-1 font-display text-xs uppercase tracking-wider ${
                filter === f
                  ? "border-gold-faint bg-ink-750 text-gold"
                  : "border-ink-600 text-steel-400 hover:text-steel-200"
              }`}
              data-testid={`filter-${f}`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <Panel testid="panel-timeline">
        <div className="space-y-6">
          {[...byDay.entries()].map(([day, items]) => (
            <div key={day}>
              <div className="eyebrow mb-2 text-[10px] text-steel-500">{day}</div>
              <ol className="relative space-y-3 border-l border-ink-600 pl-5">
                {items.map((e) => (
                  <li key={e.id} className="relative" data-testid={`timeline-${e.id}`}>
                    <span
                      className="absolute -left-[23px] top-1.5 h-2.5 w-2.5 rounded-full ring-2 ring-ink-800"
                      style={{ background: SOURCE_COLOR[String(e.source)] ?? "#C9A96E" }}
                    />
                    <div className="flex items-center gap-2">
                      <span className="classification text-[9px] text-gold-dim">
                        {String(e.source).toUpperCase()}
                      </span>
                      <Link
                        to={e.companyId ? `/companies/${e.companyId}` : "/warroom"}
                        className="text-[11px] text-steel-400 hover:text-gold"
                      >
                        {e.companyName}
                      </Link>
                      <span className="tnum ml-auto text-[10px] text-steel-500">
                        {new Date(e.at).toLocaleTimeString("en-CA", { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                    <div className="text-sm text-steel-100">{e.title}</div>
                    {e.summary && <div className="text-xs text-steel-400">{e.summary}</div>}
                    {e.url && (
                      <a href={e.url} target="_blank" rel="noopener noreferrer" className="link-evidence text-xs">
                        evidence ↗
                      </a>
                    )}
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}
