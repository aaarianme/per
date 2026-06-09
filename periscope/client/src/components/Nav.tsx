import { NavLink } from "react-router-dom";
import { useStatus } from "../lib/queries";

const ITEMS: { to: string; label: string; abbr: string }[] = [
  { to: "/", label: "Daily Brief", abbr: "PDB" },
  { to: "/radar", label: "Radar", abbr: "RAD" },
  { to: "/companies", label: "Companies", abbr: "CO" },
  { to: "/warroom", label: "War Room", abbr: "WAR" },
  { to: "/actions", label: "Actions", abbr: "ACT" },
  { to: "/timeline", label: "Timeline", abbr: "TL" },
  { to: "/diff", label: "Diff Viewer", abbr: "DIFF" },
];

export function Nav() {
  const { data: status } = useStatus();
  return (
    <nav
      className="flex shrink-0 flex-col gap-1 border-r border-ink-600 bg-ink-850 p-2 md:w-52"
      data-testid="app-nav"
    >
      {ITEMS.map((it) => (
        <NavLink
          key={it.to}
          to={it.to}
          end={it.to === "/"}
          className={({ isActive }) =>
            `group flex items-center gap-3 rounded-sm px-3 py-2 text-sm transition ${
              isActive
                ? "bg-ink-700 text-gold shadow-[inset_2px_0_0_0_#C9A96E]"
                : "text-steel-300 hover:bg-ink-750 hover:text-steel-100"
            }`
          }
          data-testid={`link-nav-${it.abbr.toLowerCase()}`}
        >
          <span className="classification w-9 text-[10px] text-gold-dim group-[.active]:text-gold">
            {it.abbr}
          </span>
          <span className="font-display tracking-wide">{it.label}</span>
        </NavLink>
      ))}

      <div className="mt-auto hidden md:block">
        <div className="rounded-sm border border-ink-600 bg-ink-800 p-3">
          <div className="eyebrow text-[9px] text-gold-dim">Inventory</div>
          <dl className="mt-2 space-y-1 text-xs text-steel-300">
            <div className="flex justify-between">
              <dt>Companies</dt>
              <dd className="tnum text-steel-100">{status?.counts.companies ?? "—"}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Signals</dt>
              <dd className="tnum text-steel-100">{status?.counts.signals ?? "—"}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Open actions</dt>
              <dd className="tnum text-gold">{status?.counts.openActions ?? "—"}</dd>
            </div>
          </dl>
        </div>
      </div>
    </nav>
  );
}
