// Claude client wrapper. Reads ANTHROPIC_API_KEY from server env ONLY.
// Returns null whenever a key is absent or a call fails, so callers fall back
// to the deterministic seed analyzer. The key is never logged or returned.

import Anthropic from "@anthropic-ai/sdk";
import crypto from "node:crypto";
import { config } from "../config.js";
import { intelCache } from "../db/repo.js";
import { claudeAssessmentSchema, claudeBriefSchema, type ClaudeAssessment, type ClaudeBrief } from "./schema.js";

let client: Anthropic | null = null;
function getClient(): Anthropic | null {
  if (!config.anthropicApiKey) return null;
  if (!client) client = new Anthropic({ apiKey: config.anthropicApiKey });
  return client;
}

export function claudeAvailable(): boolean {
  return config.liveCapable && !!config.anthropicApiKey;
}

function cacheKeyFor(kind: string, payload: unknown): string {
  return (
    kind +
    ":" +
    crypto.createHash("sha256").update(JSON.stringify(payload)).digest("hex").slice(0, 24)
  );
}

function extractJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = fenced ? fenced[1] : text;
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("no json found");
  return JSON.parse(body.slice(start, end + 1));
}

async function callClaude(system: string, user: string): Promise<string | null> {
  const c = getClient();
  if (!c) return null;
  try {
    const res = await c.messages.create({
      model: config.anthropicModel,
      max_tokens: 1500,
      system,
      messages: [{ role: "user", content: user }],
    });
    const block = res.content.find((b) => b.type === "text");
    return block && block.type === "text" ? block.text : null;
  } catch {
    return null;
  }
}

const ASSESS_SYSTEM = `You are Periscope, a competitive-intelligence analyst for a small Alberta business.
Analyze the evidence about ONE competitor and produce a concise, decision-ready assessment.
Respond ONLY with a JSON object matching this shape:
{"headline": string, "threatLevel": "calm"|"watch"|"elevated"|"critical", "confidence": number 0..1,
 "summary": string, "movements": string[], "implications": string[],
 "recommendedActions": [{"title": string, "rationale": string, "priority": "now"|"soon"|"watch"}]}
Be specific and grounded in the evidence. No prose outside the JSON.`;

const BRIEF_SYSTEM = `You are Periscope. Synthesize per-competitor assessments into a single Presidential-Daily-Brief style top line for a small Alberta business owner.
Respond ONLY with JSON:
{"topLine": string, "portfolioThreat": "calm"|"watch"|"elevated"|"critical",
 "topActions": [{"title": string, "rationale": string, "priority": "now"|"soon"|"watch"}]}`;

export async function assessWithClaude(payload: {
  company: string;
  niche: string | null;
  evidence: { source: string; title: string; summary: string | null; observedAt: string }[];
}): Promise<ClaudeAssessment | null> {
  if (!claudeAvailable()) return null;
  const key = cacheKeyFor("assess", payload);
  const cached = intelCache.get(key);
  if (cached) {
    const parsed = claudeAssessmentSchema.safeParse(JSON.parse(cached));
    if (parsed.success) return parsed.data;
  }
  const user = `Competitor: ${payload.company}\nNiche: ${payload.niche ?? "n/a"}\nEvidence:\n${payload.evidence
    .map((e, i) => `${i + 1}. [${e.source} ${e.observedAt}] ${e.title}${e.summary ? " — " + e.summary : ""}`)
    .join("\n")}`;
  const raw = await callClaude(ASSESS_SYSTEM, user);
  if (!raw) return null;
  try {
    const parsed = claudeAssessmentSchema.safeParse(extractJson(raw));
    if (!parsed.success) return null;
    intelCache.set(key, JSON.stringify(parsed.data));
    return parsed.data;
  } catch {
    return null;
  }
}

export async function briefWithClaude(payload: {
  assessments: { company: string; threatLevel: string; headline: string }[];
}): Promise<ClaudeBrief | null> {
  if (!claudeAvailable()) return null;
  const key = cacheKeyFor("brief", payload);
  const cached = intelCache.get(key);
  if (cached) {
    const parsed = claudeBriefSchema.safeParse(JSON.parse(cached));
    if (parsed.success) return parsed.data;
  }
  const user = `Per-competitor assessments:\n${payload.assessments
    .map((a) => `- ${a.company} [${a.threatLevel}]: ${a.headline}`)
    .join("\n")}`;
  const raw = await callClaude(BRIEF_SYSTEM, user);
  if (!raw) return null;
  try {
    const parsed = claudeBriefSchema.safeParse(extractJson(raw));
    if (!parsed.success) return null;
    intelCache.set(key, JSON.stringify(parsed.data));
    return parsed.data;
  } catch {
    return null;
  }
}
