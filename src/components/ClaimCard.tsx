"use client";

import React from "react";
import {
  CheckCircle2,
  AlertTriangle,
  Clock,
  HelpCircle,
  ExternalLink,
  BarChart3,
  Table2,
  FileWarning,
  AlignLeft,
} from "lucide-react";
import { VerifiedClaim, VerificationStatus } from "@/lib/types";

interface ClaimCardProps {
  claim: VerifiedClaim;
  index: number;
  selected: boolean;
  onSelect: () => void;
}

const STATUS_META: Record<
  VerificationStatus,
  {
    label: string;
    badgeClass: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  VERIFIED: {
    label: "Verified",
    badgeClass: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
    icon: CheckCircle2,
  },
  DISCREPANCY: {
    label: "Discrepancy",
    badgeClass: "border-rose-500/40 bg-rose-500/15 text-rose-300",
    icon: AlertTriangle,
  },
  OUTDATED: {
    label: "Outdated",
    badgeClass: "border-amber-500/40 bg-amber-500/15 text-amber-300",
    icon: Clock,
  },
  UNVERIFIED: {
    label: "Unverified",
    badgeClass: "border-slate-600 bg-slate-800 text-slate-300",
    icon: HelpCircle,
  },
};

const SOURCE_ICON = {
  chart: BarChart3,
  table: Table2,
  footnote: FileWarning,
  narrative: AlignLeft,
};

export function ClaimCard({
  claim,
  index,
  selected,
  onSelect,
}: ClaimCardProps) {
  const meta = STATUS_META[claim.status];
  const StatusIcon = meta.icon;
  const SourceIcon = SOURCE_ICON[claim.sourceType];

  return (
    <div
      onClick={onSelect}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") onSelect();
      }}
      className={`cursor-pointer rounded-xl border p-3.5 transition ${
        selected
          ? "border-emerald-500 bg-slate-900 shadow-lg shadow-emerald-950/30"
          : "border-slate-800 bg-slate-900/60 hover:border-slate-700"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-slate-300">
            #{index + 1}
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
          >
            <StatusIcon className="h-3 w-3" />
            {meta.label}
          </span>
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
          <SourceIcon className="h-3 w-3" />
          P{claim.pageNumber} · {claim.sourceType}
        </span>
      </div>

      <h3 className="mt-2 text-sm font-semibold text-slate-100">
        {claim.metric}
      </h3>

      <div className="mt-2 grid grid-cols-2 gap-2 rounded-lg bg-slate-950/70 p-2 text-xs">
        <div>
          <span className="block text-[10px] uppercase text-slate-500">
            Reported in Filing
          </span>
          <span className="font-semibold text-slate-100">
            {claim.reportedValue}
          </span>
        </div>
        <div>
          <span className="block text-[10px] uppercase text-slate-500">
            Live Tavily Check
          </span>
          <span className="font-semibold text-slate-200">
            {claim.liveValue || "See sources"}
          </span>
        </div>
      </div>

      <p className="mt-2 text-xs leading-relaxed text-slate-300">
        {claim.explanation}
      </p>

      {claim.internalConsistencyNote && (
        <div className="mt-2 rounded-lg border border-rose-500/30 bg-rose-950/30 px-2.5 py-1.5 text-[11px] text-rose-200">
          <strong>Visual Conflict:</strong> {claim.internalConsistencyNote}
        </div>
      )}

      <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-400">
        <span>Confidence: {Math.round(claim.confidence * 100)}%</span>
        <span>{claim.period}</span>
      </div>

      {claim.sources.length > 0 && (
        <div className="mt-2.5 space-y-1 border-t border-slate-800 pt-2">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Tavily Citations
          </span>
          {claim.sources.slice(0, 2).map((src, i) => (
            <a
              key={i}
              href={src.url}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="flex items-center gap-1 text-[11px] text-sky-400 hover:text-sky-300 hover:underline truncate"
            >
              <ExternalLink className="h-3 w-3 shrink-0" />
              <span className="truncate">{src.title}</span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
