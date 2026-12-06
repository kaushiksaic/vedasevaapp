import { NextResponse, type NextRequest } from "next/server";
import { query } from "@/lib/db";
import { markFailed, markPaid } from "@/lib/donations";
import { verifyWebhookSignature, type RzSubscription } from "@/lib/razorpay";
import { applySubscriptionState, recordCharge } from "@/lib/recurring";

export const dynamic = "force-dynamic";

type PaymentEntity = {
  id: string;
  order_id: string;
  invoice_id?: string | null;
  amount: number;
  status?: string;
  method?: string;
  error_description?: string | null;
  created_at?: number;
};

export async function POST(req: NextRequest) {
  const raw = await req.text();
  const signature = req.headers.get("x-razorpay-signature") || "";
  if (!verifyWebhookSignature(raw, signature)) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const evt = JSON.parse(raw) as {
    event: string;
    created_at: number;
    payload?: { payment?: { entity: PaymentEntity }; subscription?: { entity: RzSubscription } };
  };
  const payment = evt.payload?.payment?.entity;
  const subscription = evt.payload?.subscription?.entity;
  const eventId =
    req.headers.get("x-razorpay-event-id") || `${evt.event}:${payment?.id ?? subscription?.id ?? "none"}:${evt.created_at}`;

  const inserted = await query(
    `INSERT INTO razorpay_webhook_events (event_id, event, order_id, payment_id, payload)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (event_id) DO NOTHING`,
    [eventId, evt.event, payment?.order_id ?? null, payment?.id ?? null, raw],
  );
  if (!inserted.rowCount) {
    const prev = await query<{ processed_at: Date | null }>(
      `SELECT processed_at FROM razorpay_webhook_events WHERE event_id = $1`,
      [eventId],
    );
    if (prev.rows[0]?.processed_at) return NextResponse.json({ ok: true, duplicate: true });
  }

  if (evt.event.startsWith("subscription.") && subscription) {
    /* Monthly auto-pay. subscription.charged carries the payment for that month's debit. */
    if (evt.event === "subscription.charged" && payment) {
      await recordCharge({
        subscriptionId: subscription.id,
        paymentId: payment.id,
        amountPaise: payment.amount,
        method: payment.method,
        invoiceId: payment.invoice_id ?? null,
        paidAt: payment.created_at ? new Date(payment.created_at * 1000) : null,
      });
    }
    await applySubscriptionState(subscription, evt.created_at);
  } else if (payment?.order_id) {
    /* One-time donations. Subscription payments also raise these events, but match no one-time row, so they are no-ops. */
    if (evt.event === "payment.captured" || evt.event === "order.paid") {
      await markPaid({ orderId: payment.order_id, paymentId: payment.id, method: payment.method });
    } else if (evt.event === "payment.failed") {
      await markFailed({ orderId: payment.order_id, reason: payment.error_description ?? null, method: payment.method });
    }
  }

  await query(`UPDATE razorpay_webhook_events SET processed_at = now() WHERE event_id = $1`, [eventId]);
  return NextResponse.json({ ok: true });
}
