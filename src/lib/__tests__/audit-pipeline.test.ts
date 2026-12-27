import { describe, expect, it } from "vitest";
import { estimateNebiusCost, extractJsonBlock } from "@/lib/nebius";
import {
  buildComposioPreview,
  formatSheetsRange,
  parseSheetsTarget,
  TOOLKIT_ACTION_MAP,
} from "@/lib/composio";
import {
  checkRateLimit,
  resetRateLimitBuckets,
  verifyAccessToken,
} from "@/lib/guard";
import { SAMPLE_FILINGS } from "@/lib/samples";
import { AuditReportSchema } from "@/lib/types";

describe("VeriFiling audit pipeline utilities", () => {
  it("parses JSON inside markdown code fences", () => {
    const raw = '```json\n{"company":"NVIDIA","ok":true}\n```';
    expect(extractJsonBlock(raw)).toEqual({ company: "NVIDIA", ok: true });
  });

  it("calculates Nebius Token Factory pricing accurately", () => {
    expect(estimateNebiusCost(1_000_000, 1_000_000)).toBe(1.2);
    expect(estimateNebiusCost(2_000, 500)).toBe(0.00105);
  });

  it("validates all bundled SEC sample demo reports against AuditReportSchema", () => {
    for (const sample of SAMPLE_FILINGS) {
      const parsed = AuditReportSchema.parse(sample.demoReport);
      expect(parsed.claims.length).toBeGreaterThan(0);
      expect(parsed.model).toBe("nvidia/Nemotron-3.5-Super-VL");
    }
  });

  it("builds a Composio GitHub Issue preview focusing on flagged discrepancies", () => {
    const nvda = SAMPLE_FILINGS[0].demoReport;
    const preview = buildComposioPreview(nvda, "github");
    expect(preview.toolkit).toBe("github");
    expect(preview.title).toContain("NVIDIA Corporation");
    expect(preview.title).toContain("1 flagged finding");
    expect(preview.body).toContain("DISCREPANCY");
    expect(preview.claimIds).toEqual(["nvda-3"]);
  });

  it("parses Google Sheets spreadsheet ID, tab name, and strict append range", () => {
    expect(parseSheetsTarget("1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs/Audit_Log")).toEqual({
      spreadsheetId: "1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs",
      sheetName: "Audit_Log",
    });
    expect(parseSheetsTarget("1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs")).toEqual({
      spreadsheetId: "1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs",
      sheetName: "Sheet1",
    });
    expect(TOOLKIT_ACTION_MAP.googlesheets).toBe(
      "GOOGLESHEETS_SPREADSHEETS_VALUES_APPEND"
    );
    expect(formatSheetsRange("Audit_Log")).toBe("Audit_Log!A:C");
    expect(formatSheetsRange("Q4 Audit's Log")).toBe("'Q4 Audit''s Log'!A:C");
  });

  it("enforces optional access token gate when configured", () => {
    const emptyHeaders = new Headers();
    expect(verifyAccessToken(emptyHeaders, undefined)).toEqual({ ok: true });
    expect(verifyAccessToken(emptyHeaders, "secret-123").ok).toBe(false);

    const wrongHeaders = new Headers({ "x-verifiling-token": "wrong" });
    expect(verifyAccessToken(wrongHeaders, "secret-123").ok).toBe(false);

    const directHeaders = new Headers({ "x-verifiling-token": "secret-123" });
    expect(verifyAccessToken(directHeaders, "secret-123")).toEqual({ ok: true });

    const bearerHeaders = new Headers({ Authorization: "Bearer secret-123" });
    expect(verifyAccessToken(bearerHeaders, "secret-123")).toEqual({ ok: true });
  });

  it("enforces per-client sliding-window rate limits", () => {
    resetRateLimitBuckets();
    const base = 1_700_000_000_000;
    expect(
      checkRateLimit({
        scope: "audit",
        clientId: "203.0.113.10",
        limit: 2,
        windowMs: 60_000,
        now: base,
      })
    ).toEqual({ ok: true, remaining: 1 });
    expect(
      checkRateLimit({
        scope: "audit",
        clientId: "203.0.113.10",
        limit: 2,
        windowMs: 60_000,
        now: base + 1_000,
      })
    ).toEqual({ ok: true, remaining: 0 });

    const blocked = checkRateLimit({
      scope: "audit",
      clientId: "203.0.113.10",
      limit: 2,
      windowMs: 60_000,
      now: base + 2_000,
    });
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) {
      expect(blocked.status).toBe(429);
      expect(blocked.retryAfterSec).toBe(58);
    }

    expect(
      checkRateLimit({
        scope: "audit",
        clientId: "203.0.113.10",
        limit: 2,
        windowMs: 60_000,
        now: base + 61_000,
      })
    ).toEqual({ ok: true, remaining: 1 });
  });
});
