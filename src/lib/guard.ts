import { timingSafeEqual } from "crypto";
import { NextRequest } from "next/server";

const DEFAULT_WINDOW_MS = 60 * 60 * 1000;
const DEFAULT_AUDIT_LIMIT = 10;
const DEFAULT_COMPOSIO_LIMIT = 20;
const MAX_TRACKED_KEYS = 5_000;

const buckets = new Map<string, number[]>();

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function getRateWindowMs(): number {
  return parsePositiveInt(process.env.VERIFILING_RATE_WINDOW_MS, DEFAULT_WINDOW_MS);
}

export function getAuditRateLimit(): number {
  return parsePositiveInt(
    process.env.VERIFILING_AUDIT_RATE_LIMIT,
    DEFAULT_AUDIT_LIMIT
  );
}

export function getComposioRateLimit(): number {
  return parsePositiveInt(
    process.env.VERIFILING_COMPOSIO_RATE_LIMIT,
    DEFAULT_COMPOSIO_LIMIT
  );
}

export function isAccessTokenConfigured(): boolean {
  return Boolean(process.env.VERIFILING_ACCESS_TOKEN?.trim());
}

export function extractAccessToken(headers: Pick<Headers, "get">): string | null {
  const direct = headers.get("x-verifiling-token")?.trim();
  if (direct) return direct;
  const auth = headers.get("authorization")?.trim();
  if (auth && auth.toLowerCase().startsWith("bearer ")) {
    const token = auth.slice(7).trim();
    return token || null;
  }
  return null;
}

export function verifyAccessToken(
  headers: Pick<Headers, "get">,
  expectedToken = process.env.VERIFILING_ACCESS_TOKEN?.trim()
): { ok: true } | { ok: false; status: 401; error: string } {
  if (!expectedToken) {
    return { ok: true };
  }

  const provided = extractAccessToken(headers);
  if (!provided) {
    return {
      ok: false,
      status: 401,
      error:
        "Unauthorized: provide a valid x-verifiling-token or Authorization Bearer token for live API requests.",
    };
  }

  const expectedBuf = Buffer.from(expectedToken, "utf8");
  const providedBuf = Buffer.from(provided, "utf8");
  if (
    expectedBuf.length !== providedBuf.length ||
    !timingSafeEqual(expectedBuf, providedBuf)
  ) {
    return {
      ok: false,
      status: 401,
      error: "Unauthorized: invalid access token.",
    };
  }

  return { ok: true };
}

export function getClientIp(req: Pick<NextRequest, "headers">): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "local";
}

export function checkRateLimit(params: {
  scope: "audit" | "composio";
  clientId: string;
  limit: number;
  windowMs: number;
  now?: number;
}):
  | { ok: true; remaining: number }
  | { ok: false; status: 429; retryAfterSec: number; error: string } {
  const now = params.now ?? Date.now();
  const key = `${params.scope}:${params.clientId}`;
  const cutoff = now - params.windowMs;

  if (buckets.size >= MAX_TRACKED_KEYS && !buckets.has(key)) {
    for (const [k, timestamps] of buckets) {
      const fresh = timestamps.filter((ts) => ts > cutoff);
      if (fresh.length === 0) {
        buckets.delete(k);
      } else {
        buckets.set(k, fresh);
      }
    }
    if (buckets.size >= MAX_TRACKED_KEYS) {
      const oldestKey = buckets.keys().next().value;
      if (oldestKey) buckets.delete(oldestKey);
    }
  }

  const existing = (buckets.get(key) ?? []).filter((ts) => ts > cutoff);
  if (existing.length >= params.limit) {
    const oldest = existing[0] ?? now;
    const retryAfterSec = Math.max(
      1,
      Math.ceil((oldest + params.windowMs - now) / 1000)
    );
    buckets.set(key, existing);
    return {
      ok: false,
      status: 429,
      retryAfterSec,
      error: `Rate limit exceeded (${params.limit} live ${params.scope} requests per window). Retry in ${retryAfterSec}s.`,
    };
  }

  existing.push(now);
  buckets.set(key, existing);
  return {
    ok: true,
    remaining: Math.max(0, params.limit - existing.length),
  };
}

export function resetRateLimitBuckets(): void {
  buckets.clear();
}

export function guardLiveRequest(
  req: NextRequest,
  scope: "audit" | "composio"
):
  | { ok: true }
  | { ok: false; status: 401 | 429; error: string; retryAfterSec?: number } {
  const auth = verifyAccessToken(req.headers);
  if (!auth.ok) {
    return auth;
  }

  const limit =
    scope === "audit" ? getAuditRateLimit() : getComposioRateLimit();
  const rate = checkRateLimit({
    scope,
    clientId: getClientIp(req),
    limit,
    windowMs: getRateWindowMs(),
  });
  if (!rate.ok) {
    return rate;
  }

  return { ok: true };
}
