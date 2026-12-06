import type { Metadata } from "next";
import Dashboard, { type DashRow, type DashSub } from "@/components/admin/Dashboard";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { receiptNo } from "@/lib/donations";
import { PURPOSE_LABELS } from "@/lib/purposes";
import { recurringRef, type RecurringStatus } from "@/lib/recurring";
import { SITE } from "@/lib/site";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Donations overview" };

const STATUS: Record<string, DashRow["status"]> = { paid: "Success", created: "Pending", failed: "Failed", expired: "Expired" };

type DbRow = {
  id: string;
  donor_name: string;
  dob: string | null;
  city: string;
  gothram: string | null;
  phone: string;
  email: string;
  purpose: string;
  purpose_note: string | null;
  amount_paise: string;
  status: string;
  payment_method: string | null;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  failure_reason: string | null;
  created_at: Date;
  paid_at: Date | null;
  recurring_donation_id: string | null;
  razorpay_subscription_id: string | null;
};

type SubRow = {
  id: string;
  donor_name: string;
  city: string;
  phone: string;
  email: string;
  purpose: string;
  purpose_note: string | null;
  amount_paise: string;
  status: RecurringStatus;
  paid_count: number;
  total_paise: string;
  payment_method: string | null;
  razorpay_subscription_id: string | null;
  next_charge_at: Date | null;
  created_at: Date;
  ended_at: Date | null;
};

export default async function AdminDashboardPage() {
  const admin = await requireAdmin();

  const r = await query<DbRow>(
    `SELECT id, donor_name, to_char(date_of_birth, 'YYYY-MM-DD') AS dob, city, gothram, phone, email,
            purpose, purpose_note, amount_paise, status, payment_method,
            razorpay_order_id, razorpay_payment_id, failure_reason, created_at, paid_at,
            recurring_donation_id, razorpay_subscription_id
       FROM donations
      WHERE created_at >= date_trunc('year', now()) - interval '1 year'
      ORDER BY created_at DESC`,
  );

  const rows: DashRow[] = r.rows.map((d) => ({
    id: receiptNo(d.id),
    date: (d.paid_at ?? d.created_at).toISOString(),
    createdAt: d.created_at.toISOString(),
    name: d.donor_name,
    dob: d.dob,
    city: d.city,
    gothram: d.gothram,
    phone: d.phone,
    email: d.email,
    purpose: PURPOSE_LABELS[d.purpose] || d.purpose,
    purposeNote: d.purpose_note,
    mode: d.payment_method || "Not recorded",
    amount: Number(d.amount_paise) / 100,
    status: STATUS[d.status] || "Pending",
    orderId: d.razorpay_order_id,
    paymentId: d.razorpay_payment_id,
    failureReason: d.failure_reason,
    monthly: d.recurring_donation_id != null,
    subscriptionId: d.razorpay_subscription_id,
  }));

  /* Abandoned checkouts (never approved) are left out after a week to keep the list useful. */
  const s = await query<SubRow>(
    `SELECT r.id, r.donor_name, r.city, r.phone, r.email, r.purpose, r.purpose_note, r.amount_paise, r.status,
            r.paid_count, COALESCE(t.total, 0) AS total_paise, r.payment_method, r.razorpay_subscription_id,
            r.next_charge_at, r.created_at, r.ended_at
       FROM recurring_donations r
       LEFT JOIN LATERAL (
         SELECT SUM(amount_paise) AS total FROM donations WHERE recurring_donation_id = r.id AND status = 'paid'
       ) t ON true
      WHERE r.status NOT IN ('created', 'expired', 'failed') OR r.created_at > now() - interval '7 days'
      ORDER BY r.created_at DESC`,
  );
  const subs: DashSub[] = s.rows.map((r) => ({
    id: recurringRef(r.id),
    name: r.donor_name,
    city: r.city,
    phone: r.phone,
    email: r.email,
    purpose: PURPOSE_LABELS[r.purpose] || r.purpose,
    purposeNote: r.purpose_note,
    amount: Number(r.amount_paise) / 100,
    status: r.status,
    debits: r.paid_count,
    received: Number(r.total_paise) / 100,
    mode: r.payment_method,
    subscriptionId: r.razorpay_subscription_id,
    nextCharge: r.next_charge_at ? r.next_charge_at.toISOString() : null,
    createdAt: r.created_at.toISOString(),
    endedAt: r.ended_at ? r.ended_at.toISOString() : null,
  }));

  const initials = admin.display_name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="adm">
      <aside>
        <div className="brand">
          <span className="mark">ॐ</span>
          <span>
            <b>{SITE.trust}</b>
            <small>Admin</small>
          </span>
        </div>
        <nav aria-label="Admin">
          <a href="/admin" aria-current="page">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="3" y="3" width="7" height="9" rx="1.5" />
              <rect x="14" y="3" width="7" height="5" rx="1.5" />
              <rect x="14" y="12" width="7" height="9" rx="1.5" />
              <rect x="3" y="16" width="7" height="5" rx="1.5" />
            </svg>
            Overview
          </a>
          <a href="/seva-trust" target="_blank" rel="noopener">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 21s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.6-7 10-7 10z" />
            </svg>
            Donation page
          </a>
        </nav>
        <div className="user">
          <span className="av">{initials || "AD"}</span>
          <span>
            <b>{admin.display_name}</b>
            <form action="/api/admin/logout" method="post">
              <button type="submit">Sign out</button>
            </form>
          </span>
        </div>
      </aside>
      <Dashboard rows={rows} subs={subs} />
    </div>
  );
}
