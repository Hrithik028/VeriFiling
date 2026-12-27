import { describe, expect, it } from "vitest";
import { estimateNebiusCost, extractJsonBlock } from "@/lib/nebius";
import {
  buildComposioPreview,
  formatSheetsRange,
  parseSheetsTarget,
  TOOLKIT_ACTION_MAP,
} from "@/lib/composio";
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
});
