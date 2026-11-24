import { NextResponse, type NextRequest } from "next/server";
import { reconcilePending } from "@/lib/donations";
import { razorpayConfigured, safeEqual } from "@/lib/razorpay";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

async function handle(req: NextRequest) {
  const secret = process.env.CRON_SECRET || "";
  const given = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!secret || secret.includes("REPLACE") || !safeEqual(given, secret)) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  if (!razorpayConfigured()) {
    return NextResponse.json({ ok: false, message: "Razorpay keys are not configured" }, { status: 503 });
  }
  const summary = await reconcilePending();
  return NextResponse.json({ ok: true, ...summary });
}

export const GET = handle;
export const POST = handle;
