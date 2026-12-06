import { query } from "./db";
import type { DonationInput } from "./donations";
import {
  createMonthlyPlan,
  fetchPayment,
  fetchSubscription,
  fetchSubscriptionInvoices,
  keyMode,
  methodLabel,
  type RzSubscription,
} from "./razorpay";

/* Number of monthly debits the mandate covers. Razorpay needs a finite count; donors can stop any time from their UPI app or bank. */
export const MONTHLY_TOTAL_COUNT = 120;
/* How long the donor has to approve the mandate before Razorpay expires the subscription. */
export const AUTHORISE_WITHIN_HOURS = 48;

export type RecurringStatus =
  | "created"
  | "authenticated"
  | "active"
  | "pending"
  | "halted"
  | "paused"
  | "cancelled"
  | "completed"
  | "expired"
  | "failed";

const RZ_STATUSES = new Set(["created", "authenticated", "active", "pending", "halted", "paused", "cancelled", "completed", "expired"]);

const ts = (unix: number | null | undefined) => (unix ? new Date(unix * 1000) : null);

/* ---------- plans ---------- */

export async function getOrCreatePlan(amountPaise: number) {
  const mode = keyMode();
  const found = await query<{ plan_id: string }>(
    `SELECT plan_id FROM razorpay_plans WHERE key_mode = $1 AND amount_paise = $2`,
    [mode, amountPaise],
  );
  if (found.rows[0]) return found.rows[0].plan_id;

  const plan = await createMonthlyPlan({ amountPaise });
  /* Two donors picking a new amount at the same moment can both create a plan; the first one stored wins, the other is unused. */
  await query(
    `INSERT INTO razorpay_plans (key_mode, amount_paise, plan_id) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
    [mode, amountPaise, plan.id],
  );
  const again = await query<{ plan_id: string }>(
    `SELECT plan_id FROM razorpay_plans WHERE key_mode = $1 AND amount_paise = $2`,
    [mode, amountPaise],
  );
  return again.rows[0]?.plan_id ?? plan.id;
}

/* ---------- recurring rows ---------- */

export async function createRecurring(d: DonationInput, meta: { ip: string | null; userAgent: string | null }) {
  const r = await query<{ id: string; public_id: string }>(
    `INSERT INTO recurring_donations
       (donor_name, date_of_birth, city, gothram, phone, email, purpose, purpose_note, amount_paise, total_count, client_ip, user_agent)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
     RETURNING id, public_id`,
    [
      d.name,
      d.dob,
      d.city,
      d.gothram,
      d.phone,
      d.email,
      d.purpose,
      d.purposeNote,
      d.amountRupees * 100,
      MONTHLY_TOTAL_COUNT,
      meta.ip,
      meta.userAgent?.slice(0, 300) ?? null,
    ],
  );
  return r.rows[0];
}

export function recurringRef(id: number | string) {
  return "VSM-" + String(id).padStart(6, "0");
}

export async function attachSubscription(id: string, planId: string, subscriptionId: string) {
  await query(
    `UPDATE recurring_donations SET razorpay_plan_id = $2, razorpay_subscription_id = $3, updated_at = now() WHERE id = $1`,
    [id, planId, subscriptionId],
  );
}

export async function markRecurringCreateFailed(id: string, reason: string) {
  await query(
    `UPDATE recurring_donations SET status = 'failed', failure_reason = $2, updated_at = now() WHERE id = $1 AND status = 'created'`,
    [id, reason.slice(0, 300)],
  );
}

/*
 * Applies Razorpay's view of a subscription. Webhooks can arrive out of order, so a
 * state older than the last one applied is ignored (eventAt is the Razorpay event time).
 */
export async function applySubscriptionState(sub: RzSubscription, eventAt: number) {
  if (!RZ_STATUSES.has(sub.status)) return;
  await query(
    `UPDATE recurring_donations
        SET status = $2,
            status_event_at = $3,
            paid_count = GREATEST(paid_count, $4),
            next_charge_at = $5,
            ended_at = COALESCE($6, ended_at),
            authenticated_at = CASE WHEN $2 IN ('authenticated', 'active') THEN COALESCE(authenticated_at, now()) ELSE authenticated_at END,
            failure_reason = NULL,
            updated_at = now()
      WHERE razorpay_subscription_id = $1
        AND (status_event_at IS NULL OR status_event_at <= $3)`,
    [sub.id, sub.status, eventAt, sub.paid_count ?? 0, ts(sub.charge_at), ts(sub.ended_at)],
  );
}

/* Moves a just-authorised subscription out of 'created' without waiting for the webhook. */
export async function markAuthenticated(subscriptionId: string) {
  await query(
    `UPDATE recurring_donations
        SET status = 'authenticated', authenticated_at = COALESCE(authenticated_at, now()), updated_at = now()
      WHERE razorpay_subscription_id = $1 AND status = 'created'`,
    [subscriptionId],
  );
}

/*
 * Records one successful monthly debit as a paid row in `donations`, copying the donor
 * details from the recurring row. Idempotent on the Razorpay payment id.
 */
export async function recordCharge(p: {
  subscriptionId: string;
  paymentId: string;
  amountPaise: number;
  method?: string | null;
  invoiceId?: string | null;
  paidAt?: Date | null;
  signature?: string | null;
}) {
  const label = methodLabel(p.method);
  const r = await query<{ public_id: string }>(
    `INSERT INTO donations
       (donor_name, date_of_birth, city, gothram, phone, email, purpose, purpose_note, amount_paise, currency,
        status, razorpay_payment_id, razorpay_signature, payment_method, paid_at,
        recurring_donation_id, razorpay_subscription_id, razorpay_invoice_id)
     SELECT donor_name, date_of_birth, city, gothram, phone, email, purpose, purpose_note, $3, currency,
            'paid', $2, $7, $4, COALESCE($6, now()),
            id, razorpay_subscription_id, $5
       FROM recurring_donations
      WHERE razorpay_subscription_id = $1
     ON CONFLICT (razorpay_payment_id) DO NOTHING
     RETURNING public_id`,
    [p.subscriptionId, p.paymentId, p.amountPaise, label, p.invoiceId ?? null, p.paidAt ?? null, p.signature ?? null],
  );
  if (label) {
    await query(
      `UPDATE recurring_donations SET payment_method = $2, updated_at = now() WHERE razorpay_subscription_id = $1`,
      [p.subscriptionId, label],
    );
  }
  return (r.rowCount ?? 0) > 0;
}

export type PublicRecurring = {
  id: string;
  donor_name: string;
  purpose: string;
  purpose_note: string | null;
  amount_paise: string;
  status: RecurringStatus;
  failure_reason: string | null;
  payment_method: string | null;
  razorpay_subscription_id: string | null;
  next_charge_at: Date | null;
  created_at: Date;
  first_payment_id: string | null;
  first_paid_at: Date | null;
};

export async function findRecurringByPublicId(publicId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(publicId)) return null;
  const r = await query<PublicRecurring>(
    `SELECT r.id, r.donor_name, r.purpose, r.purpose_note, r.amount_paise, r.status, r.failure_reason,
            r.payment_method, r.razorpay_subscription_id, r.next_charge_at, r.created_at,
            d.razorpay_payment_id AS first_payment_id, d.paid_at AS first_paid_at
       FROM recurring_donations r
       LEFT JOIN LATERAL (
         SELECT razorpay_payment_id, paid_at FROM donations
          WHERE recurring_donation_id = r.id AND status = 'paid'
          ORDER BY paid_at ASC LIMIT 1
       ) d ON true
      WHERE r.public_id = $1`,
    [publicId],
  );
  return r.rows[0] ?? null;
}

export async function findRecurringBySubscription(subscriptionId: string) {
  const r = await query<{ id: string; public_id: string; status: RecurringStatus }>(
    `SELECT id, public_id, status FROM recurring_donations WHERE razorpay_subscription_id = $1`,
    [subscriptionId],
  );
  return r.rows[0] ?? null;
}

/* ---------- reconciliation ---------- */

/* Asks Razorpay for the subscription and its paid invoices, and records anything the webhooks missed. */
export async function syncSubscription(subscriptionId: string) {
  const sub = await fetchSubscription(subscriptionId);
  await applySubscriptionState(sub, Math.floor(Date.now() / 1000));

  let recorded = 0;
  if (sub.paid_count > 0) {
    const invoices = await fetchSubscriptionInvoices(subscriptionId);
    const paid = invoices.filter((i) => i.status === "paid" && i.payment_id);
    if (paid.length) {
      const known = await query<{ razorpay_payment_id: string }>(
        `SELECT razorpay_payment_id FROM donations WHERE razorpay_payment_id = ANY($1::text[])`,
        [paid.map((i) => i.payment_id)],
      );
      const have = new Set(known.rows.map((k) => k.razorpay_payment_id));
      for (const inv of paid) {
        if (have.has(inv.payment_id!)) continue;
        const pay = await fetchPayment(inv.payment_id!);
        if (pay.status !== "captured" && pay.status !== "refunded") continue;
        if (
          await recordCharge({
            subscriptionId,
            paymentId: pay.id,
            amountPaise: pay.amount,
            method: pay.method,
            invoiceId: inv.id,
            paidAt: ts(inv.paid_at ?? pay.created_at),
          })
        )
          recorded++;
      }
    }
  }

  await query(`UPDATE recurring_donations SET last_checked_at = now() WHERE razorpay_subscription_id = $1`, [subscriptionId]);
  return { status: sub.status, recorded };
}

export async function reconcileRecurring(limit = 50) {
  const run = await query<{ id: string }>(`INSERT INTO cron_runs (job) VALUES ('reconcile_subscriptions') RETURNING id`);
  const runId = run.rows[0].id;
  const summary = { checked: 0, charges: 0, errors: 0, abandoned: 0 };

  try {
    const abandoned = await query(
      `UPDATE recurring_donations SET status = 'failed', failure_reason = 'Subscription was not created', updated_at = now()
        WHERE status = 'created' AND razorpay_subscription_id IS NULL AND created_at < now() - interval '1 hour'`,
    );
    summary.abandoned = abandoned.rowCount ?? 0;

    /*
     * New subscriptions are checked every few minutes until they leave 'created' (Razorpay expires
     * them after AUTHORISE_WITHIN_HOURS); running ones twice a day to catch missed monthly charges.
     */
    const due = await query<{ razorpay_subscription_id: string }>(
      `SELECT razorpay_subscription_id
         FROM recurring_donations
        WHERE razorpay_subscription_id IS NOT NULL
          AND (
                (status = 'created' AND created_at < now() - interval '2 minutes'
                   AND (last_checked_at IS NULL OR last_checked_at < now() - interval '5 minutes'))
             OR (status IN ('authenticated', 'active', 'pending', 'halted', 'paused')
                   AND (last_checked_at IS NULL OR last_checked_at < now() - interval '12 hours'))
              )
        ORDER BY last_checked_at ASC NULLS FIRST
        LIMIT $1`,
      [limit],
    );

    for (const row of due.rows) {
      summary.checked++;
      try {
        const r = await syncSubscription(row.razorpay_subscription_id);
        summary.charges += r.recorded;
      } catch (e) {
        summary.errors++;
        console.error("reconcile: subscription", row.razorpay_subscription_id, e);
      }
    }

    await query(
      `UPDATE cron_runs SET finished_at = now(), checked = $2, updated = $3, error = $4 WHERE id = $1`,
      [runId, summary.checked, summary.charges + summary.abandoned, summary.errors ? `${summary.errors} subscription(s) failed to sync` : null],
    );
  } catch (e) {
    await query(`UPDATE cron_runs SET finished_at = now(), error = $2 WHERE id = $1`, [runId, String(e).slice(0, 500)]);
    throw e;
  }
  return summary;
}
