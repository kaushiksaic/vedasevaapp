import { NextResponse, type NextRequest } from "next/server";
import { attachOrder, createDonation, markOrderCreateFailed, parseDonationInput, purposeText, receiptNo } from "@/lib/donations";
import { clientIp, rateLimit, sameOrigin } from "@/lib/http";
import { createOrder, razorpayConfigured, razorpayKeyId } from "@/lib/razorpay";
import { SITE } from "@/lib/site";

export const dynamic = "force-dynamic";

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

  const donation = await createDonation(data, { ip, userAgent: req.headers.get("user-agent") });
  const description = purposeText(data.purpose, data.purposeNote);

  let orderId: string;
  try {
    const order = await createOrder({
      amountPaise: data.amountRupees * 100,
      receipt: receiptNo(donation.id),
      notes: {
        donation_ref: receiptNo(donation.id),
        purpose: description.slice(0, 250),
        donor_name: data.name.slice(0, 250),
        city: data.city.slice(0, 250),
      },
    });
    orderId = order.id;
    await attachOrder(donation.id, orderId);
  } catch (e) {
    console.error("Razorpay order creation failed", e);
    await markOrderCreateFailed(donation.id, e instanceof Error ? e.message : "Order creation failed");
    return NextResponse.json(
      { ok: false, message: "We could not reach the payment gateway. Please try again in a moment." },
      { status: 502 },
    );
  }

  return NextResponse.json({
    ok: true,
    keyId: razorpayKeyId(),
    orderId,
    amount: data.amountRupees * 100,
    currency: "INR",
    name: SITE.trust,
    description,
    callbackUrl: `${SITE.url}/api/razorpay/callback`,
    prefill: { name: data.name, email: data.email, contact: data.phone },
    notes: { donation_ref: receiptNo(donation.id) },
  });
}
