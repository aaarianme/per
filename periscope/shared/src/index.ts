// @periscope/shared — TypeScript types shared between server and client.

export type RunMode = "LIVE" | "SEEDED";

export type CompanyKind = "self" | "competitor";

export interface Company {
  id: number;
  name: string;
  kind: CompanyKind;
  website: string | null;
  domain: string | null;
  hq: string | null;
  niche: string | null;
  description: string | null;
  // JSON-encoded string[] in the DB; parsed on the way out.
  rssFeeds: string[];
  atsBoards: string[];
  subreddits: string[];
  sitemap: string | null;
  logoColor: string | null;
  createdAt: string;
}

export type CompanyInput = Omit<Company, "id" | "createdAt">;

/** Collector signal — a single observed event from a public source. */
export type SignalSource =
  | "website"
  | "sitemap"
  | "ats"
  | "rss"
  | "news"
  | "reddit"
  | "review";

export type SignalSeverity = "info" | "low" | "medium" | "high";

export interface Signal {
  id: number;
  companyId: number;
  source: SignalSource;
  title: string;
  summary: string | null;
  url: string | null; // evidence link
  severity: SignalSeverity;
  observedAt: string;
  // Optional structured payload (parsed JSON).
  meta?: Record<string, unknown>;
}

/** A captured snapshot of a web page (for diffing). */
export interface Snapshot {
  id: number;
  companyId: number;
  url: string;
  title: string | null;
  contentHash: string;
  text: string;
  capturedAt: string;
}

export interface DiffResult {
  companyId: number;
  url: string;
  fromAt: string;
  toAt: string;
  added: string[];
  removed: string[];
  changedSummary: string;
}

/** An ATS job posting. */
export interface JobPosting {
  id: number;
  companyId: number;
  title: string;
  location: string | null;
  department: string | null;
  url: string;
  postedAt: string;
  firstSeenAt: string;
}

/** Intelligence assessment produced by the pipeline (Claude or seed fallback). */
export type ThreatLevel = "calm" | "watch" | "elevated" | "critical";

export interface Assessment {
  id: number;
  companyId: number | null; // null = portfolio-wide brief
  headline: string;
  threatLevel: ThreatLevel;
  confidence: number; // 0..1
  summary: string;
  // structured analysis
  movements: string[];
  implications: string[];
  recommendedActions: AssessmentAction[];
  evidence: EvidenceRef[];
  generatedBy: "claude" | "seed";
  generatedAt: string;
}

export interface AssessmentAction {
  title: string;
  rationale: string;
  priority: "now" | "soon" | "watch";
}

export interface EvidenceRef {
  label: string;
  url: string | null;
  source: SignalSource;
  observedAt: string | null;
}

/** Tracked action item in the War Room / Actions board. */
export type ActionStatus = "open" | "in_progress" | "done" | "dismissed";

export interface ActionItem {
  id: number;
  companyId: number | null;
  title: string;
  detail: string | null;
  priority: "now" | "soon" | "watch";
  status: ActionStatus;
  origin: "intel" | "manual";
  createdAt: string;
}

export type ActionItemInput = Pick<
  ActionItem,
  "companyId" | "title" | "detail" | "priority"
> & { status?: ActionStatus };

/** Scheduler / system status surfaced in the persistent header. */
export interface SystemStatus {
  mode: RunMode;
  liveCapable: boolean; // ANTHROPIC_API_KEY present + mode allows live
  lastRunAt: string | null;
  nextRunAt: string | null;
  schedulerActive: boolean;
  collectors: CollectorStatus[];
  counts: {
    companies: number;
    signals: number;
    openActions: number;
    assessments: number;
  };
  version: string;
}

export interface CollectorStatus {
  source: SignalSource;
  label: string;
  enabled: boolean;
  lastRunAt: string | null;
  note: string;
}

/** Timeline entry (unified feed of signals + assessments). */
export interface TimelineEntry {
  id: string;
  kind: "signal" | "assessment" | "job";
  companyId: number | null;
  companyName: string;
  title: string;
  summary: string | null;
  url: string | null;
  source: SignalSource | "intel";
  severity: SignalSeverity | ThreatLevel;
  at: string;
}

/** Daily Brief — the Presidential-Daily-Brief style top-level digest. */
export interface DailyBrief {
  date: string;
  mode: RunMode;
  topLine: string;
  portfolioThreat: ThreatLevel;
  sections: DailyBriefSection[];
  topActions: AssessmentAction[];
  generatedBy: "claude" | "seed";
  generatedAt: string;
}

export interface DailyBriefSection {
  companyId: number;
  companyName: string;
  threatLevel: ThreatLevel;
  headline: string;
  bullets: string[];
  evidence: EvidenceRef[];
}

/** Auto-discovery result for a domain. */
export interface DiscoveryResult {
  domain: string;
  name: string | null;
  website: string;
  guessedRss: string[];
  guessedSitemap: string | null;
  guessedAts: string[];
  notes: string[];
}
