import { db } from "./index.js";
import type {
  Company,
  CompanyInput,
  Signal,
  Snapshot,
  JobPosting,
  Assessment,
  ActionItem,
  ActionItemInput,
} from "@periscope/shared";

const j = (v: unknown) => JSON.stringify(v ?? null);
const parse = <T>(s: string | null, fallback: T): T => {
  if (!s) return fallback;
  try {
    return JSON.parse(s) as T;
  } catch {
    return fallback;
  }
};

// ---------------------------------------------------------------- companies
type CompanyRow = {
  id: number;
  name: string;
  kind: string;
  website: string | null;
  domain: string | null;
  hq: string | null;
  niche: string | null;
  description: string | null;
  rssFeeds: string;
  atsBoards: string;
  subreddits: string;
  sitemap: string | null;
  logoColor: string | null;
  createdAt: string;
};

function hydrateCompany(r: CompanyRow): Company {
  return {
    id: r.id,
    name: r.name,
    kind: r.kind as Company["kind"],
    website: r.website,
    domain: r.domain,
    hq: r.hq,
    niche: r.niche,
    description: r.description,
    rssFeeds: parse<string[]>(r.rssFeeds, []),
    atsBoards: parse<string[]>(r.atsBoards, []),
    subreddits: parse<string[]>(r.subreddits, []),
    sitemap: r.sitemap,
    logoColor: r.logoColor,
    createdAt: r.createdAt,
  };
}

export const companies = {
  all(): Company[] {
    return (db.prepare("SELECT * FROM companies ORDER BY kind='self' DESC, name").all() as CompanyRow[]).map(
      hydrateCompany,
    );
  },
  get(id: number): Company | undefined {
    const r = db.prepare("SELECT * FROM companies WHERE id = ?").get(id) as CompanyRow | undefined;
    return r ? hydrateCompany(r) : undefined;
  },
  self(): Company | undefined {
    const r = db.prepare("SELECT * FROM companies WHERE kind='self' LIMIT 1").get() as
      | CompanyRow
      | undefined;
    return r ? hydrateCompany(r) : undefined;
  },
  create(input: CompanyInput): Company {
    const info = db
      .prepare(
        `INSERT INTO companies(name, kind, website, domain, hq, niche, description, rssFeeds, atsBoards, subreddits, sitemap, logoColor)
         VALUES(@name, @kind, @website, @domain, @hq, @niche, @description, @rssFeeds, @atsBoards, @subreddits, @sitemap, @logoColor)`,
      )
      .run({
        name: input.name,
        kind: input.kind,
        website: input.website,
        domain: input.domain,
        hq: input.hq,
        niche: input.niche,
        description: input.description,
        rssFeeds: j(input.rssFeeds),
        atsBoards: j(input.atsBoards),
        subreddits: j(input.subreddits),
        sitemap: input.sitemap,
        logoColor: input.logoColor,
      });
    return this.get(Number(info.lastInsertRowid))!;
  },
  update(id: number, patch: Partial<CompanyInput>): Company | undefined {
    const cur = this.get(id);
    if (!cur) return undefined;
    const next = { ...cur, ...patch };
    db.prepare(
      `UPDATE companies SET name=@name, kind=@kind, website=@website, domain=@domain, hq=@hq,
        niche=@niche, description=@description, rssFeeds=@rssFeeds, atsBoards=@atsBoards,
        subreddits=@subreddits, sitemap=@sitemap, logoColor=@logoColor WHERE id=@id`,
    ).run({
      id,
      name: next.name,
      kind: next.kind,
      website: next.website,
      domain: next.domain,
      hq: next.hq,
      niche: next.niche,
      description: next.description,
      rssFeeds: j(next.rssFeeds),
      atsBoards: j(next.atsBoards),
      subreddits: j(next.subreddits),
      sitemap: next.sitemap,
      logoColor: next.logoColor,
    });
    return this.get(id);
  },
  remove(id: number): boolean {
    const info = db.prepare("DELETE FROM companies WHERE id = ?").run(id);
    return info.changes > 0;
  },
};

// ------------------------------------------------------------------ signals
type SignalRow = Omit<Signal, "meta"> & { meta: string | null };
function hydrateSignal(r: SignalRow): Signal {
  return { ...r, meta: parse<Record<string, unknown>>(r.meta, {}) };
}

export const signals = {
  list(opts: { companyId?: number; limit?: number } = {}): Signal[] {
    const limit = opts.limit ?? 200;
    if (opts.companyId != null) {
      return (
        db
          .prepare("SELECT * FROM signals WHERE companyId = ? ORDER BY observedAt DESC LIMIT ?")
          .all(opts.companyId, limit) as SignalRow[]
      ).map(hydrateSignal);
    }
    return (
      db.prepare("SELECT * FROM signals ORDER BY observedAt DESC LIMIT ?").all(limit) as SignalRow[]
    ).map(hydrateSignal);
  },
  add(s: Omit<Signal, "id">): Signal {
    const info = db
      .prepare(
        `INSERT INTO signals(companyId, source, title, summary, url, severity, observedAt, meta)
         VALUES(@companyId, @source, @title, @summary, @url, @severity, @observedAt, @meta)`,
      )
      .run({
        companyId: s.companyId,
        source: s.source,
        title: s.title,
        summary: s.summary,
        url: s.url,
        severity: s.severity,
        observedAt: s.observedAt,
        meta: j(s.meta ?? {}),
      });
    return hydrateSignal(
      db.prepare("SELECT * FROM signals WHERE id = ?").get(info.lastInsertRowid) as SignalRow,
    );
  },
  count(): number {
    return (db.prepare("SELECT COUNT(*) c FROM signals").get() as { c: number }).c;
  },
};

// ---------------------------------------------------------------- snapshots
export const snapshots = {
  latest(companyId: number, url: string): Snapshot | undefined {
    return db
      .prepare(
        "SELECT * FROM snapshots WHERE companyId = ? AND url = ? ORDER BY capturedAt DESC LIMIT 1",
      )
      .get(companyId, url) as Snapshot | undefined;
  },
  history(companyId: number, url: string): Snapshot[] {
    return db
      .prepare(
        "SELECT * FROM snapshots WHERE companyId = ? AND url = ? ORDER BY capturedAt DESC LIMIT 20",
      )
      .all(companyId, url) as Snapshot[];
  },
  forCompany(companyId: number): Snapshot[] {
    return db
      .prepare("SELECT * FROM snapshots WHERE companyId = ? ORDER BY capturedAt DESC")
      .all(companyId) as Snapshot[];
  },
  add(s: Omit<Snapshot, "id">): Snapshot {
    const info = db
      .prepare(
        `INSERT INTO snapshots(companyId, url, title, contentHash, text, capturedAt)
         VALUES(@companyId, @url, @title, @contentHash, @text, @capturedAt)`,
      )
      .run(s);
    return db.prepare("SELECT * FROM snapshots WHERE id = ?").get(info.lastInsertRowid) as Snapshot;
  },
};

// --------------------------------------------------------------------- jobs
export const jobs = {
  forCompany(companyId: number): JobPosting[] {
    return db
      .prepare("SELECT * FROM jobs WHERE companyId = ? ORDER BY postedAt DESC")
      .all(companyId) as JobPosting[];
  },
  all(): JobPosting[] {
    return db.prepare("SELECT * FROM jobs ORDER BY postedAt DESC").all() as JobPosting[];
  },
  exists(companyId: number, url: string): boolean {
    return !!db.prepare("SELECT 1 FROM jobs WHERE companyId = ? AND url = ?").get(companyId, url);
  },
  add(jb: Omit<JobPosting, "id">): JobPosting {
    const info = db
      .prepare(
        `INSERT INTO jobs(companyId, title, location, department, url, postedAt, firstSeenAt)
         VALUES(@companyId, @title, @location, @department, @url, @postedAt, @firstSeenAt)`,
      )
      .run(jb);
    return db.prepare("SELECT * FROM jobs WHERE id = ?").get(info.lastInsertRowid) as JobPosting;
  },
};

// ------------------------------------------------------------- assessments
type AssessmentRow = {
  id: number;
  companyId: number | null;
  headline: string;
  threatLevel: string;
  confidence: number;
  summary: string;
  movements: string;
  implications: string;
  recommendedActions: string;
  evidence: string;
  generatedBy: string;
  generatedAt: string;
};
function hydrateAssessment(r: AssessmentRow): Assessment {
  return {
    id: r.id,
    companyId: r.companyId,
    headline: r.headline,
    threatLevel: r.threatLevel as Assessment["threatLevel"],
    confidence: r.confidence,
    summary: r.summary,
    movements: parse(r.movements, [] as string[]),
    implications: parse(r.implications, [] as string[]),
    recommendedActions: parse(r.recommendedActions, [] as Assessment["recommendedActions"]),
    evidence: parse(r.evidence, [] as Assessment["evidence"]),
    generatedBy: r.generatedBy as Assessment["generatedBy"],
    generatedAt: r.generatedAt,
  };
}

export const assessments = {
  all(): Assessment[] {
    return (
      db.prepare("SELECT * FROM assessments ORDER BY generatedAt DESC").all() as AssessmentRow[]
    ).map(hydrateAssessment);
  },
  latestForCompany(companyId: number): Assessment | undefined {
    const r = db
      .prepare("SELECT * FROM assessments WHERE companyId = ? ORDER BY generatedAt DESC LIMIT 1")
      .get(companyId) as AssessmentRow | undefined;
    return r ? hydrateAssessment(r) : undefined;
  },
  count(): number {
    return (db.prepare("SELECT COUNT(*) c FROM assessments").get() as { c: number }).c;
  },
  add(a: Omit<Assessment, "id">): Assessment {
    const info = db
      .prepare(
        `INSERT INTO assessments(companyId, headline, threatLevel, confidence, summary, movements, implications, recommendedActions, evidence, generatedBy, generatedAt)
         VALUES(@companyId, @headline, @threatLevel, @confidence, @summary, @movements, @implications, @recommendedActions, @evidence, @generatedBy, @generatedAt)`,
      )
      .run({
        companyId: a.companyId,
        headline: a.headline,
        threatLevel: a.threatLevel,
        confidence: a.confidence,
        summary: a.summary,
        movements: j(a.movements),
        implications: j(a.implications),
        recommendedActions: j(a.recommendedActions),
        evidence: j(a.evidence),
        generatedBy: a.generatedBy,
        generatedAt: a.generatedAt,
      });
    return hydrateAssessment(
      db.prepare("SELECT * FROM assessments WHERE id = ?").get(info.lastInsertRowid) as AssessmentRow,
    );
  },
};

// ------------------------------------------------------------------ actions
export const actions = {
  all(): ActionItem[] {
    return db
      .prepare(
        "SELECT * FROM actions ORDER BY CASE priority WHEN 'now' THEN 0 WHEN 'soon' THEN 1 ELSE 2 END, createdAt DESC",
      )
      .all() as ActionItem[];
  },
  openCount(): number {
    return (db.prepare("SELECT COUNT(*) c FROM actions WHERE status='open'").get() as { c: number })
      .c;
  },
  create(input: ActionItemInput & { origin?: ActionItem["origin"] }): ActionItem {
    const info = db
      .prepare(
        `INSERT INTO actions(companyId, title, detail, priority, status, origin)
         VALUES(@companyId, @title, @detail, @priority, @status, @origin)`,
      )
      .run({
        companyId: input.companyId ?? null,
        title: input.title,
        detail: input.detail ?? null,
        priority: input.priority,
        status: input.status ?? "open",
        origin: input.origin ?? "manual",
      });
    return db.prepare("SELECT * FROM actions WHERE id = ?").get(info.lastInsertRowid) as ActionItem;
  },
  setStatus(id: number, status: ActionItem["status"]): ActionItem | undefined {
    db.prepare("UPDATE actions SET status = ? WHERE id = ?").run(status, id);
    return db.prepare("SELECT * FROM actions WHERE id = ?").get(id) as ActionItem | undefined;
  },
  existsByTitle(title: string): boolean {
    return !!db.prepare("SELECT 1 FROM actions WHERE title = ?").get(title);
  },
};

// --------------------------------------------------------------- intel cache
export const intelCache = {
  get(key: string): string | null {
    const r = db.prepare("SELECT value FROM intel_cache WHERE key = ?").get(key) as
      | { value: string }
      | undefined;
    return r?.value ?? null;
  },
  set(key: string, value: string) {
    db.prepare(
      "INSERT INTO intel_cache(key, value) VALUES(?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, createdAt = datetime('now')",
    ).run(key, value);
  },
};
