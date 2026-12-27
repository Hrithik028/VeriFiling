import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { initiateComposioConnection } from "@/lib/composio";

const ConnectSchema = z.object({
  toolkit: z.enum(["github", "slack", "googlesheets"]),
  callbackUrl: z.string().url().optional(),
});

export async function POST(req: NextRequest) {
  try {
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
