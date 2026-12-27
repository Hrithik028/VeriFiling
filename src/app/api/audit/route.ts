import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  extractClaimsWithNemotron,
  judgeClaimWithNemotron,
  NEBIUS_VISION_MODEL,
} from "@/lib/nebius";
import { searchWithTavily } from "@/lib/tavily";
import { getSampleById } from "@/lib/samples";
import { guardLiveRequest } from "@/lib/guard";
import { AuditReport, VerifiedClaim } from "@/lib/types";

const AuditRequestSchema = z.object({
  documentTitle: z.string().min(1).max(200),
  imagesBase64: z.array(z.string().min(20)).max(6).default([]),
  sampleId: z.string().optional(),
  enableThinking: z.boolean().optional(),
  forceDemo: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  const startedAt = Date.now();
  try {
    const body = AuditRequestSchema.parse(await req.json());
    const hasNebius = Boolean(process.env.NEBIUS_API_KEY);
    const hasTavily = Boolean(process.env.TAVILY_API_KEY);

    if (!hasNebius || body.forceDemo) {
      if (body.sampleId) {
        const sample = getSampleById(body.sampleId);
        if (sample) {
          return NextResponse.json({
            report: {
              ...sample.demoReport,
              createdAt: new Date().toISOString(),
            },
          });
        }
      }

      const fallbackReport: AuditReport = {
        id: `demo-upload-${Date.now()}`,
        documentTitle: body.documentTitle,
        company: "Uploaded Filing (Demo Mode)",
        filingPeriod: "Pending Live API Key",
        mode: "demo",
        model: NEBIUS_VISION_MODEL,
        provider: "Nebius Token Factory",
        createdAt: new Date().toISOString(),
        executiveSummary:
          "Document pages rendered cleanly in browser. Add NEBIUS_API_KEY and TAVILY_API_KEY to .env.local to run live visual extraction with NVIDIA Nemotron 3.5 Super VL and real-time Tavily web verification.",
        metrics: {
          latencyMs: Date.now() - startedAt,
          promptTokens: 0,
          completionTokens: 0,
          estimatedCostUsd: 0,
          tavilyQueries: 0,
        },
        claims: [
          {
            id: "demo-1",
            company: "Uploaded Filing",
            metric: "Live Vision Audit Ready",
            reportedValue: `${body.imagesBase64.length || 1} page(s) rendered`,
            period: "Current",
            sourceType: "table",
            pageNumber: 1,
            region: { x: 8, y: 18, w: 84, h: 20 },
            quote:
              "Pages converted to PNG client-side and ready for Nebius Token Factory inference.",
            verificationQuery: body.documentTitle,
            status: "UNVERIFIED",
            confidence: 0.5,
            explanation:
              "Running in Demo Mode because NEBIUS_API_KEY is not configured. Select one of the bundled SEC samples to inspect a full multi-claim audit, or add your Nebius & Tavily keys for live custom audits.",
            sources: [],
          },
        ],
      };

      return NextResponse.json({ report: fallbackReport });
    }

    const guard = guardLiveRequest(req, "audit");
    if (!guard.ok) {
      return NextResponse.json(
        { error: guard.error },
        {
          status: guard.status,
          headers: guard.retryAfterSec
            ? { "Retry-After": String(guard.retryAfterSec) }
            : undefined,
        }
      );
    }

    if (body.imagesBase64.length === 0) {
      return NextResponse.json(
        { error: "At least one rendered page image is required for live audit." },
        { status: 400 }
      );
    }

    const extraction = await extractClaimsWithNemotron({
      imagesBase64: body.imagesBase64,
      documentTitle: body.documentTitle,
      enableThinking: body.enableThinking,
    });

    let totalPrompt = extraction.usage.promptTokens;
    let totalCompletion = extraction.usage.completionTokens;
    let totalCost = extraction.usage.estimatedCostUsd;
    let tavilyQueries = 0;

    const verifiedClaims: VerifiedClaim[] = await Promise.all(
      extraction.claims.map(async (claim) => {
        const sources = hasTavily
          ? await searchWithTavily(claim.verificationQuery, 3).catch(() => [])
          : [];
        if (hasTavily) tavilyQueries += 1;

        const verdict = await judgeClaimWithNemotron({ claim, sources });
        totalPrompt += verdict.usage.promptTokens;
        totalCompletion += verdict.usage.completionTokens;
        totalCost += verdict.usage.estimatedCostUsd;

        return {
          ...claim,
          status: verdict.status,
          confidence: verdict.confidence,
          explanation: verdict.explanation,
          liveValue: verdict.liveValue,
          sources,
        };
      })
    );

    const report: AuditReport = {
      id: `audit-${Date.now()}`,
      documentTitle: body.documentTitle,
      company: extraction.company,
      filingPeriod: extraction.filingPeriod,
      mode: "live",
      model: NEBIUS_VISION_MODEL,
      provider: "Nebius Token Factory",
      createdAt: new Date().toISOString(),
      executiveSummary: extraction.executiveSummary,
      metrics: {
        latencyMs: Date.now() - startedAt,
        promptTokens: totalPrompt,
        completionTokens: totalCompletion,
        estimatedCostUsd: Number(totalCost.toFixed(6)),
        tavilyQueries,
      },
      claims: verifiedClaims,
    };

    return NextResponse.json({ report });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to run visual audit.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
