import { NextResponse, type NextRequest } from "next/server";
import { findPublicIdByOrder, markPaid, syncOrder } from "@/lib/donations";
import { fetchPayment, verifyCheckoutSignature } from "@/lib/razorpay";
import { SITE } from "@/lib/site";

export const dynamic = "force-dynamic";

/* Razorpay Checkout (redirect mode) POSTs here after a payment succeeds or fails. */
export async function POST(req: NextRequest) {
  const form = await req.formData().catch(() => null);
  const get = (k: string) => {
    const v = form?.get(k);
    return typeof v === "string" ? v : "";
  };

  let orderId = get("razorpay_order_id");
  const paymentId = get("razorpay_payment_id");
  const signature = get("razorpay_signature");

  if (orderId && paymentId && signature) {
    if (verifyCheckoutSignature(orderId, paymentId, signature)) {
      let method: string | undefined;
      try {
        method = (await fetchPayment(paymentId)).method;
      } catch {
        /* the webhook or cron fills in the method later */
      }
      await markPaid({ orderId, paymentId, method, signature });
    } else {
      console.warn("Razorpay callback: signature mismatch for order", orderId);
    }
  } else {
    /* Failure fields are unsigned, so ask Razorpay for the real order state instead of trusting them. */
    try {
      const meta = JSON.parse(get("error[metadata]") || "{}");
      orderId = typeof meta.order_id === "string" ? meta.order_id : "";
    } catch {
      orderId = "";
    }
    if (orderId) {
      try {
        await syncOrder(orderId, { expireAfterHours: 24, createdAt: new Date() });
      } catch (e) {
        console.error("Razorpay callback: sync failed", e);
      }
    }
  }

  const publicId = orderId ? await findPublicIdByOrder(orderId) : null;
  const target = publicId ? `/seva-trust/thank-you?ref=${publicId}` : "/seva-trust?payment=unknown#donate";
  return NextResponse.redirect(SITE.url + target, 303);
}
