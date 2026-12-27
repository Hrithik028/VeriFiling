import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { initiateComposioConnection } from "@/lib/composio";
import { guardLiveRequest } from "@/lib/guard";

const ConnectSchema = z.object({
  toolkit: z.enum(["github", "slack", "googlesheets"]),
  callbackUrl: z.string().url().optional(),
});

export async function POST(req: NextRequest) {
  try {
    if (process.env.COMPOSIO_API_KEY) {
      const guard = guardLiveRequest(req, "composio");
      if (!guard.ok) {
        return NextResponse.json(
          { error: guard.error },
          {
            status: guard.status,
            headers: guard.retryAfterSec
              ? { "Retry-After": String(guard.retryAfterSec) }
              : undefined,
          }
        );
      }
    }

    const body = ConnectSchema.parse(await req.json());
    const result = await initiateComposioConnection({
      toolkit: body.toolkit,
      callbackUrl: body.callbackUrl,
    });
    return NextResponse.json(result);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to initiate Composio OAuth.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
