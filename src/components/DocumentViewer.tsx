"use client";

import React from "react";
import { VerifiedClaim, VerificationStatus } from "@/lib/types";

interface DocumentViewerProps {
  pages: string[];
  activePage: number;
  onChangePage: (page: number) => void;
  claims: VerifiedClaim[];
  selectedClaimId: string | null;
  onSelectClaim: (claimId: string) => void;
  documentTitle: string;
}

const REGION_STYLES: Record<VerificationStatus, string> = {
  VERIFIED: "border-emerald-500 bg-emerald-500/10 hover:bg-emerald-500/20",
  DISCREPANCY: "border-rose-500 bg-rose-500/15 hover:bg-rose-500/25",
  OUTDATED: "border-amber-500 bg-amber-500/15 hover:bg-amber-500/25",
  UNVERIFIED: "border-slate-400 bg-slate-400/10 hover:bg-slate-400/20",
};

const TAG_STYLES: Record<VerificationStatus, string> = {
  VERIFIED: "bg-emerald-600 text-white",
  DISCREPANCY: "bg-rose-600 text-white",
  OUTDATED: "bg-amber-600 text-slate-950",
  UNVERIFIED: "bg-slate-600 text-white",
};

export function DocumentViewer({
  pages,
  activePage,
  onChangePage,
  claims,
  selectedClaimId,
  onSelectClaim,
  documentTitle,
}: DocumentViewerProps) {
  const currentImage = pages[activePage - 1];
  const pageClaims = claims.filter((c) => c.pageNumber === activePage);

  return (
    <div className="flex h-full flex-col rounded-2xl border border-slate-800 bg-slate-900/50 overflow-hidden">
      <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2.5">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-100">
            {documentTitle}
          </p>
          <p className="text-[11px] text-slate-400">
            Click highlighted regions to inspect Nemotron visual citations
          </p>
        </div>
        {pages.length > 1 && (
          <div className="flex items-center gap-1.5">
            {pages.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onChangePage(idx + 1)}
                className={`rounded-md px-2 py-1 text-xs font-medium ${
                  activePage === idx + 1
                    ? "bg-emerald-500 text-slate-950"
                    : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                }`}
              >
                P{idx + 1}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex-1 overflow-auto bg-slate-950/70 p-4">
        {currentImage ? (
          <div className="relative mx-auto w-full max-w-[760px] rounded-lg border border-slate-800 bg-white shadow-xl overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={currentImage}
              alt={`${documentTitle} page ${activePage}`}
              className="block h-auto w-full select-none"
            />
            {pageClaims.map((claim, idx) => {
              const isSelected = selectedClaimId === claim.id;
              return (
                <button
                  key={claim.id}
                  type="button"
                  onClick={() => onSelectClaim(claim.id)}
                  style={{
                    left: `${claim.region.x}%`,
                    top: `${claim.region.y}%`,
                    width: `${claim.region.w}%`,
                    height: `${claim.region.h}%`,
                  }}
                  title={`${claim.status}: ${claim.metric}`}
                  className={`absolute rounded border-2 transition ${
                    REGION_STYLES[claim.status]
                  } ${
                    isSelected
                      ? "ring-2 ring-white ring-offset-1 ring-offset-slate-950 z-20"
                      : "z-10"
                  }`}
                >
                  <span
                    className={`absolute -top-5 left-0 rounded px-1.5 py-0.5 text-[10px] font-bold shadow ${
                      TAG_STYLES[claim.status]
                    }`}
                  >
                    #{idx + 1} {claim.status}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex h-96 items-center justify-center text-sm text-slate-500">
            Select a sample SEC filing or upload a PDF/image to inspect.
          </div>
        )}
      </div>
    </div>
  );
}
