import { useState, useEffect } from "react";
import { useCompanies, useDiff } from "../lib/queries";
import { Panel, Spinner, Empty } from "../components/ui";

export function DiffViewerPage() {
  const { data: companies } = useCompanies();
  const [companyId, setCompanyId] = useState<number | undefined>();

  // Default to first competitor with snapshots once companies load.
  useEffect(() => {
    if (!companyId && companies && companies.length) {
      const first = companies.find((c) => c.kind === "competitor") ?? companies[0];
      setCompanyId(first.id);
    }
  }, [companies, companyId]);

  const { data: diff, isLoading, isError } = useDiff(companyId);

  return (
    <div className="space-y-5" data-testid="page-diff">
      <div className="flex items-end justify-between">
        <div>
          <div className="eyebrow text-[10px] text-gold-dim">Change detection</div>
          <h1 className="font-display text-2xl font-700 text-steel-100">Diff Viewer</h1>
          <p className="text-sm text-steel-400">
            Sentence-level comparison between the two most recent website snapshots.
          </p>
        </div>
        <select
          value={companyId ?? ""}
          onChange={(e) => setCompanyId(Number(e.target.value))}
          className="rounded-sm border border-ink-600 bg-ink-900 px-3 py-2 text-sm text-steel-100"
          data-testid="select-diff-company"
        >
          {companies?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {isLoading && <Spinner label="Computing diff" />}

      {(isError || (!isLoading && !diff)) && (
        <Empty
          title="No diff available"
          hint="This company needs at least two snapshots of the same URL. Run a live cycle to capture more."
        />
      )}

      {diff && (
        <>
          <Panel testid="panel-diff-meta">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
              <div>
                <span className="eyebrow text-[9px] text-steel-500">URL</span>
                <div>
                  <a href={diff.url} target="_blank" rel="noopener noreferrer" className="link-evidence">
                    {diff.url} ↗
                  </a>
                </div>
              </div>
              <div>
                <span className="eyebrow text-[9px] text-steel-500">From</span>
                <div className="tnum text-steel-300">
                  {new Date(diff.fromAt).toLocaleString("en-CA")}
                </div>
              </div>
              <div>
                <span className="eyebrow text-[9px] text-steel-500">To</span>
                <div className="tnum text-steel-300">
                  {new Date(diff.toAt).toLocaleString("en-CA")}
                </div>
              </div>
              <div className="ml-auto classification text-[10px] text-gold">
                {diff.changedSummary}
              </div>
            </div>
          </Panel>

          <div className="grid gap-4 lg:grid-cols-2">
            <Panel eyebrow="Removed" title={`− ${diff.removed.length}`} testid="panel-removed">
              {diff.removed.length === 0 ? (
                <div className="text-sm text-steel-500">No removals.</div>
              ) : (
                <ul className="space-y-1.5">
                  {diff.removed.map((s, i) => (
                    <li
                      key={i}
                      className="rounded-sm border-l-2 border-threat-critical bg-[rgba(192,57,43,0.08)] px-3 py-1.5 text-sm text-steel-300"
                      data-testid={`diff-removed-${i}`}
                    >
                      {s}
                    </li>
                  ))}
                </ul>
              )}
            </Panel>

            <Panel eyebrow="Added" title={`+ ${diff.added.length}`} testid="panel-added">
              {diff.added.length === 0 ? (
                <div className="text-sm text-steel-500">No additions.</div>
              ) : (
                <ul className="space-y-1.5">
                  {diff.added.map((s, i) => (
                    <li
                      key={i}
                      className="rounded-sm border-l-2 border-threat-calm bg-[rgba(109,170,69,0.08)] px-3 py-1.5 text-sm text-steel-200"
                      data-testid={`diff-added-${i}`}
                    >
                      {s}
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>
        </>
      )}
    </div>
  );
}
