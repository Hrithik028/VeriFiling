import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { executeComposioAction } from "@/lib/composio";

const ExecuteSchema = z.object({
  toolkit: z.enum(["github", "slack", "googlesheets"]),
  title: z.string().min(1),
  body: z.string().min(1),
  target: z.string().min(1),
  claimIds: z.array(z.string()).default([]),
});

export async function POST(req: NextRequest) {
  try {
    const payload = ExecuteSchema.parse(await req.json());
    const result = await executeComposioAction(payload);
    return NextResponse.json(result);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to execute Composio action.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
