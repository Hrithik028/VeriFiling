"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ShieldCheck,
  Play,
  Loader2,
  GitBranch,
  MessageSquare,
  Sheet,
  Cpu,
  Globe,
  Plug,
} from "lucide-react";
import { SAMPLE_FILINGS } from "@/lib/samples";
import {
  AuditReport,
  ComposioToolkit,
  SampleFiling,
  VerificationStatus,
} from "@/lib/types";
import { FilingUploader } from "@/components/FilingUploader";
import { DocumentViewer } from "@/components/DocumentViewer";
import { ClaimCard } from "@/components/ClaimCard";
import { ComposioModal } from "@/components/ComposioModal";

interface HealthStatus {
  mode: "live" | "demo";
  model: string;
  accessTokenRequired?: boolean;
  integrations: {
    nebius: boolean;
    tavily: boolean;
    composio: boolean;
  };
}

const MAX_AUDIT_PAYLOAD_BYTES = 3_500_000;

async function compressImageForAudit(url: string): Promise<string> {
  const img = new Image();
  img.crossOrigin = "anonymous";
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("Failed to load filing image."));
    img.src = url;
  });

  const maxWidth = 1400;
  const scale = img.naturalWidth > maxWidth ? maxWidth / img.naturalWidth : 1;
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) return url;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.82);
}

export default function VeriFilingWorkspace() {
  const defaultSample = SAMPLE_FILINGS[0];

  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [selectedSampleId, setSelectedSampleId] = useState<string | null>(
    defaultSample.id
  );
  const [documentTitle, setDocumentTitle] = useState<string>(
    defaultSample.title
  );
  const [pages, setPages] = useState<string[]>([defaultSample.imagePath]);
  const [activePage, setActivePage] = useState<number>(1);
  const [report, setReport] = useState<AuditReport | null>(
    defaultSample.demoReport
  );
  const [selectedClaimId, setSelectedClaimId] = useState<string | null>(
    defaultSample.demoReport.claims[2]?.id ||
      defaultSample.demoReport.claims[0]?.id ||
      null
  );
  const [filter, setFilter] = useState<"ALL" | "FLAGGED" | "VERIFIED">("ALL");
  const [enableThinking, setEnableThinking] = useState<boolean>(true);
  const [isAuditing, setIsAuditing] = useState<boolean>(false);
  const [auditError, setAuditError] = useState<string | null>(null);
  const [composioToolkit, setComposioToolkit] =
    useState<ComposioToolkit | null>(null);
  const [accessToken, setAccessToken] = useState<string>("");

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((d: HealthStatus) => setHealth(d))
      .catch(() => null);
  }, []);

  function handleSelectSample(sample: SampleFiling) {
    setSelectedSampleId(sample.id);
    setDocumentTitle(sample.title);
    setPages([sample.imagePath]);
    setActivePage(1);
    setReport(sample.demoReport);
    const flagged = sample.demoReport.claims.find(
      (c) => c.status === "DISCREPANCY" || c.status === "OUTDATED"
    );
    setSelectedClaimId(flagged?.id || sample.demoReport.claims[0]?.id || null);
    setAuditError(null);
  }

  function handleUploadPages(title: string, uploadedPages: string[]) {
    setSelectedSampleId(null);
    setDocumentTitle(title);
    setPages(uploadedPages);
    setActivePage(1);
    setReport(null);
    setSelectedClaimId(null);
    setAuditError(null);
  }

  async function handleRunAudit() {
    setIsAuditing(true);
    setAuditError(null);
    try {
      const imagesBase64 = await Promise.all(
        pages.map((p) => compressImageForAudit(p))
      );
      const totalPayloadBytes = imagesBase64.reduce(
        (sum, img) => sum + img.length,
        0
      );
      if (totalPayloadBytes > MAX_AUDIT_PAYLOAD_BYTES) {
        throw new Error(
          "Rendered filing pages exceed the 3.5 MB request limit. Please upload fewer or smaller pages."
        );
      }
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (accessToken.trim()) {
        headers["x-verifiling-token"] = accessToken.trim();
      }
      const res = await fetch("/api/audit", {
        method: "POST",
        headers,
        body: JSON.stringify({
          documentTitle,
          imagesBase64,
          sampleId: selectedSampleId || undefined,
          enableThinking,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Audit failed.");
      const nextReport = data.report as AuditReport;
      setReport(nextReport);
      setSelectedClaimId(nextReport.claims[0]?.id || null);
    } catch (err) {
      setAuditError(
        err instanceof Error ? err.message : "Failed to run visual audit."
      );
    } finally {
      setIsAuditing(false);
    }
  }

  const counts = useMemo(() => {
    const claims = report?.claims || [];
    const byStatus = (s: VerificationStatus) =>
      claims.filter((c) => c.status === s).length;
    return {
      total: claims.length,
      verified: byStatus("VERIFIED"),
      discrepancy: byStatus("DISCREPANCY"),
      outdated: byStatus("OUTDATED"),
    };
  }, [report]);

  const filteredClaims = useMemo(() => {
    const claims = report?.claims || [];
    if (filter === "VERIFIED") {
      return claims.filter((c) => c.status === "VERIFIED");
    }
    if (filter === "FLAGGED") {
      return claims.filter(
        (c) => c.status === "DISCREPANCY" || c.status === "OUTDATED"
      );
    }
    return claims;
  }, [report, filter]);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 ring-1 ring-emerald-500/40">
              <ShieldCheck className="h-5 w-5 text-emerald-400" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-slate-100">
                VeriFiling
              </h1>
              <p className="text-[11px] text-slate-400">
                Multimodal Financial &amp; Corporate Filing Visual Audit Agent
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-800 bg-slate-900 px-2.5 py-1 text-slate-300">
              <Cpu className="h-3.5 w-3.5 text-emerald-400" />
              Nebius Token Factory ·{" "}
              <strong className="text-slate-100">Nemotron 3.5 Super VL</strong>
              <span
                className={`ml-1 h-2 w-2 rounded-full ${
                  health?.integrations.nebius ? "bg-emerald-400" : "bg-amber-400"
                }`}
              />
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-800 bg-slate-900 px-2.5 py-1 text-slate-300">
              <Globe className="h-3.5 w-3.5 text-sky-400" />
              Tavily
              <span
                className={`h-2 w-2 rounded-full ${
                  health?.integrations.tavily ? "bg-emerald-400" : "bg-amber-400"
                }`}
              />
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-800 bg-slate-900 px-2.5 py-1 text-slate-300">
              <Plug className="h-3.5 w-3.5 text-violet-400" />
              Composio
              <span
                className={`h-2 w-2 rounded-full ${
                  health?.integrations.composio
                    ? "bg-emerald-400"
                    : "bg-amber-400"
                }`}
              />
            </span>
            <span className="rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-1 font-medium text-slate-200">
              {health?.mode === "live" ? "Live API Mode" : "Interactive Demo Mode"}
            </span>
            {health?.accessTokenRequired && (
              <input
                type="password"
                value={accessToken}
                onChange={(e) => setAccessToken(e.target.value)}
                placeholder="Live access token"
                aria-label="Live access token"
                className="w-36 rounded-full border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-[1600px] flex-1 grid-cols-1 gap-4 p-4 lg:grid-cols-12">
        <aside className="space-y-4 lg:col-span-3">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-4">
            <FilingUploader
              samples={SAMPLE_FILINGS}
              selectedSampleId={selectedSampleId}
              onSelectSample={handleSelectSample}
              onUploadPages={handleUploadPages}
              isAuditing={isAuditing}
            />

            <div className="mt-4 space-y-3 border-t border-slate-800 pt-4">
              <label className="flex cursor-pointer items-center justify-between text-xs text-slate-300">
                <span>Nemotron Reasoning Mode</span>
                <input
                  type="checkbox"
                  checked={enableThinking}
                  onChange={(e) => setEnableThinking(e.target.checked)}
                  className="h-4 w-4 accent-emerald-500"
                />
              </label>

              <button
                type="button"
                disabled={isAuditing || pages.length === 0}
                onClick={handleRunAudit}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-60"
              >
                {isAuditing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Auditing with Nemotron VL...
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 fill-current" />
                    Run Visual Audit
                  </>
                )}
              </button>

              {auditError && (
                <p className="rounded-lg border border-rose-500/40 bg-rose-950/40 p-2 text-xs text-rose-200">
                  {auditError}
                </p>
              )}
            </div>
          </div>
        </aside>

        <section className="lg:col-span-5">
          <DocumentViewer
            pages={pages}
            activePage={activePage}
            onChangePage={setActivePage}
            claims={report?.claims || []}
            selectedClaimId={selectedClaimId}
            onSelectClaim={(id) => setSelectedClaimId(id)}
            documentTitle={documentTitle}
          />
        </section>

        <section className="flex flex-col gap-4 lg:col-span-4">
          {report ? (
            <>
              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-100">
                      Audit Findings — {report.company}
                    </h2>
                    <p className="text-[11px] text-slate-400">
                      {report.filingPeriod} · {report.model} ({report.mode})
                    </p>
                  </div>
                  <span className="rounded-md bg-slate-800 px-2 py-1 text-[11px] font-mono text-slate-300">
                    ${report.metrics.estimatedCostUsd.toFixed(4)} ·{" "}
                    {(report.metrics.latencyMs / 1000).toFixed(1)}s
                  </span>
                </div>

                <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
                  {report.executiveSummary}
                </p>

                <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/30 p-2">
                    <div className="text-lg font-bold text-emerald-300">
                      {counts.verified}
                    </div>
                    <div className="text-[10px] uppercase text-emerald-200/80">
                      Verified
                    </div>
                  </div>
                  <div className="rounded-lg border border-rose-500/30 bg-rose-950/30 p-2">
                    <div className="text-lg font-bold text-rose-300">
                      {counts.discrepancy}
                    </div>
                    <div className="text-[10px] uppercase text-rose-200/80">
                      Discrepancies
                    </div>
                  </div>
                  <div className="rounded-lg border border-amber-500/30 bg-amber-950/30 p-2">
                    <div className="text-lg font-bold text-amber-300">
                      {counts.outdated}
                    </div>
                    <div className="text-[10px] uppercase text-amber-200/80">
                      Outdated
                    </div>
                  </div>
                </div>

                <div className="mt-3 border-t border-slate-800 pt-3">
                  <span className="mb-2 block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Push Findings via Composio
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setComposioToolkit("github")}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-2 text-xs font-medium text-slate-100 hover:border-emerald-500/50 hover:bg-slate-700"
                    >
                      <GitBranch className="h-3.5 w-3.5 text-emerald-400" />
                      GitHub
                    </button>
                    <button
                      type="button"
                      onClick={() => setComposioToolkit("slack")}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-2 text-xs font-medium text-slate-100 hover:border-sky-500/50 hover:bg-slate-700"
                    >
                      <MessageSquare className="h-3.5 w-3.5 text-sky-400" />
                      Slack
                    </button>
                    <button
                      type="button"
                      onClick={() => setComposioToolkit("googlesheets")}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-2 text-xs font-medium text-slate-100 hover:border-violet-500/50 hover:bg-slate-700"
                    >
                      <Sheet className="h-3.5 w-3.5 text-violet-400" />
                      Sheets
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {(["ALL", "FLAGGED", "VERIFIED"] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setFilter(tab)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                      filter === tab
                        ? "bg-slate-100 text-slate-950"
                        : "bg-slate-900 text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {tab === "ALL"
                      ? `All (${counts.total})`
                      : tab === "FLAGGED"
                        ? `Flagged (${counts.discrepancy + counts.outdated})`
                        : `Verified (${counts.verified})`}
                  </button>
                ))}
              </div>

              <div className="space-y-3 overflow-auto pr-1">
                {filteredClaims.map((claim) => {
                  const pageClaimIdx = report.claims
                    .filter((c) => c.pageNumber === claim.pageNumber)
                    .findIndex((c) => c.id === claim.id);
                  return (
                    <ClaimCard
                      key={claim.id}
                      claim={claim}
                      index={pageClaimIdx >= 0 ? pageClaimIdx : 0}
                      selected={selectedClaimId === claim.id}
                      onSelect={() => {
                        setSelectedClaimId(claim.id);
                        setActivePage(claim.pageNumber);
                      }}
                    />
                  );
                })}
              </div>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-800 bg-slate-900/30 p-8 text-center">
              <ShieldCheck className="h-10 w-10 text-slate-600" />
              <p className="mt-3 text-sm font-medium text-slate-300">
                Ready to Audit
              </p>
              <p className="mt-1 max-w-xs text-xs text-slate-500">
                Click <strong>Run Visual Audit</strong> to extract tables,
                charts, and footnotes with NVIDIA Nemotron 3.5 Super VL and
                cross-check claims live via Tavily.
              </p>
            </div>
          )}
        </section>
      </main>

      {composioToolkit && report && (
        <ComposioModal
          report={report}
          toolkit={composioToolkit}
          accessToken={accessToken}
          onClose={() => setComposioToolkit(null)}
        />
      )}
    </div>
  );
}
