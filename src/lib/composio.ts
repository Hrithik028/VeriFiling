import {
  AuditReport,
  ComposioActionPayload,
  ComposioExecuteResult,
  ComposioToolkit,
  VerifiedClaim,
} from "./types";

const COMPOSIO_API_BASE = "https://backend.composio.dev/api/v3";

export const TOOLKIT_ACTION_MAP: Record<ComposioToolkit, string> = {
  github: "GITHUB_CREATE_AN_ISSUE",
  slack: "SLACK_SENDS_A_MESSAGE_TO_A_SLACK_CHANNEL",
  googlesheets: "GOOGLESHEETS_BATCH_UPDATE",
};

export function buildComposioPreview(
  report: AuditReport,
  toolkit: ComposioToolkit,
  selectedClaims?: VerifiedClaim[]
): ComposioActionPayload {
  const claims =
    selectedClaims && selectedClaims.length > 0
      ? selectedClaims
      : report.claims.filter(
          (c) => c.status === "DISCREPANCY" || c.status === "OUTDATED"
        );
  const effectiveClaims = claims.length > 0 ? claims : report.claims;

  const flaggedCount = effectiveClaims.filter(
    (c) => c.status === "DISCREPANCY" || c.status === "OUTDATED"
  ).length;

  const title = `[VeriFiling Audit] ${report.company} (${report.filingPeriod}) — ${flaggedCount} flagged finding${flaggedCount === 1 ? "" : "s"}`;

  const lines = [
    `## VeriFiling Visual Audit Report`,
    `**Document:** ${report.documentTitle}`,
    `**Model:** \`${report.model}\` via Nebius Token Factory`,
    `**Summary:** ${report.executiveSummary}`,
    "",
    `### Audited Claims (${effectiveClaims.length})`,
    ...effectiveClaims.map((c) => {
      const cites = c.sources
        .slice(0, 2)
        .map((s) => `[${s.title}](${s.url})`)
        .join(", ");
      return `- **[${c.status}] ${c.metric} (${c.period})**: Reported \`${c.reportedValue}\` (Page ${c.pageNumber}, ${c.sourceType}). ${c.explanation}${cites ? ` Sources: ${cites}` : ""}`;
    }),
  ];

  const defaultTarget =
    toolkit === "github"
      ? "Hrithik028/VeriFiling"
      : toolkit === "slack"
        ? "#financial-audits"
        : "Audit_Log!A1:F1";

  return {
    toolkit,
    title,
    body: lines.join("\n"),
    target: defaultTarget,
    claimIds: effectiveClaims.map((c) => c.id),
  };
}

export async function initiateComposioConnection(params: {
  toolkit: ComposioToolkit;
  userId?: string;
  callbackUrl?: string;
}): Promise<{
  mode: "live" | "demo";
  redirectUrl?: string;
  message: string;
}> {
  const apiKey = process.env.COMPOSIO_API_KEY;
  if (!apiKey) {
    return {
      mode: "demo",
      message: `Demo mode active: set COMPOSIO_API_KEY to launch live OAuth for ${params.toolkit}.`,
    };
  }

  const userId =
    params.userId || process.env.COMPOSIO_USER_ID || "verifiling-demo-user";

  const response = await fetch(`${COMPOSIO_API_BASE}/connected_accounts`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
    },
    body: JSON.stringify({
      user_id: userId,
      toolkit: params.toolkit,
      ...(params.callbackUrl ? { callback_url: params.callbackUrl } : {}),
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(
      `Composio connect failed (${response.status}): ${err.slice(0, 200)}`
    );
  }

  const data = (await response.json()) as { redirect_url?: string };
  return {
    mode: "live",
    redirectUrl: data.redirect_url,
    message: data.redirect_url
      ? `Authorize ${params.toolkit} via the Composio OAuth link.`
      : `Connected ${params.toolkit} for user ${userId}.`,
  };
}

export async function executeComposioAction(
  payload: ComposioActionPayload
): Promise<ComposioExecuteResult> {
  const actionName = TOOLKIT_ACTION_MAP[payload.toolkit];
  const apiKey = process.env.COMPOSIO_API_KEY;

  if (!apiKey) {
    return {
      ok: true,
      mode: "demo",
      toolkit: payload.toolkit,
      actionName,
      message: `Preview verified (Demo Mode). Set COMPOSIO_API_KEY to execute ${actionName} on ${payload.target}.`,
    };
  }

  const userId = process.env.COMPOSIO_USER_ID || "verifiling-demo-user";
  let toolArguments: Record<string, unknown> = {};

  if (payload.toolkit === "github") {
    const [owner, repo] = payload.target.split("/");
    toolArguments = {
      owner: owner || "Hrithik028",
      repo: repo || "VeriFiling",
      title: payload.title,
      body: payload.body,
    };
  } else if (payload.toolkit === "slack") {
    toolArguments = {
      channel: payload.target,
      text: `${payload.title}\n\n${payload.body}`,
    };
  } else {
    toolArguments = {
      spreadsheet_id: payload.target,
      values: [[new Date().toISOString(), payload.title, payload.body]],
    };
  }

  const response = await fetch(
    `${COMPOSIO_API_BASE}/tools/execute/${actionName}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
      },
      body: JSON.stringify({
        user_id: userId,
        arguments: toolArguments,
      }),
    }
  );

  if (!response.ok) {
    const err = await response.text();
    throw new Error(
      `Composio execution failed (${response.status}): ${err.slice(0, 220)}`
    );
  }

  const data = (await response.json()) as {
    data?: { html_url?: string; url?: string };
  };

  return {
    ok: true,
    mode: "live",
    toolkit: payload.toolkit,
    actionName,
    message: `Executed ${actionName} via Composio on ${payload.target}.`,
    externalUrl: data.data?.html_url || data.data?.url,
  };
}
