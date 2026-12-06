import { NextResponse, type NextRequest } from "next/server";
import { parseDonationInput, purposeText } from "@/lib/donations";
import { clientIp, rateLimit, sameOrigin } from "@/lib/http";
import { createSubscription, razorpayConfigured, razorpayKeyId } from "@/lib/razorpay";
import {
  AUTHORISE_WITHIN_HOURS,
  MONTHLY_TOTAL_COUNT,
  attachSubscription,
  createRecurring,
  getOrCreatePlan,
  markRecurringCreateFailed,
  recurringRef,
} from "@/lib/recurring";
import { SITE } from "@/lib/site";

export const dynamic = "force-dynamic";

/* Starts a monthly auto-pay donation: creates (or reuses) a plan for the amount and a Razorpay subscription. */
export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });

  const ip = clientIp(req);
  if (!rateLimit(`order:${ip}`, 15, 10 * 60_000)) {
    return NextResponse.json({ ok: false, message: "Too many attempts. Please wait a few minutes and try again." }, { status: 429 });
  }

  const body = await req.json().catch(() => null);
  const { data, errors } = parseDonationInput(body);
  if (!data) return NextResponse.json({ ok: false, errors }, { status: 400 });

  if (!razorpayConfigured()) {
    return NextResponse.json(
      { ok: false, code: "not_configured", message: "Online payments are not configured yet." },
      { status: 503 },
    );
  }

  const rec = await createRecurring(data, { ip, userAgent: req.headers.get("user-agent") });
  const description = `Monthly ${purposeText(data.purpose, data.purposeNote)}`;

  let subscriptionId: string;
  try {
    const planId = await getOrCreatePlan(data.amountRupees * 100);
    const sub = await createSubscription({
      planId,
      totalCount: MONTHLY_TOTAL_COUNT,
      expireBy: Math.floor(Date.now() / 1000) + AUTHORISE_WITHIN_HOURS * 3600,
      notes: {
        recurring_ref: recurringRef(rec.id),
        purpose: description.slice(0, 250),
        donor_name: data.name.slice(0, 250),
        city: data.city.slice(0, 250),
      },
    });
    subscriptionId = sub.id;
    await attachSubscription(rec.id, planId, subscriptionId);
  } catch (e) {
    console.error("Razorpay subscription creation failed", e);
    await markRecurringCreateFailed(rec.id, e instanceof Error ? e.message : "Subscription creation failed");
    return NextResponse.json(
      { ok: false, message: "We could not set up monthly payments right now. Please try again in a moment." },
      { status: 502 },
    );
  }

  return NextResponse.json({
    ok: true,
    keyId: razorpayKeyId(),
    subscriptionId,
    amount: data.amountRupees * 100,
    currency: "INR",
    name: SITE.trust,
    description,
    /* The ref only picks which page to show afterwards; the payment itself is verified from the signature. */
    callbackUrl: `${SITE.url}/api/razorpay/callback?sub=${rec.public_id}`,
    prefill: { name: data.name, email: data.email, contact: data.phone },
    notes: { recurring_ref: recurringRef(rec.id) },
  });
}
