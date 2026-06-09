import { useState } from "react";
import { Link } from "react-router-dom";
import {
  useCompanies,
  useCreateCompany,
  useDeleteCompany,
  useDiscover,
} from "../lib/queries";
import { Panel, Spinner, SkeletonRows } from "../components/ui";
import type { CompanyInput, DiscoveryResult } from "@periscope/shared";

const EMPTY: CompanyInput = {
  name: "",
  kind: "competitor",
  website: "",
  domain: "",
  hq: "",
  niche: "",
  description: "",
  rssFeeds: [],
  atsBoards: [],
  subreddits: [],
  sitemap: "",
  logoColor: "#5BA3C9",
};

export function CompaniesPage() {
  const { data: companies, isLoading } = useCompanies();
  const create = useCreateCompany();
  const del = useDeleteCompany();
  const discover = useDiscover();

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<CompanyInput>(EMPTY);
  const [discoverInput, setDiscoverInput] = useState("");

  function applyDiscovery(d: DiscoveryResult) {
    setForm((f) => ({
      ...f,
      name: d.name ?? f.name,
      website: d.website,
      domain: d.domain,
      rssFeeds: d.guessedRss,
      sitemap: d.guessedSitemap ?? "",
      atsBoards: d.guessedAts,
    }));
    setShowForm(true);
  }

  function submit() {
    if (!form.name.trim()) return;
    create.mutate(
      { ...form, rssFeeds: form.rssFeeds.filter(Boolean), atsBoards: form.atsBoards.filter(Boolean) },
      {
        onSuccess: () => {
          setForm(EMPTY);
          setShowForm(false);
        },
      },
    );
  }

  return (
    <div className="space-y-5" data-testid="page-companies">
      <div className="flex items-center justify-between">
        <div>
          <div className="eyebrow text-[10px] text-gold-dim">Order of Battle</div>
          <h1 className="font-display text-2xl font-700 text-steel-100">Companies</h1>
        </div>
        <button
          onClick={() => setShowForm((s) => !s)}
          className="rounded-sm border border-gold-faint bg-ink-750 px-3 py-1.5 font-display text-xs uppercase tracking-wider text-gold hover:shadow-gold"
          data-testid="button-toggle-add"
        >
          {showForm ? "Close" : "+ Add Company"}
        </button>
      </div>

      {/* Auto-discovery */}
      <Panel eyebrow="Auto-discovery" title="Discover from a domain" testid="panel-discover">
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            value={discoverInput}
            onChange={(e) => setDiscoverInput(e.target.value)}
            placeholder="frostpeakhvac.example.ca"
            className="flex-1 rounded-sm border border-ink-600 bg-ink-900 px-3 py-2 text-sm text-steel-100 outline-none focus:border-gold-faint"
            data-testid="input-discover"
          />
          <button
            onClick={() =>
              discover.mutate(discoverInput, { onSuccess: (d) => applyDiscovery(d) })
            }
            disabled={discover.isPending || discoverInput.length < 3}
            className="rounded-sm border border-ink-600 bg-ink-700 px-4 py-2 font-display text-sm text-steel-100 hover:bg-ink-600 disabled:opacity-50"
            data-testid="button-discover"
          >
            {discover.isPending ? "Probing…" : "Discover"}
          </button>
        </div>
        {discover.data && (
          <div className="mt-2 text-xs text-steel-400" data-testid="text-discover-notes">
            {discover.data.notes.join(" · ")} — feeds prefilled below.
          </div>
        )}
      </Panel>

      {/* Add form */}
      {showForm && (
        <Panel eyebrow="New entity" title="Company details" testid="panel-company-form">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Name">
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="inp"
                data-testid="input-name"
              />
            </Field>
            <Field label="Kind">
              <select
                value={form.kind}
                onChange={(e) => setForm({ ...form, kind: e.target.value as CompanyInput["kind"] })}
                className="inp"
                data-testid="select-kind"
              >
                <option value="competitor">competitor</option>
                <option value="self">self</option>
              </select>
            </Field>
            <Field label="Website">
              <input
                value={form.website ?? ""}
                onChange={(e) => setForm({ ...form, website: e.target.value })}
                className="inp"
                data-testid="input-website"
              />
            </Field>
            <Field label="HQ">
              <input
                value={form.hq ?? ""}
                onChange={(e) => setForm({ ...form, hq: e.target.value })}
                className="inp"
                data-testid="input-hq"
              />
            </Field>
            <Field label="Niche">
              <input
                value={form.niche ?? ""}
                onChange={(e) => setForm({ ...form, niche: e.target.value })}
                className="inp"
                data-testid="input-niche"
              />
            </Field>
            <Field label="Sitemap">
              <input
                value={form.sitemap ?? ""}
                onChange={(e) => setForm({ ...form, sitemap: e.target.value })}
                className="inp"
                data-testid="input-sitemap"
              />
            </Field>
            <Field label="RSS feeds (comma-sep)" full>
              <input
                value={form.rssFeeds.join(", ")}
                onChange={(e) => setForm({ ...form, rssFeeds: e.target.value.split(",").map((s) => s.trim()) })}
                className="inp"
                data-testid="input-rss"
              />
            </Field>
            <Field label="ATS boards (comma-sep)" full>
              <input
                value={form.atsBoards.join(", ")}
                onChange={(e) => setForm({ ...form, atsBoards: e.target.value.split(",").map((s) => s.trim()) })}
                className="inp"
                data-testid="input-ats"
              />
            </Field>
            <Field label="Description" full>
              <textarea
                value={form.description ?? ""}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="inp h-20 resize-none"
                data-testid="input-description"
              />
            </Field>
          </div>
          <div className="mt-3 flex justify-end gap-2">
            <button
              onClick={submit}
              disabled={create.isPending || !form.name.trim()}
              className="rounded-sm border border-gold-faint bg-ink-750 px-4 py-2 font-display text-sm uppercase tracking-wider text-gold hover:shadow-gold disabled:opacity-50"
              data-testid="button-save-company"
            >
              {create.isPending ? "Saving…" : "Save company"}
            </button>
          </div>
        </Panel>
      )}

      {/* List */}
      <Panel eyebrow="Monitored" title="Roster" testid="panel-roster">
        {isLoading ? (
          <SkeletonRows n={4} />
        ) : (
          <ul className="divide-y divide-ink-600">
            {companies?.map((c) => (
              <li
                key={c.id}
                className="flex items-center gap-3 py-3"
                data-testid={`row-company-${c.id}`}
              >
                <span
                  className="inline-block h-8 w-1 rounded"
                  style={{ background: c.logoColor ?? "#C9A96E" }}
                />
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/companies/${c.id}`}
                    className="font-display text-base text-steel-100 hover:text-gold"
                    data-testid={`link-company-name-${c.id}`}
                  >
                    {c.name}
                    {c.kind === "self" && (
                      <span className="classification ml-2 rounded-sm border border-gold-faint px-1.5 py-0.5 text-[9px] text-gold">
                        SELF
                      </span>
                    )}
                  </Link>
                  <div className="truncate text-xs text-steel-500">
                    {c.hq} · {c.niche}
                  </div>
                </div>
                {c.website && (
                  <a
                    href={c.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="link-evidence text-xs"
                  >
                    site ↗
                  </a>
                )}
                {c.kind !== "self" && (
                  <button
                    onClick={() => {
                      if (confirm(`Remove ${c.name}?`)) del.mutate(c.id);
                    }}
                    className="text-xs text-steel-500 hover:text-threat-critical"
                    data-testid={`button-delete-${c.id}`}
                  >
                    remove
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <style>{`.inp{width:100%;border-radius:2px;border:1px solid #26262d;background:#0a0a0b;padding:8px 10px;font-size:13px;color:#E6E7EA;outline:none}.inp:focus{border-color:#8C764B}`}</style>
    </div>
  );
}

function Field({ label, children, full }: { label: string; children: React.ReactNode; full?: boolean }) {
  return (
    <label className={`block ${full ? "sm:col-span-2" : ""}`}>
      <span className="eyebrow mb-1 block text-[9px] text-steel-500">{label}</span>
      {children}
    </label>
  );
}
