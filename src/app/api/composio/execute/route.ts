import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { executeComposioAction } from "@/lib/composio";
import { guardLiveRequest } from "@/lib/guard";

const ExecuteSchema = z.object({
  toolkit: z.enum(["github", "slack", "googlesheets"]),
  title: z.string().min(1),
  body: z.string().min(1),
  target: z.string().min(1),
  claimIds: z.array(z.string()).default([]),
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

    const payload = ExecuteSchema.parse(await req.json());
    const result = await executeComposioAction(payload);
    return NextResponse.json(result);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to execute Composio action.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
