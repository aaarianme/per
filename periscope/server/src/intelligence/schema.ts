import { z } from "zod";

export const assessmentActionSchema = z.object({
  title: z.string().min(3),
  rationale: z.string().min(3),
  priority: z.enum(["now", "soon", "watch"]),
});

export const evidenceRefSchema = z.object({
  label: z.string(),
  url: z.string().nullable(),
  source: z.enum(["website", "sitemap", "ats", "rss", "news", "reddit", "review"]),
  observedAt: z.string().nullable(),
});

export const claudeAssessmentSchema = z.object({
  headline: z.string().min(5),
  threatLevel: z.enum(["calm", "watch", "elevated", "critical"]),
  confidence: z.number().min(0).max(1),
  summary: z.string().min(10),
  movements: z.array(z.string()).max(8),
  implications: z.array(z.string()).max(8),
  recommendedActions: z.array(assessmentActionSchema).max(6),
});

export type ClaudeAssessment = z.infer<typeof claudeAssessmentSchema>;

export const claudeBriefSchema = z.object({
  topLine: z.string().min(10),
  portfolioThreat: z.enum(["calm", "watch", "elevated", "critical"]),
  topActions: z.array(assessmentActionSchema).max(6),
});

export type ClaudeBrief = z.infer<typeof claudeBriefSchema>;
