import {
  ExtractedClaim,
  ExtractedClaimSchema,
  VerificationSource,
  VerificationStatus,
} from "./types";
import { z } from "zod";

export const NEBIUS_BASE_URL =
  process.env.NEBIUS_BASE_URL?.replace(/\/$/, "") ||
  "https://api.tokenfactory.nebius.com/v1";

export const NEBIUS_VISION_MODEL =
  process.env.NEBIUS_VISION_MODEL || "nvidia/Nemotron-3.5-Super-VL";

const INPUT_PRICE_PER_MILLION = 0.3;
const OUTPUT_PRICE_PER_MILLION = 0.9;

export interface NebiusUsage {
  promptTokens: number;
  completionTokens: number;
  estimatedCostUsd: number;
}

export interface VisionExtractionResult {
  company: string;
  filingPeriod: string;
  executiveSummary: string;
  claims: ExtractedClaim[];
  usage: NebiusUsage;
}

export function estimateNebiusCost(
  promptTokens: number,
  completionTokens: number
): number {
  const cost =
    (promptTokens / 1_000_000) * INPUT_PRICE_PER_MILLION +
    (completionTokens / 1_000_000) * OUTPUT_PRICE_PER_MILLION;
  return Number(cost.toFixed(6));
}

export function extractJsonBlock(raw: string): unknown {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  try {
    return JSON.parse(candidate);
  } catch {
    const start = candidate.indexOf("{");
    const end = candidate.lastIndexOf("}");
    if (start !== -1 && end > start) {
      return JSON.parse(candidate.slice(start, end + 1));
    }
    throw new Error("Model response did not contain valid JSON.");
  }
}

const ExtractionPayloadSchema = z.object({
  company: z.string().default("Unknown Issuer"),
  filingPeriod: z.string().default("Unspecified Period"),
  executiveSummary: z.string().default("Visual audit complete."),
  claims: z.array(ExtractedClaimSchema).min(1),
});

export async function extractClaimsWithNemotron(params: {
  imagesBase64: string[];
  documentTitle: string;
  enableThinking?: boolean;
}): Promise<VisionExtractionResult> {
  const apiKey = process.env.NEBIUS_API_KEY;
  if (!apiKey) {
    throw new Error("NEBIUS_API_KEY is not configured.");
  }

  const systemPrompt = `You are VeriFiling, an institutional financial & corporate filing visual audit engine powered by NVIDIA Nemotron 3.5 Super VL on Nebius Token Factory.
Inspect the provided filing page images carefully — including tables, bar/line charts, and footnotes.
Extract 3 to 6 high-signal auditable financial or factual claims, paying special attention to any internal contradictions between tables, charts, and footnotes.

Return ONLY valid JSON matching this exact schema:
{
  "company": "Company Name",
  "filingPeriod": "e.g. FY2025",
  "executiveSummary": "2-sentence institutional audit overview",
  "claims": [
    {
      "id": "claim-1",
      "company": "Company Name",
      "metric": "Specific metric name",
      "reportedValue": "Exact value & unit as shown",
      "period": "e.g. FY2025",
      "sourceType": "table" | "chart" | "footnote" | "narrative",
      "pageNumber": 1,
      "region": { "x": 5, "y": 25, "w": 90, "h": 12 },
      "quote": "Short exact visual/text excerpt from the page",
      "verificationQuery": "Concise web search query to verify this claim against live public filings",
      "internalConsistencyNote": "Optional note if a footnote or narrative contradicts a table/chart on the page"
    }
  ]
}
Coordinates in region (x, y, w, h) must be normalized percentages from 0 to 100 of the page image.`;

  const userContent: Array<Record<string, unknown>> = params.imagesBase64.map(
    (img) => ({
      type: "image_url",
      image_url: {
        url: img.startsWith("data:") ? img : `data:image/png;base64,${img}`,
      },
    })
  );

  userContent.push({
    type: "text",
    text: `Audit document: "${params.documentTitle}". Extract the most important auditable claims from all tables, charts, and footnotes as strict JSON.`,
  });

  const response = await fetch(`${NEBIUS_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: NEBIUS_VISION_MODEL,
      temperature: 0.6,
      top_p: 0.95,
      max_tokens: 2048,
      ...(params.enableThinking !== undefined
        ? { chat_template_kwargs: { enable_thinking: params.enableThinking } }
        : {}),
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userContent },
      ],
    }),
  });

  if (!response.ok) {
    const errBody = await response.text();
    throw new Error(
      `Nebius Token Factory error (${response.status}): ${errBody.slice(0, 300)}`
    );
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
    usage?: { prompt_tokens?: number; completion_tokens?: number };
  };

  const rawText = data.choices?.[0]?.message?.content || "";
  const parsed = ExtractionPayloadSchema.parse(extractJsonBlock(rawText));

  const promptTokens = data.usage?.prompt_tokens ?? 0;
  const completionTokens = data.usage?.completion_tokens ?? 0;

  return {
    ...parsed,
    usage: {
      promptTokens,
      completionTokens,
      estimatedCostUsd: estimateNebiusCost(promptTokens, completionTokens),
    },
  };
}

const VerificationVerdictSchema = z.object({
  status: z.enum(["VERIFIED", "DISCREPANCY", "OUTDATED", "UNVERIFIED"]),
  confidence: z.number().min(0).max(1),
  explanation: z.string(),
  liveValue: z.string().optional(),
});

export async function judgeClaimWithNemotron(params: {
  claim: ExtractedClaim;
  sources: VerificationSource[];
}): Promise<{
  status: VerificationStatus;
  confidence: number;
  explanation: string;
  liveValue?: string;
  usage: NebiusUsage;
}> {
  const apiKey = process.env.NEBIUS_API_KEY;
  if (!apiKey || params.sources.length === 0) {
    return {
      status: params.claim.internalConsistencyNote
        ? "DISCREPANCY"
        : "UNVERIFIED",
      confidence: params.claim.internalConsistencyNote ? 0.85 : 0.4,
      explanation:
        params.claim.internalConsistencyNote ||
        "No live web sources were returned to verify this claim.",
      usage: { promptTokens: 0, completionTokens: 0, estimatedCostUsd: 0 },
    };
  }

  const evidenceBlock = params.sources
    .map(
      (s, i) =>
        `[${i + 1}] ${s.title} (${s.url})\n${s.snippet.slice(0, 500)}`
    )
    .join("\n\n");

  const response = await fetch(`${NEBIUS_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: NEBIUS_VISION_MODEL,
      temperature: 0.2,
      max_tokens: 400,
      messages: [
        {
          role: "system",
          content: `You are a financial audit verifier. Compare an extracted filing claim against live web search evidence and return ONLY valid JSON:
{
  "status": "VERIFIED" | "DISCREPANCY" | "OUTDATED" | "UNVERIFIED",
  "confidence": 0.0 to 1.0,
  "explanation": "1-2 concise sentences citing the exact comparison",
  "liveValue": "Optional corroborated or updated figure from live sources"
}`,
        },
        {
          role: "user",
          content: `Claim: ${params.claim.company} — ${params.claim.metric} = ${params.claim.reportedValue} (${params.claim.period})
Quote: ${params.claim.quote}
Internal consistency note: ${params.claim.internalConsistencyNote || "None"}

Live Tavily Evidence:
${evidenceBlock}`,
        },
      ],
    }),
  });

  if (!response.ok) {
    return {
      status: "UNVERIFIED",
      confidence: 0.5,
      explanation: "Live verification synthesis unavailable; see cited sources.",
      usage: { promptTokens: 0, completionTokens: 0, estimatedCostUsd: 0 },
    };
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
    usage?: { prompt_tokens?: number; completion_tokens?: number };
  };

  const promptTokens = data.usage?.prompt_tokens ?? 0;
  const completionTokens = data.usage?.completion_tokens ?? 0;

  try {
    const verdict = VerificationVerdictSchema.parse(
      extractJsonBlock(data.choices?.[0]?.message?.content || "")
    );
    return {
      ...verdict,
      usage: {
        promptTokens,
        completionTokens,
        estimatedCostUsd: estimateNebiusCost(promptTokens, completionTokens),
      },
    };
  } catch {
    return {
      status: "UNVERIFIED",
      confidence: 0.5,
      explanation: "Could not parse structured verdict; inspect cited sources.",
      usage: {
        promptTokens,
        completionTokens,
        estimatedCostUsd: estimateNebiusCost(promptTokens, completionTokens),
      },
    };
  }
}
