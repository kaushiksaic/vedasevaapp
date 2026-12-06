import { NextResponse, type NextRequest } from "next/server";
import { findPublicIdByOrder, markPaid, syncOrder } from "@/lib/donations";
import { fetchPayment, verifyCheckoutSignature, verifySubscriptionSignature } from "@/lib/razorpay";
import { findRecurringByPublicId, findRecurringBySubscription, markAuthenticated, recordCharge, syncSubscription } from "@/lib/recurring";
import { SITE } from "@/lib/site";

export const dynamic = "force-dynamic";

/* Razorpay Checkout (redirect mode) POSTs here after a payment succeeds or fails. */
export async function POST(req: NextRequest) {
  const form = await req.formData().catch(() => null);
  const get = (k: string) => {
    const v = form?.get(k);
    return typeof v === "string" ? v : "";
  };

  const subscriptionId = get("razorpay_subscription_id");
  const subRef = req.nextUrl.searchParams.get("sub");
  if (subscriptionId || subRef) return handleSubscription(subscriptionId, subRef, get);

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

/* Monthly auto-pay: the first callback after the donor approves (or abandons) the mandate. */
async function handleSubscription(subscriptionId: string, subRef: string | null, get: (k: string) => string) {
  const paymentId = get("razorpay_payment_id");
  const signature = get("razorpay_signature");

  if (!subscriptionId) {
    /* Failure: the subscription id may only be in the unsigned error metadata or our own ref. Either way it is only used to ask Razorpay for the real state. */
    try {
      const meta = JSON.parse(get("error[metadata]") || "{}");
      subscriptionId = typeof meta.subscription_id === "string" ? meta.subscription_id : "";
    } catch {
      subscriptionId = "";
    }
    if (!subscriptionId && subRef) {
      subscriptionId = (await findRecurringByPublicId(subRef))?.razorpay_subscription_id ?? "";
    }
  }

  const rec = subscriptionId ? await findRecurringBySubscription(subscriptionId) : null;
  if (!rec || !subscriptionId) return NextResponse.redirect(SITE.url + "/seva-trust?payment=unknown#donate", 303);

  if (paymentId && signature && verifySubscriptionSignature(subscriptionId, paymentId, signature)) {
    await markAuthenticated(subscriptionId);
    try {
      /* Without start_at the first month is charged during authorisation; record it if it has been captured. */
      const pay = await fetchPayment(paymentId);
      if (pay.status === "captured" || pay.status === "refunded") {
        await recordCharge({
          subscriptionId,
          paymentId: pay.id,
          amountPaise: pay.amount,
          method: pay.method,
          invoiceId: pay.invoice_id ?? null,
          paidAt: new Date(pay.created_at * 1000),
          signature,
        });
      }
    } catch (e) {
      console.error("Razorpay callback: could not fetch first subscription payment", e);
    }
  } else {
    if (paymentId || signature) console.warn("Razorpay callback: signature mismatch for subscription", subscriptionId);
    try {
      await syncSubscription(subscriptionId);
    } catch (e) {
      console.error("Razorpay callback: subscription sync failed", e);
    }
  }

  return NextResponse.redirect(`${SITE.url}/seva-trust/thank-you?sub=${rec.public_id}`, 303);
}
