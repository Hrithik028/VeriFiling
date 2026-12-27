"use client";

import React, { useState } from "react";
import { X, Send, Link2, CheckCircle2, Loader2 } from "lucide-react";
import {
  AuditReport,
  ComposioExecuteResult,
  ComposioToolkit,
} from "@/lib/types";
import { buildComposioPreview } from "@/lib/composio";

interface ComposioModalProps {
  report: AuditReport;
  toolkit: ComposioToolkit;
  accessToken?: string;
  onClose: () => void;
}

const TOOLKIT_LABELS: Record<ComposioToolkit, { name: string; targetLabel: string }> = {
  github: { name: "GitHub Issue", targetLabel: "Repository (owner/repo)" },
  slack: { name: "Slack Alert", targetLabel: "Channel (e.g. #financial-audits)" },
  googlesheets: {
    name: "Google Sheets Row",
    targetLabel: "Spreadsheet ID / Tab Name (e.g. 1BxiM.../Audit_Log)",
  },
};

export function ComposioModal({
  report,
  toolkit,
  accessToken,
  onClose,
}: ComposioModalProps) {
  const initial = buildComposioPreview(report, toolkit);
  const [target, setTarget] = useState(initial.target);
  const [title, setTitle] = useState(initial.title);
  const [body, setBody] = useState(initial.body);
  const [submitting, setSubmitting] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [connectMsg, setConnectMsg] = useState<string | null>(null);
  const [result, setResult] = useState<ComposioExecuteResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const meta = TOOLKIT_LABELS[toolkit];

  async function handleConnect() {
    setConnecting(true);
    setError(null);
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (accessToken?.trim()) {
        headers["x-verifiling-token"] = accessToken.trim();
      }
      const res = await fetch("/api/composio/connect", {
        method: "POST",
        headers,
        body: JSON.stringify({ toolkit }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Connection failed");
      setConnectMsg(data.message);
      if (data.redirectUrl) {
        window.open(data.redirectUrl, "_blank", "noopener,noreferrer");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to connect.");
    } finally {
      setConnecting(false);
    }
  }

  async function handleExecute() {
    setSubmitting(true);
    setError(null);
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (accessToken?.trim()) {
        headers["x-verifiling-token"] = accessToken.trim();
      }
      const res = await fetch("/api/composio/execute", {
        method: "POST",
        headers,
        body: JSON.stringify({
          toolkit,
          title,
          body,
          target,
          claimIds: initial.claimIds,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Execution failed");
      setResult(data as ComposioExecuteResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action execution failed.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
          <div>
            <h3 className="text-sm font-semibold text-slate-100">
              Composio Action Preview — {meta.name}
            </h3>
            <p className="text-xs text-slate-400">
              Review and confirm the exact payload before pushing to your connected app.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3.5 p-5">
          <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 px-3.5 py-2.5">
            <div className="text-xs text-slate-300">
              {connectMsg || `Connect your ${toolkit} account via Composio OAuth.`}
            </div>
            <button
              type="button"
              onClick={handleConnect}
              disabled={connecting}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-100 hover:bg-slate-700"
            >
              {connecting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Link2 className="h-3.5 w-3.5 text-sky-400" />
              )}
              Authorize {toolkit}
            </button>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              {meta.targetLabel}
            </label>
            <input
              type="text"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Audit Payload (Markdown)
            </label>
            <textarea
              rows={8}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-950/40 px-3 py-2 text-xs text-rose-200">
              {error}
            </div>
          )}

          {result && (
            <div className="flex items-start gap-2 rounded-lg border border-emerald-500/40 bg-emerald-950/40 px-3 py-2.5 text-xs text-emerald-200">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <div>
                <p className="font-semibold">{result.actionName}</p>
                <p>{result.message}</p>
                {result.externalUrl && (
                  <a
                    href={result.externalUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-block text-sky-300 underline"
                  >
                    Open created item
                  </a>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-800 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handleExecute}
            disabled={submitting}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-60"
          >
            {submitting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Send className="h-3.5 w-3.5" />
            )}
            Confirm &amp; Push via Composio
          </button>
        </div>
      </div>
    </div>
  );
}
