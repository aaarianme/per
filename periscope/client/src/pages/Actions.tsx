import { useState } from "react";
import {
  useActions,
  useCompanies,
  useCreateAction,
  useUpdateActionStatus,
} from "../lib/queries";
import { Panel, Spinner } from "../components/ui";
import type { ActionItem } from "@periscope/shared";

const PRIORITY_COLOR: Record<string, string> = {
  now: "#C0392B",
  soon: "#D19900",
  watch: "#9598A1",
};

const COLUMNS: { status: ActionItem["status"]; label: string }[] = [
  { status: "open", label: "Open" },
  { status: "in_progress", label: "In Progress" },
  { status: "done", label: "Done" },
];

export function ActionsPage() {
  const { data: actions, isLoading } = useActions();
  const { data: companies } = useCompanies();
  const create = useCreateAction();
  const updateStatus = useUpdateActionStatus();

  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<ActionItem["priority"]>("soon");

  const cmap = new Map((companies ?? []).map((c) => [c.id, c.name]));

  if (isLoading || !actions) return <Spinner label="Loading actions" />;

  const visible = actions.filter((a) => a.status !== "dismissed");

  return (
    <div className="space-y-5" data-testid="page-actions">
      <div>
        <div className="eyebrow text-[10px] text-gold-dim">Decision support</div>
        <h1 className="font-display text-2xl font-700 text-steel-100">Actions</h1>
        <p className="text-sm text-steel-400">
          Intel-derived and manual countermeasures. Promoted automatically from high-priority
          assessments.
        </p>
      </div>

      <Panel eyebrow="New" title="Log a countermeasure" testid="panel-new-action">
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Call top-20 accounts to renew contracts"
            className="flex-1 rounded-sm border border-ink-600 bg-ink-900 px-3 py-2 text-sm text-steel-100 outline-none focus:border-gold-faint"
            data-testid="input-action-title"
          />
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value as ActionItem["priority"])}
            className="rounded-sm border border-ink-600 bg-ink-900 px-3 py-2 text-sm text-steel-100"
            data-testid="select-action-priority"
          >
            <option value="now">now</option>
            <option value="soon">soon</option>
            <option value="watch">watch</option>
          </select>
          <button
            onClick={() => {
              if (!title.trim()) return;
              create.mutate(
                { companyId: null, title, detail: null, priority },
                { onSuccess: () => setTitle("") },
              );
            }}
            disabled={create.isPending || !title.trim()}
            className="rounded-sm border border-gold-faint bg-ink-750 px-4 py-2 font-display text-sm uppercase tracking-wider text-gold hover:shadow-gold disabled:opacity-50"
            data-testid="button-add-action"
          >
            Add
          </button>
        </div>
      </Panel>

      <div className="grid gap-4 md:grid-cols-3">
        {COLUMNS.map((col) => {
          const items = visible.filter((a) => a.status === col.status);
          return (
            <Panel key={col.status} eyebrow={`${items.length}`} title={col.label} testid={`column-${col.status}`}>
              <div className="space-y-2.5">
                {items.length === 0 && <div className="text-xs text-steel-500">Nothing here.</div>}
                {items.map((a) => (
                  <div
                    key={a.id}
                    className="rounded-sm border border-ink-600 bg-ink-750 p-3"
                    data-testid={`card-action-${a.id}`}
                  >
                    <div className="mb-1 flex items-center gap-2">
                      <span
                        className="classification rounded-sm px-1.5 py-0.5 text-[9px] font-semibold"
                        style={{ color: PRIORITY_COLOR[a.priority], border: `1px solid ${PRIORITY_COLOR[a.priority]}66` }}
                      >
                        {a.priority.toUpperCase()}
                      </span>
                      {a.origin === "intel" && (
                        <span className="classification text-[9px] text-gold-dim">AUTO</span>
                      )}
                      {a.companyId && (
                        <span className="ml-auto truncate text-[10px] text-steel-500">
                          {cmap.get(a.companyId)}
                        </span>
                      )}
                    </div>
                    <div className="text-sm text-steel-100">{a.title}</div>
                    {a.detail && <div className="mt-1 text-xs text-steel-400">{a.detail}</div>}
                    <div className="mt-2 flex gap-2">
                      {col.status !== "open" && (
                        <StatusButton onClick={() => updateStatus.mutate({ id: a.id, status: "open" })} testid={`button-reopen-${a.id}`}>
                          ← Open
                        </StatusButton>
                      )}
                      {col.status !== "in_progress" && col.status !== "done" && (
                        <StatusButton onClick={() => updateStatus.mutate({ id: a.id, status: "in_progress" })} testid={`button-start-${a.id}`}>
                          Start →
                        </StatusButton>
                      )}
                      {col.status === "in_progress" && (
                        <StatusButton onClick={() => updateStatus.mutate({ id: a.id, status: "done" })} testid={`button-done-${a.id}`}>
                          Done ✓
                        </StatusButton>
                      )}
                      {col.status !== "done" && (
                        <StatusButton
                          onClick={() => updateStatus.mutate({ id: a.id, status: "dismissed" })}
                          testid={`button-dismiss-${a.id}`}
                          muted
                        >
                          Dismiss
                        </StatusButton>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </Panel>
          );
        })}
      </div>
    </div>
  );
}

function StatusButton({
  children,
  onClick,
  testid,
  muted,
}: {
  children: React.ReactNode;
  onClick: () => void;
  testid: string;
  muted?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded-sm border px-2 py-1 text-[11px] transition ${
        muted
          ? "border-ink-600 text-steel-500 hover:text-threat-critical"
          : "border-ink-600 text-steel-300 hover:border-gold-faint hover:text-gold"
      }`}
      data-testid={testid}
    >
      {children}
    </button>
  );
}
