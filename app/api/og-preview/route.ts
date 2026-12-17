import { NextResponse } from "next/server";
import { z } from "zod";
import { fetchOgPreview } from "@/lib/security/ogPreview";
import { checkRateLimit, clientKey } from "@/lib/security/rateLimit";

export const runtime = "nodejs";
export const maxDuration = 30;

const bodySchema = z.object({ url: z.string().min(8).max(2000) });

export async function POST(request: Request) {
  const limit = checkRateLimit(`og:${clientKey(request.headers)}`);
  if (!limit.ok) {
    return NextResponse.json({ ok: false, reason: "rate_limited" }, { status: 429 });
  }
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, reason: "invalid_request" }, { status: 400 });
  }
  const preview = await fetchOgPreview(parsed.data.url);
  return NextResponse.json(preview, { status: preview.ok ? 200 : 200 });
}
