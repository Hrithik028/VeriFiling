import { z } from "zod";

export const RegionSchema = z.object({
  x: z.number().min(0).max(100),
  y: z.number().min(0).max(100),
  w: z.number().min(1).max(100),
  h: z.number().min(1).max(100),
});

export const ExtractedClaimSchema = z.object({
  id: z.string(),
  company: z.string(),
  metric: z.string(),
  reportedValue: z.string(),
  period: z.string(),
  sourceType: z.enum(["table", "chart", "footnote", "narrative"]),
  pageNumber: z.number().int().min(1),
  region: RegionSchema,
  quote: z.string(),
  verificationQuery: z.string(),
  internalConsistencyNote: z.string().optional(),
});

export const VerificationStatusSchema = z.enum([
  "VERIFIED",
  "DISCREPANCY",
  "OUTDATED",
  "UNVERIFIED",
]);

export const VerificationSourceSchema = z.object({
  title: z.string(),
  url: z.string(),
  snippet: z.string(),
  publishedDate: z.string().optional(),
});

export const VerifiedClaimSchema = ExtractedClaimSchema.extend({
  status: VerificationStatusSchema,
  confidence: z.number().min(0).max(1),
  explanation: z.string(),
  liveValue: z.string().optional(),
  sources: z.array(VerificationSourceSchema),
});

export const AuditMetricsSchema = z.object({
  latencyMs: z.number(),
  promptTokens: z.number(),
  completionTokens: z.number(),
  estimatedCostUsd: z.number(),
  tavilyQueries: z.number(),
});

export const AuditReportSchema = z.object({
  id: z.string(),
  documentTitle: z.string(),
  company: z.string(),
  filingPeriod: z.string(),
  mode: z.enum(["live", "demo"]),
  model: z.string(),
  provider: z.string(),
  createdAt: z.string(),
  executiveSummary: z.string(),
  metrics: AuditMetricsSchema,
  claims: z.array(VerifiedClaimSchema),
});

export type Region = z.infer<typeof RegionSchema>;
export type ExtractedClaim = z.infer<typeof ExtractedClaimSchema>;
export type VerificationStatus = z.infer<typeof VerificationStatusSchema>;
export type VerificationSource = z.infer<typeof VerificationSourceSchema>;
export type VerifiedClaim = z.infer<typeof VerifiedClaimSchema>;
export type AuditMetrics = z.infer<typeof AuditMetricsSchema>;
export type AuditReport = z.infer<typeof AuditReportSchema>;

export type ComposioToolkit = "github" | "slack" | "googlesheets";

export interface ComposioActionPayload {
  toolkit: ComposioToolkit;
  title: string;
  body: string;
  target: string;
  claimIds: string[];
}

export interface ComposioExecuteResult {
  ok: boolean;
  mode: "live" | "demo";
  toolkit: ComposioToolkit;
  actionName: string;
  message: string;
  externalUrl?: string;
}

export interface SampleFiling {
  id: string;
  title: string;
  company: string;
  ticker: string;
  filingPeriod: string;
  imagePath: string;
  description: string;
  demoReport: AuditReport;
}
