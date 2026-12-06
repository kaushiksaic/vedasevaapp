import crypto from "node:crypto";

const API = "https://api.razorpay.com/v1";

export type RzOrder = { id: string; amount: number; currency: string; receipt: string; status: string };
export type RzPayment = {
  id: string;
  order_id: string;
  invoice_id?: string | null;
  amount: number;
  currency: string;
  status: "created" | "authorized" | "captured" | "refunded" | "failed";
  method?: string;
  error_description?: string | null;
  created_at: number;
};

export class RazorpayError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export function razorpayConfigured() {
  const id = process.env.RAZORPAY_KEY_ID || "";
  const secret = process.env.RAZORPAY_KEY_SECRET || "";
  return Boolean(id && secret && !id.includes("REPLACE") && !secret.includes("REPLACE"));
}

export function razorpayKeyId() {
  return process.env.RAZORPAY_KEY_ID || "";
}

async function rz<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const token = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString("base64");
  const res = await fetch(API + path, {
    method: init.method || "GET",
    headers: { Authorization: `Basic ${token}`, "Content-Type": "application/json" },
    body: init.body ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new RazorpayError(res.status, data?.error?.description || `Razorpay request failed (${res.status})`);
  return data as T;
}

export function createOrder(input: { amountPaise: number; receipt: string; notes: Record<string, string> }) {
  return rz<RzOrder>("/orders", {
    method: "POST",
    body: { amount: input.amountPaise, currency: "INR", receipt: input.receipt, notes: input.notes },
  });
}

export async function fetchOrderPayments(orderId: string) {
  const r = await rz<{ items: RzPayment[] }>(`/orders/${encodeURIComponent(orderId)}/payments`);
  return r.items || [];
}

export function fetchPayment(paymentId: string) {
  return rz<RzPayment>(`/payments/${encodeURIComponent(paymentId)}`);
}

export function capturePayment(paymentId: string, amount: number, currency: string) {
  return rz<RzPayment>(`/payments/${encodeURIComponent(paymentId)}/capture`, { method: "POST", body: { amount, currency } });
}

/* ---------- Subscriptions (monthly auto-pay) ---------- */

export type RzSubscriptionStatus =
  | "created"
  | "authenticated"
  | "active"
  | "pending"
  | "halted"
  | "paused"
  | "cancelled"
  | "completed"
  | "expired";

export type RzSubscription = {
  id: string;
  plan_id: string;
  status: RzSubscriptionStatus;
  total_count: number;
  paid_count: number;
  charge_at: number | null;
  current_end: number | null;
  ended_at: number | null;
  payment_method?: string | null;
  notes?: Record<string, string>;
};

export type RzInvoice = {
  id: string;
  subscription_id?: string | null;
  payment_id: string | null;
  status: string;
  amount_paid?: number;
  paid_at?: number | null;
};

export function keyMode(): "test" | "live" {
  return razorpayKeyId().startsWith("rzp_live_") ? "live" : "test";
}

export function createMonthlyPlan(input: { amountPaise: number }) {
  const rupees = (input.amountPaise / 100).toLocaleString("en-IN");
  return rz<{ id: string }>("/plans", {
    method: "POST",
    body: {
      period: "monthly",
      interval: 1,
      item: { name: `Monthly seva ₹${rupees}`, amount: input.amountPaise, currency: "INR" },
    },
  });
}

export function createSubscription(input: { planId: string; totalCount: number; expireBy: number; notes: Record<string, string> }) {
  return rz<RzSubscription>("/subscriptions", {
    method: "POST",
    body: {
      plan_id: input.planId,
      total_count: input.totalCount,
      quantity: 1,
      customer_notify: 1,
      expire_by: input.expireBy,
      notes: input.notes,
    },
  });
}

export function fetchSubscription(subscriptionId: string) {
  return rz<RzSubscription>(`/subscriptions/${encodeURIComponent(subscriptionId)}`);
}

export async function fetchSubscriptionInvoices(subscriptionId: string) {
  const r = await rz<{ items: RzInvoice[] }>(`/invoices?subscription_id=${encodeURIComponent(subscriptionId)}&count=100`);
  return r.items || [];
}

function hmacHex(secret: string, payload: string) {
  return crypto.createHmac("sha256", secret).update(payload).digest("hex");
}

export function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

export function verifyCheckoutSignature(orderId: string, paymentId: string, signature: string) {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return false;
  return safeEqual(hmacHex(secret, `${orderId}|${paymentId}`), signature);
}

/* For subscriptions Razorpay signs "payment_id|subscription_id" (the reverse of the order flow). */
export function verifySubscriptionSignature(subscriptionId: string, paymentId: string, signature: string) {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return false;
  return safeEqual(hmacHex(secret, `${paymentId}|${subscriptionId}`), signature);
}

export function verifyWebhookSignature(rawBody: string, signature: string) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || secret.includes("REPLACE")) return false;
  return safeEqual(hmacHex(secret, rawBody), signature);
}

const METHOD_LABELS: Record<string, string> = {
  upi: "UPI",
  card: "Card",
  netbanking: "Net banking",
  wallet: "Wallet",
  emi: "EMI",
  paylater: "Pay later",
  cardless_emi: "EMI",
  bank_transfer: "Bank transfer",
};

export function methodLabel(method?: string | null) {
  if (!method) return null;
  return METHOD_LABELS[method] || method;
}
