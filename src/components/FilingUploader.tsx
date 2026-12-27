"use client";

import React, { useRef, useState } from "react";
import { FileText, Upload, Sparkles, Loader2 } from "lucide-react";
import { SampleFiling } from "@/lib/types";

interface FilingUploaderProps {
  samples: SampleFiling[];
  selectedSampleId: string | null;
  onSelectSample: (sample: SampleFiling) => void;
  onUploadPages: (title: string, pages: string[]) => void;
  isAuditing: boolean;
}

async function renderPdfToPngDataUrls(file: File, maxPages = 3): Promise<string[]> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjs.getDocument({ data: buffer });
  const pdf = await loadingTask.promise;
  try {
    const pageCount = Math.min(pdf.numPages, maxPages);
    const urls: string[] = [];

    for (let i = 1; i <= pageCount; i += 1) {
      const page = await pdf.getPage(i);
      const viewport = page.getViewport({ scale: 1.5 });
      const canvas = document.createElement("canvas");
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) continue;
      await page.render({ canvas, canvasContext: ctx, viewport }).promise;
      urls.push(canvas.toDataURL("image/jpeg", 0.85));
    }
    return urls;
  } finally {
    await pdf.destroy();
  }
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Failed to read image file."));
    reader.readAsDataURL(file);
  });
}

export function FilingUploader({
  samples,
  selectedSampleId,
  onSelectSample,
  onUploadPages,
  isAuditing,
}: FilingUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [rendering, setRendering] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    const file = files[0];
    setUploadError(null);
    setRendering(true);
    try {
      if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
        const rendered = await renderPdfToPngDataUrls(file, 3);
        if (rendered.length === 0) {
          throw new Error("Could not render any pages from this PDF.");
        }
        onUploadPages(file.name, rendered);
      } else if (file.type.startsWith("image/")) {
        const dataUrl = await fileToDataUrl(file);
        onUploadPages(file.name, [dataUrl]);
      } else {
        throw new Error("Please upload a PDF, PNG, or JPG filing document.");
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Failed to load file.");
    } finally {
      setRendering(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Bundled SEC EDGAR Samples
          </h2>
          <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
            Public Domain
          </span>
        </div>
        <div className="space-y-2">
          {samples.map((sample) => {
            const active = selectedSampleId === sample.id;
            return (
              <button
                key={sample.id}
                type="button"
                disabled={isAuditing}
                onClick={() => onSelectSample(sample)}
                className={`w-full rounded-xl border p-3 text-left transition ${
                  active
                    ? "border-emerald-500/70 bg-emerald-950/30 shadow-sm"
                    : "border-slate-800 bg-slate-900/60 hover:border-slate-700 hover:bg-slate-900"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-100">
                    <FileText className="h-4 w-4 text-emerald-400" />
                    {sample.ticker}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {sample.filingPeriod.split(" ")[0]}
                  </span>
                </div>
                <p className="mt-1 text-xs font-medium text-slate-200 line-clamp-1">
                  {sample.company}
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-400 line-clamp-2">
                  {sample.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
          Upload Custom Filing
        </h2>
        <button
          type="button"
          disabled={rendering || isAuditing}
          onClick={() => inputRef.current?.click()}
          className="flex w-full flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 bg-slate-900/40 px-4 py-6 text-center transition hover:border-emerald-500/60 hover:bg-slate-900/80"
        >
          {rendering ? (
            <>
              <Loader2 className="h-6 w-6 animate-spin text-emerald-400" />
              <p className="mt-2 text-xs font-medium text-slate-200">
                Rendering PDF pages client-side...
              </p>
            </>
          ) : (
            <>
              <Upload className="h-6 w-6 text-slate-400" />
              <p className="mt-2 text-xs font-medium text-slate-200">
                Drop PDF, PNG, or JPG filing
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                Up to 3 pages rendered in-browser via PDF.js
              </p>
            </>
          )}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
        {uploadError && (
          <p className="mt-2 text-xs text-rose-400">{uploadError}</p>
        )}
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-3 text-[11px] leading-relaxed text-slate-400">
        <div className="mb-1 flex items-center gap-1.5 font-semibold text-slate-200">
          <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
          How VeriFiling Works
        </div>
        <ol className="list-decimal space-y-1 pl-4">
          <li>
            <strong>Nemotron 3.5 Super VL</strong> on Nebius Token Factory reads
            tables, charts, and footnotes.
          </li>
          <li>
            <strong>Tavily</strong> live-verifies claims against public filings
            &amp; current releases.
          </li>
          <li>
            <strong>Composio</strong> pushes previewed discrepancies to GitHub,
            Slack, or Sheets.
          </li>
        </ol>
      </div>
    </div>
  );
}
