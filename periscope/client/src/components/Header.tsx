import { Logo } from "./Logo";
import { useStatus, useRunCycle } from "../lib/queries";

function relTime(iso: string | null): string {
  if (!iso) return "never";
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

export function Header() {
  const { data: status } = useStatus();
  const run = useRunCycle();
  const mode = status?.mode ?? "SEEDED";
  const isLive = mode === "LIVE";

  return (
    <header
      className="sticky top-0 z-30 border-b border-ink-600 bg-ink-900/90 backdrop-blur"
      data-testid="app-header"
    >
      <div className="flex items-center gap-4 px-4 py-2.5">
        <div className="flex items-center gap-2.5 text-gold">
          <Logo size={26} />
          <div className="leading-none">
            <div className="font-display text-lg font-700 tracking-wide text-steel-100">
              PERISCOPE
            </div>
            <div className="eyebrow text-[9px] text-gold-dim">Competitive Situation Room</div>
          </div>
        </div>

        <div className="ml-2 hidden h-7 w-px bg-ink-600 sm:block" />

        {/* classification banner */}
        <div className="hidden items-center gap-2 sm:flex">
          <span className="classification rounded-sm border border-gold-faint bg-ink-750 px-2 py-1 text-[10px] text-gold">
            FOR PRINCIPAL ONLY · LOCAL
          </span>
        </div>

        <div className="ml-auto flex items-center gap-3">
          {/* LIVE / SEEDED indicator */}
          <div
            className="flex items-center gap-2 rounded-sm border px-2.5 py-1"
            style={{
              borderColor: isLive ? "rgba(109,170,69,0.5)" : "rgba(201,169,110,0.45)",
              background: isLive ? "rgba(109,170,69,0.10)" : "rgba(201,169,110,0.08)",
            }}
            data-testid="status-mode"
          >
            <span
              className={`inline-block h-2 w-2 rounded-full ${isLive ? "live-dot" : ""}`}
              style={{ background: isLive ? "#6DAA45" : "#C9A96E" }}
            />
            <span
              className="classification text-[10px] font-semibold"
              style={{ color: isLive ? "#6DAA45" : "#C9A96E" }}
            >
              {mode}
            </span>
          </div>

          <div className="hidden text-right md:block">
            <div className="eyebrow text-[9px] text-steel-500">Last run</div>
            <div className="tnum text-xs text-steel-200" data-testid="text-lastrun">
              {relTime(status?.lastRunAt ?? null)}
            </div>
          </div>

          <button
            onClick={() => run.mutate()}
            disabled={run.isPending}
            className="rounded-sm border border-gold-faint bg-ink-750 px-3 py-1.5 font-display text-xs font-600 uppercase tracking-wider text-gold transition hover:bg-ink-700 hover:shadow-gold disabled:opacity-50"
            data-testid="button-run-cycle"
          >
            {run.isPending ? "Running…" : "Run Cycle"}
          </button>
        </div>
      </div>
    </header>
  );
}
