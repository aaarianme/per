import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { config } from "../config.js";
import { getMeta } from "../db/index.js";
import { companies, signals, jobs, snapshots, assessments, actions } from "../db/repo.js";
import { collectorStatuses } from "../collectors/index.js";
import { discoverCompany } from "../collectors/discovery.js";
import { buildDailyBrief } from "../intelligence/pipeline.js";
import { diffLatest } from "../intelligence/diff.js";
import { runCycle, schedulerActive, nextRunAt } from "../scheduler.js";
import { claudeAvailable } from "../intelligence/claude.js";
import type { SystemStatus, TimelineEntry } from "@periscope/shared";

const companyInputSchema = z.object({
  name: z.string().min(1),
  kind: z.enum(["self", "competitor"]).default("competitor"),
  website: z.string().nullable().default(null),
  domain: z.string().nullable().default(null),
  hq: z.string().nullable().default(null),
  niche: z.string().nullable().default(null),
  description: z.string().nullable().default(null),
  rssFeeds: z.array(z.string()).default([]),
  atsBoards: z.array(z.string()).default([]),
  subreddits: z.array(z.string()).default([]),
  sitemap: z.string().nullable().default(null),
  logoColor: z.string().nullable().default(null),
});

const actionInputSchema = z.object({
  companyId: z.number().nullable().default(null),
  title: z.string().min(1),
  detail: z.string().nullable().default(null),
  priority: z.enum(["now", "soon", "watch"]).default("soon"),
  status: z.enum(["open", "in_progress", "done", "dismissed"]).default("open"),
});

export async function registerRoutes(app: FastifyInstance) {
  // ----------------------------------------------------------------- status
  app.get("/api/status", async (): Promise<SystemStatus> => {
    return {
      mode: config.liveCapable ? "LIVE" : "SEEDED",
      liveCapable: config.liveCapable && claudeAvailable(),
      lastRunAt: getMeta("lastRunAt"),
      nextRunAt: nextRunAt(),
      schedulerActive: schedulerActive(),
      collectors: collectorStatuses(),
      counts: {
        companies: companies.all().length,
        signals: signals.count(),
        openActions: actions.openCount(),
        assessments: assessments.count(),
      },
      version: config.version,
    };
  });

  // ------------------------------------------------------------- daily brief
  app.get("/api/brief", async () => buildDailyBrief());

  // --------------------------------------------------------------- companies
  app.get("/api/companies", async () => companies.all());

  app.get("/api/companies/:id", async (req, reply) => {
    const id = Number((req.params as { id: string }).id);
    const company = companies.get(id);
    if (!company) return reply.code(404).send({ error: "not found" });
    return {
      company,
      signals: signals.list({ companyId: id, limit: 100 }),
      jobs: jobs.forCompany(id),
      assessment: assessments.latestForCompany(id) ?? null,
      snapshots: snapshots.forCompany(id),
    };
  });

  app.post("/api/companies", async (req, reply) => {
    const parsed = companyInputSchema.safeParse(req.body);
    if (!parsed.success) return reply.code(400).send({ error: parsed.error.flatten() });
    return companies.create(parsed.data);
  });

  app.patch("/api/companies/:id", async (req, reply) => {
    const id = Number((req.params as { id: string }).id);
    const parsed = companyInputSchema.partial().safeParse(req.body);
    if (!parsed.success) return reply.code(400).send({ error: parsed.error.flatten() });
    const updated = companies.update(id, parsed.data);
    if (!updated) return reply.code(404).send({ error: "not found" });
    return updated;
  });

  app.delete("/api/companies/:id", async (req, reply) => {
    const id = Number((req.params as { id: string }).id);
    const ok = companies.remove(id);
    if (!ok) return reply.code(404).send({ error: "not found" });
    return { deleted: id };
  });

  // ------------------------------------------------------------- discovery
  app.post("/api/discover", async (req, reply) => {
    const parsed = z.object({ input: z.string().min(2) }).safeParse(req.body);
    if (!parsed.success) return reply.code(400).send({ error: parsed.error.flatten() });
    return discoverCompany(parsed.data.input);
  });

  // --------------------------------------------------------------- signals
  app.get("/api/signals", async (req) => {
    const q = req.query as { companyId?: string; limit?: string };
    return signals.list({
      companyId: q.companyId ? Number(q.companyId) : undefined,
      limit: q.limit ? Number(q.limit) : 200,
    });
  });

  // ------------------------------------------------------------ assessments
  app.get("/api/assessments", async () => assessments.all());

  // ------------------------------------------------------------------- jobs
  app.get("/api/jobs", async () => jobs.all());

  // -------------------------------------------------------------------- diff
  app.get("/api/diff", async (req, reply) => {
    const q = req.query as { companyId?: string; url?: string };
    if (!q.companyId) return reply.code(400).send({ error: "companyId required" });
    const companyId = Number(q.companyId);
    let url = q.url;
    if (!url) {
      const snaps = snapshots.forCompany(companyId);
      url = snaps[0]?.url;
    }
    if (!url) return reply.code(404).send({ error: "no snapshots" });
    const diff = diffLatest(companyId, url);
    if (!diff) return reply.code(404).send({ error: "insufficient snapshot history" });
    return diff;
  });

  app.get("/api/snapshots", async (req, reply) => {
    const q = req.query as { companyId?: string };
    if (!q.companyId) return reply.code(400).send({ error: "companyId required" });
    return snapshots.forCompany(Number(q.companyId));
  });

  // ---------------------------------------------------------------- timeline
  app.get("/api/timeline", async () => {
    const cmap = new Map(companies.all().map((c) => [c.id, c.name]));
    const entries: TimelineEntry[] = [];
    for (const s of signals.list({ limit: 300 })) {
      entries.push({
        id: `sig-${s.id}`,
        kind: "signal",
        companyId: s.companyId,
        companyName: cmap.get(s.companyId) ?? "Unknown",
        title: s.title,
        summary: s.summary,
        url: s.url,
        source: s.source,
        severity: s.severity,
        at: s.observedAt,
      });
    }
    for (const a of assessments.all()) {
      entries.push({
        id: `assess-${a.id}`,
        kind: "assessment",
        companyId: a.companyId,
        companyName: a.companyId ? (cmap.get(a.companyId) ?? "Portfolio") : "Portfolio",
        title: a.headline,
        summary: a.summary,
        url: null,
        source: "intel",
        severity: a.threatLevel,
        at: a.generatedAt,
      });
    }
    entries.sort((a, b) => (a.at < b.at ? 1 : -1));
    return entries.slice(0, 200);
  });

  // ----------------------------------------------------------------- actions
  app.get("/api/actions", async () => actions.all());

  app.post("/api/actions", async (req, reply) => {
    const parsed = actionInputSchema.safeParse(req.body);
    if (!parsed.success) return reply.code(400).send({ error: parsed.error.flatten() });
    return actions.create({ ...parsed.data, origin: "manual" });
  });

  app.patch("/api/actions/:id", async (req, reply) => {
    const id = Number((req.params as { id: string }).id);
    const parsed = z
      .object({ status: z.enum(["open", "in_progress", "done", "dismissed"]) })
      .safeParse(req.body);
    if (!parsed.success) return reply.code(400).send({ error: parsed.error.flatten() });
    const updated = actions.setStatus(id, parsed.data.status);
    if (!updated) return reply.code(404).send({ error: "not found" });
    return updated;
  });

  // ------------------------------------------------------------------- run
  app.post("/api/run", async () => {
    const result = await runCycle({ force: false });
    return { ok: true, ...result, mode: config.liveCapable ? "LIVE" : "SEEDED" };
  });
}
