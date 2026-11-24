import { query } from "./db";
import { MAX_AMOUNT_RUPEES, MIN_AMOUNT_RUPEES, PURPOSE_LABELS, isPurposeCode, type PurposeCode } from "./purposes";
import { capturePayment, fetchOrderPayments, methodLabel, type RzPayment } from "./razorpay";

export type DonationStatus = "created" | "paid" | "failed" | "expired";

export type DonationInput = {
  name: string;
  dob: string;
  city: string;
  gothram: string | null;
  phone: string;
  email: string;
  purpose: PurposeCode;
  purposeNote: string | null;
  amountRupees: number;
};

export type FieldErrors = Partial<Record<keyof DonationInput, string>>;

export function receiptNo(id: number | string) {
  return "VST-" + String(id).padStart(6, "0");
}

function str(v: unknown, max: number) {
  return typeof v === "string" ? v.trim().replace(/\s+/g, " ").slice(0, max) : "";
}

function validDob(v: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(v + "T00:00:00Z");
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v) return false;
  return d.getUTCFullYear() >= 1900 && d.getTime() <= Date.now();
}

export function parseDonationInput(body: unknown): { data?: DonationInput; errors?: FieldErrors } {
  const b = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const errors: FieldErrors = {};

  const name = str(b.name, 120);
  if (name.length < 2) errors.name = "Please provide your name";

  const dob = str(b.dob, 10);
  if (!validDob(dob)) errors.dob = "Please provide a valid date of birth";

  const city = str(b.city, 80);
  if (city.length < 2) errors.city = "Please provide your city";

  const gothram = str(b.gothram, 80) || null;

  const rawPhone = str(b.phone, 20);
  const phone = (rawPhone.startsWith("+") ? "+" : "") + rawPhone.replace(/\D/g, "");
  const digits = phone.replace(/\D/g, "").length;
  if (digits < 10 || digits > 15) errors.phone = "Please provide a valid phone number";

  const email = str(b.email, 160).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "Please provide a valid email";

  const purpose = b.purpose;
  if (!isPurposeCode(purpose)) errors.purpose = "Please choose a seva";

  let purposeNote: string | null = null;
  if (purpose === "other_seva") {
    purposeNote = str(b.purposeNote, 200);
    if (purposeNote.length < 2) errors.purposeNote = "Please tell us which seva";
  }

  const amountStr = typeof b.amount === "number" ? String(b.amount) : str(b.amount, 12);
  const amountRupees = /^\d+$/.test(amountStr) ? Number(amountStr) : NaN;
  if (!Number.isSafeInteger(amountRupees) || amountRupees < MIN_AMOUNT_RUPEES || amountRupees > MAX_AMOUNT_RUPEES) {
    errors.amountRupees = `Please enter an amount between ₹${MIN_AMOUNT_RUPEES} and ₹${MAX_AMOUNT_RUPEES.toLocaleString("en-IN")}`;
  }

  if (Object.keys(errors).length) return { errors };
  return {
    data: { name, dob, city, gothram, phone, email, purpose: purpose as PurposeCode, purposeNote, amountRupees },
  };
}

export async function createDonation(d: DonationInput, meta: { ip: string | null; userAgent: string | null }) {
  const r = await query<{ id: string; public_id: string }>(
    `INSERT INTO donations
       (donor_name, date_of_birth, city, gothram, phone, email, purpose, purpose_note, amount_paise, client_ip, user_agent)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
     RETURNING id, public_id`,
    [d.name, d.dob, d.city, d.gothram, d.phone, d.email, d.purpose, d.purposeNote, d.amountRupees * 100, meta.ip, meta.userAgent?.slice(0, 300) ?? null],
  );
  return r.rows[0];
}

export async function attachOrder(id: string, orderId: string) {
  await query(`UPDATE donations SET razorpay_order_id = $2, updated_at = now() WHERE id = $1`, [id, orderId]);
}

export async function markOrderCreateFailed(id: string, reason: string) {
  await query(
    `UPDATE donations SET status = 'failed', failure_reason = $2, updated_at = now() WHERE id = $1 AND status = 'created'`,
    [id, reason.slice(0, 300)],
  );
}

/* Terminal state: once a donation is 'paid' nothing moves it back. */
export async function markPaid(p: { orderId: string; paymentId: string; method?: string | null; signature?: string | null }) {
  const r = await query(
    `UPDATE donations
        SET status = 'paid',
            razorpay_payment_id = $2,
            payment_method = COALESCE($3, payment_method),
            razorpay_signature = COALESCE($4, razorpay_signature),
            paid_at = COALESCE(paid_at, now()),
            failure_reason = NULL,
            updated_at = now()
      WHERE razorpay_order_id = $1 AND status <> 'paid'`,
    [p.orderId, p.paymentId, methodLabel(p.method), p.signature ?? null],
  );
  if (!r.rowCount && p.method) {
    await query(
      `UPDATE donations SET payment_method = $2, updated_at = now()
        WHERE razorpay_order_id = $1 AND payment_method IS NULL`,
      [p.orderId, methodLabel(p.method)],
    );
  }
  return (r.rowCount ?? 0) > 0;
}

export async function markFailed(p: { orderId: string; reason: string | null; method?: string | null }) {
  const r = await query(
    `UPDATE donations
        SET status = 'failed',
            failure_reason = $2,
            payment_method = COALESCE($3, payment_method),
            updated_at = now()
      WHERE razorpay_order_id = $1 AND status IN ('created', 'failed')`,
    [p.orderId, (p.reason || "Payment failed").slice(0, 300), methodLabel(p.method)],
  );
  return (r.rowCount ?? 0) > 0;
}

export async function findPublicIdByOrder(orderId: string) {
  const r = await query<{ public_id: string }>(`SELECT public_id FROM donations WHERE razorpay_order_id = $1`, [orderId]);
  return r.rows[0]?.public_id ?? null;
}

export type PublicDonation = {
  id: string;
  donor_name: string;
  purpose: string;
  purpose_note: string | null;
  amount_paise: string;
  status: DonationStatus;
  failure_reason: string | null;
  payment_method: string | null;
  razorpay_payment_id: string | null;
  created_at: Date;
  paid_at: Date | null;
};

export async function findByPublicId(publicId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(publicId)) return null;
  const r = await query<PublicDonation>(
    `SELECT id, donor_name, purpose, purpose_note, amount_paise, status, failure_reason,
            payment_method, razorpay_payment_id, created_at, paid_at
       FROM donations WHERE public_id = $1`,
    [publicId],
  );
  return r.rows[0] ?? null;
}

export function purposeText(purpose: string, note: string | null) {
  const label = PURPOSE_LABELS[purpose] || purpose;
  return purpose === "other_seva" && note ? `${label}: ${note}` : label;
}

/* Asks Razorpay for the real state of an order and applies it. */
export async function syncOrder(orderId: string, opts: { expireAfterHours: number; createdAt: Date }) {
  const payments = await fetchOrderPayments(orderId);
  let outcome: "paid" | "failed" | "expired" | "pending" = "pending";

  const done = payments.find((p) => p.status === "captured" || p.status === "refunded");
  const authorized = payments.find((p) => p.status === "authorized");

  if (done) {
    await markPaid({ orderId, paymentId: done.id, method: done.method });
    outcome = "paid";
  } else if (authorized) {
    const captured: RzPayment = await capturePayment(authorized.id, authorized.amount, authorized.currency);
    await markPaid({ orderId, paymentId: captured.id, method: captured.method });
    outcome = "paid";
  } else if (payments.length && payments.every((p) => p.status === "failed")) {
    const last = [...payments].sort((a, b) => b.created_at - a.created_at)[0];
    await markFailed({ orderId, reason: last.error_description ?? null, method: last.method });
    outcome = "failed";
  } else if (!payments.length && Date.now() - opts.createdAt.getTime() > opts.expireAfterHours * 3600_000) {
    await query(
      `UPDATE donations SET status = 'expired', failure_reason = 'Checkout not completed', updated_at = now()
        WHERE razorpay_order_id = $1 AND status = 'created'`,
      [orderId],
    );
    outcome = "expired";
  }

  await query(
    `UPDATE donations SET last_checked_at = now(), check_attempts = check_attempts + 1 WHERE razorpay_order_id = $1`,
    [orderId],
  );
  return outcome;
}

export async function reconcilePending(limit = 100) {
  const run = await query<{ id: string }>(`INSERT INTO cron_runs (job) VALUES ('reconcile_payments') RETURNING id`);
  const runId = run.rows[0].id;
  const summary = { checked: 0, paid: 0, failed: 0, expired: 0, errors: 0, abandoned: 0 };

  try {
    const abandoned = await query(
      `UPDATE donations SET status = 'expired', failure_reason = 'Payment order was not created', updated_at = now()
        WHERE status = 'created' AND razorpay_order_id IS NULL AND created_at < now() - interval '1 hour'`,
    );
    summary.abandoned = abandoned.rowCount ?? 0;

    const due = await query<{ razorpay_order_id: string; created_at: Date }>(
      `SELECT razorpay_order_id, created_at
         FROM donations
        WHERE razorpay_order_id IS NOT NULL
          AND (
                (status = 'created' AND created_at < now() - interval '2 minutes' AND created_at > now() - interval '7 days')
             OR (status = 'failed'  AND created_at > now() - interval '2 days')
              )
          AND (last_checked_at IS NULL OR last_checked_at < now() - interval '5 minutes')
        ORDER BY created_at ASC
        LIMIT $1`,
      [limit],
    );

    for (const row of due.rows) {
      summary.checked++;
      try {
        const outcome = await syncOrder(row.razorpay_order_id, { expireAfterHours: 24, createdAt: row.created_at });
        if (outcome === "paid") summary.paid++;
        else if (outcome === "failed") summary.failed++;
        else if (outcome === "expired") summary.expired++;
      } catch (e) {
        summary.errors++;
        console.error("reconcile: order", row.razorpay_order_id, e);
      }
    }

    await query(`DELETE FROM admin_sessions WHERE expires_at < now()`);
    await query(
      `UPDATE cron_runs SET finished_at = now(), checked = $2, updated = $3, error = $4 WHERE id = $1`,
      [runId, summary.checked, summary.paid + summary.failed + summary.expired + summary.abandoned, summary.errors ? `${summary.errors} order(s) failed to sync` : null],
    );
  } catch (e) {
    await query(`UPDATE cron_runs SET finished_at = now(), error = $2 WHERE id = $1`, [runId, String(e).slice(0, 500)]);
    throw e;
  }
  return summary;
}
