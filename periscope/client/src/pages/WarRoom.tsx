import { Link } from "react-router-dom";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Cell,
  Tooltip,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar as RechartsRadar,
} from "recharts";
import { useAssessments, useCompanies, useSignalsByCompany } from "../lib/warroom";
import { Panel, Spinner, ThreatBadge, THREAT_META } from "../components/ui";
import type { ThreatLevel } from "@periscope/shared";

const THREAT_SCORE: Record<ThreatLevel, number> = { calm: 1, watch: 2, elevated: 3, critical: 4 };

export function WarRoomPage() {
  const { data: companies } = useCompanies();
  const { data: assessments } = useAssessments();
  const signalCounts = useSignalsByCompany();

  if (!companies || !assessments) return <Spinner label="Assembling war room" />;

  const competitors = companies.filter((c) => c.kind === "competitor");
  const self = companies.find((c) => c.kind === "self");

  const threatData = competitors.map((c) => {
    const a = assessments.find((x) => x.companyId === c.id);
    return {
      name: c.name.split(" ")[0],
      fullName: c.name,
      score: a ? THREAT_SCORE[a.threatLevel] : 1,
      level: a?.threatLevel ?? "calm",
      color: a ? THREAT_META[a.threatLevel].color : "#6DAA45",
      id: c.id,
    };
  });

  const radarData = competitors.map((c) => ({
    subject: c.name.split(" ")[0],
    signals: signalCounts[c.id] ?? 0,
  }));

  return (
    <div className="space-y-5" data-testid="page-warroom">
      <div>
        <div className="eyebrow text-[10px] text-gold-dim">Comparative posture</div>
        <h1 className="font-display text-2xl font-700 text-steel-100">War Room</h1>
        {self && (
          <p className="text-sm text-steel-400">
            Benchmarking {competitors.length} competitors against{" "}
            <Link to={`/companies/${self.id}`} className="text-gold hover:underline">
              {self.name}
            </Link>
            .
          </p>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel eyebrow="Threat ranking" title="Competitor Threat Level" testid="panel-threat-chart">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={threatData} layout="vertical" margin={{ left: 8, right: 16 }}>
              <XAxis type="number" domain={[0, 4]} hide />
              <YAxis
                type="category"
                dataKey="name"
                tick={{ fill: "#9598A1", fontSize: 12 }}
                width={70}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: "rgba(255,255,255,0.04)" }}
                contentStyle={{ background: "#16161a", border: "1px solid #26262d", borderRadius: 4, fontSize: 12 }}
                formatter={(v: number, _n, p) => [`${(p.payload as { level: string }).level}`, "threat"]}
                labelFormatter={(_l, p) => (p?.[0]?.payload as { fullName: string })?.fullName ?? ""}
              />
              <Bar dataKey="score" radius={[0, 3, 3, 0]} barSize={22}>
                {threatData.map((d) => (
                  <Cell key={d.id} fill={d.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Panel>

        <Panel eyebrow="Signal volume" title="Activity Footprint" testid="panel-radar-chart">
          <ResponsiveContainer width="100%" height={220}>
            <RadarChart data={radarData} outerRadius={80}>
              <PolarGrid stroke="#26262d" />
              <PolarAngleAxis dataKey="subject" tick={{ fill: "#9598A1", fontSize: 11 }} />
              <RechartsRadar
                dataKey="signals"
                stroke="#C9A96E"
                fill="#C9A96E"
                fillOpacity={0.25}
              />
            </RadarChart>
          </ResponsiveContainer>
        </Panel>
      </div>

      <Panel eyebrow="Side-by-side" title="Posture Matrix" testid="panel-matrix">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink-600 text-left">
                <th className="eyebrow py-2 text-[9px] text-steel-500">Competitor</th>
                <th className="eyebrow py-2 text-[9px] text-steel-500">Threat</th>
                <th className="eyebrow py-2 text-[9px] text-steel-500">Signals</th>
                <th className="eyebrow py-2 text-[9px] text-steel-500">Headline</th>
              </tr>
            </thead>
            <tbody>
              {competitors.map((c) => {
                const a = assessments.find((x) => x.companyId === c.id);
                return (
                  <tr key={c.id} className="border-b border-ink-700" data-testid={`row-matrix-${c.id}`}>
                    <td className="py-2.5">
                      <Link to={`/companies/${c.id}`} className="text-steel-100 hover:text-gold">
                        {c.name}
                      </Link>
                    </td>
                    <td className="py-2.5">{a && <ThreatBadge level={a.threatLevel} />}</td>
                    <td className="tnum py-2.5 text-steel-300">{signalCounts[c.id] ?? 0}</td>
                    <td className="max-w-md py-2.5 text-xs text-steel-400">{a?.headline}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
