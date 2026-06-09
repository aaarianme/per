import { Link } from "react-router-dom";
import { useCompanies, useAssessments } from "../lib/queries";
import { useSignalsByCompany } from "../lib/warroom";
import { Panel, Spinner, ThreatBadge, THREAT_META } from "../components/ui";
import type { ThreatLevel } from "@periscope/shared";

// radius (proximity to "us") = threat; angle spread = deterministic per id.
const THREAT_RADIUS: Record<ThreatLevel, number> = {
  critical: 0.28,
  elevated: 0.46,
  watch: 0.68,
  calm: 0.86,
};

export function RadarPage() {
  const { data: companies } = useCompanies();
  const { data: assessments } = useAssessments();
  const signalCounts = useSignalsByCompany();

  if (!companies || !assessments) return <Spinner label="Calibrating radar" />;

  const competitors = companies.filter((c) => c.kind === "competitor");
  const size = 360;
  const center = size / 2;

  const blips = competitors.map((c, i) => {
    const a = assessments.find((x) => x.companyId === c.id);
    const level = a?.threatLevel ?? "calm";
    const r = THREAT_RADIUS[level] * (center - 24);
    const angle = (i / Math.max(competitors.length, 1)) * Math.PI * 2 - Math.PI / 2 + 0.4;
    return {
      c,
      level,
      x: center + r * Math.cos(angle),
      y: center + r * Math.sin(angle),
      color: THREAT_META[level].color,
      signals: signalCounts[c.id] ?? 0,
    };
  });

  return (
    <div className="space-y-5" data-testid="page-radar">
      <div>
        <div className="eyebrow text-[10px] text-gold-dim">Situational awareness</div>
        <h1 className="font-display text-2xl font-700 text-steel-100">Radar</h1>
        <p className="text-sm text-steel-400">
          Proximity to center encodes threat level. Closer rings demand attention now.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[auto_1fr]">
        <Panel testid="panel-radar">
          <div className="relative mx-auto" style={{ width: size, height: size }}>
            <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
              <defs>
                <radialGradient id="sweepGrad">
                  <stop offset="0%" stopColor="rgba(201,169,110,0.35)" />
                  <stop offset="100%" stopColor="rgba(201,169,110,0)" />
                </radialGradient>
              </defs>
              {/* rings */}
              {[0.28, 0.46, 0.68, 0.86, 1].map((f, i) => (
                <circle
                  key={i}
                  cx={center}
                  cy={center}
                  r={f * (center - 24)}
                  fill="none"
                  stroke="#26262d"
                  strokeWidth={1}
                />
              ))}
              {/* crosshair */}
              <line x1={center} y1={16} x2={center} y2={size - 16} stroke="#1c1c21" />
              <line x1={16} y1={center} x2={size - 16} y2={center} stroke="#1c1c21" />
              {/* sweep */}
              <g className="radar-sweep" style={{ transformBox: "fill-box", transformOrigin: "center" }}>
                <path
                  d={`M ${center} ${center} L ${center} 24 A ${center - 24} ${center - 24} 0 0 1 ${center + (center - 24) * Math.cos(-Math.PI / 2 + 0.7)} ${center + (center - 24) * Math.sin(-Math.PI / 2 + 0.7)} Z`}
                  fill="url(#sweepGrad)"
                />
              </g>
              {/* center = us */}
              <circle cx={center} cy={center} r={4} fill="#C9A96E" />
              {/* blips */}
              {blips.map((b) => (
                <g key={b.c.id}>
                  <circle cx={b.x} cy={b.y} r={7} fill={b.color} opacity={0.85} />
                  <circle cx={b.x} cy={b.y} r={11} fill="none" stroke={b.color} strokeWidth={1} opacity={0.4} />
                </g>
              ))}
            </svg>
            {/* labels */}
            {blips.map((b) => (
              <Link
                key={b.c.id}
                to={`/companies/${b.c.id}`}
                className="absolute -translate-x-1/2 whitespace-nowrap font-display text-[11px] text-steel-200 hover:text-gold"
                style={{ left: b.x, top: b.y + 12 }}
                data-testid={`blip-${b.c.id}`}
              >
                {b.c.name.split(" ")[0]}
              </Link>
            ))}
            <span className="absolute font-display text-[10px] text-gold" style={{ left: center + 6, top: center - 18 }}>
              US
            </span>
          </div>
        </Panel>

        <Panel eyebrow="Contacts" title="Tracked Contacts" testid="panel-contacts">
          <ul className="space-y-3">
            {blips
              .slice()
              .sort((a, b) => THREAT_RADIUS[a.level] - THREAT_RADIUS[b.level])
              .map((b) => (
                <li key={b.c.id} className="flex items-center gap-3" data-testid={`contact-${b.c.id}`}>
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: b.color }} />
                  <Link
                    to={`/companies/${b.c.id}`}
                    className="font-display text-sm text-steel-100 hover:text-gold"
                  >
                    {b.c.name}
                  </Link>
                  <ThreatBadge level={b.level} />
                  <span className="tnum ml-auto text-xs text-steel-500">{b.signals} signals</span>
                </li>
              ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
