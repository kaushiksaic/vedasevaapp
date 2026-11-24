import type { Metadata } from "next";
import Dashboard, { type DashRow } from "@/components/admin/Dashboard";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { receiptNo } from "@/lib/donations";
import { PURPOSE_LABELS } from "@/lib/purposes";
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
};

export default async function AdminDashboardPage() {
  const admin = await requireAdmin();

  const r = await query<DbRow>(
    `SELECT id, donor_name, to_char(date_of_birth, 'YYYY-MM-DD') AS dob, city, gothram, phone, email,
            purpose, purpose_note, amount_paise, status, payment_method,
            razorpay_order_id, razorpay_payment_id, failure_reason, created_at, paid_at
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
      <Dashboard rows={rows} />
    </div>
  );
}
