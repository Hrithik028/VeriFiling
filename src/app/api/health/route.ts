import { NextResponse } from "next/server";
import { NEBIUS_BASE_URL, NEBIUS_VISION_MODEL } from "@/lib/nebius";
import { isAccessTokenConfigured } from "@/lib/guard";

export async function GET() {
  const nebiusConfigured = Boolean(process.env.NEBIUS_API_KEY);
  const tavilyConfigured = Boolean(process.env.TAVILY_API_KEY);
  const composioConfigured = Boolean(process.env.COMPOSIO_API_KEY);

  return NextResponse.json({
    ok: true,
    mode: nebiusConfigured ? "live" : "demo",
    model: NEBIUS_VISION_MODEL,
    nebiusBaseUrl: NEBIUS_BASE_URL,
    accessTokenRequired: isAccessTokenConfigured(),
    integrations: {
      nebius: nebiusConfigured,
      tavily: tavilyConfigured,
      composio: composioConfigured,
    },
  });
}
