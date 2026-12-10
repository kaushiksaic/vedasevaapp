"use client";

import { useEffect, useRef, useState } from "react";
import { MAX_AMOUNT_RUPEES, MIN_AMOUNT_RUPEES, PURPOSES, PURPOSE_LABELS } from "@/lib/purposes";
import { SITE, TRUST_DETAILS } from "@/lib/site";
import { inr } from "./events";

type Frequency = "once" | "monthly";
type Field = "amountRupees" | "purpose" | "purposeNote" | "name" | "dob" | "city" | "phone" | "email" | "agree";
type Errors = Partial<Record<Field, string>>;

type OrderResponse = {
  ok: boolean;
  code?: string;
  message?: string;
  errors?: Errors;
  keyId: string;
  orderId?: string;
  subscriptionId?: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  callbackUrl: string;
  prefill: { name: string; email: string; contact: string };
  notes: Record<string, string>;
};

type RazorpayInstance = { open: () => void; on: (event: string, cb: (r: unknown) => void) => void };
declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

let checkoutPromise: Promise<void> | null = null;
function loadCheckout() {
  if (window.Razorpay) return Promise.resolve();
  if (!checkoutPromise) {
    checkoutPromise = new Promise<void>((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "https://checkout.razorpay.com/v1/checkout.js";
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => {
        checkoutPromise = null;
        reject(new Error("checkout.js failed to load"));
      };
      document.body.appendChild(s);
    });
  }
  return checkoutPromise;
}

const EMPTY = { name: "", dob: "", city: "", gothram: "", phone: "", email: "" };

export default function DonationForm() {
  const [freq, setFreq] = useState<Frequency>("once");
  const [amount, setAmount] = useState("");
  const [purpose, setPurpose] = useState("");
  const [purposeNote, setPurposeNote] = useState("");
  const [donor, setDonor] = useState(EMPTY);
  const [agree, setAgree] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState("");
  const [today, setToday] = useState<string>();
  const formRef = useRef<HTMLFormElement>(null);
  const dlgRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = new Date();
    setToday(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`);
    if (new URLSearchParams(window.location.search).get("payment") === "unknown") {
      setAlert(`We could not match that payment to a donation. If money was debited, please write to ${SITE.email}.`);
    }
  }, []);

  const amt = Number(amount) || 0;
  const monthly = freq === "monthly";
  const clear = (f: Field) => errors[f] && setErrors((e) => ({ ...e, [f]: undefined }));
  const setD = (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setDonor((d) => ({ ...d, [k]: e.target.value }));
    clear(k as Field);
  };

  function validate(): Errors {
    const e: Errors = {};
    if (!amt || amt < MIN_AMOUNT_RUPEES || amt > MAX_AMOUNT_RUPEES)
      e.amountRupees = `Please enter an amount between ${inr(MIN_AMOUNT_RUPEES)} and ${inr(MAX_AMOUNT_RUPEES)}`;
    if (!purpose) e.purpose = "Please choose a seva";
    if (purpose === "other_seva" && purposeNote.trim().length < 2) e.purposeNote = "Please tell us which seva";
    if (donor.name.trim().length < 2) e.name = "Please provide your name";
    if (!donor.dob || (today && donor.dob > today)) e.dob = "Please provide a valid date of birth";
    if (donor.city.trim().length < 2) e.city = "Please provide your city";
    const digits = donor.phone.replace(/\D/g, "").length;
    if (digits < 10 || digits > 15) e.phone = "Please provide a valid phone number";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(donor.email.trim())) e.email = "Please provide a valid email";
    if (!agree) e.agree = "Please accept to continue";
    return e;
  }

  function focusFirstError() {
    requestAnimationFrame(() => {
      const el = formRef.current?.querySelector(".bad, .purp-err, #agerr");
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setAlert("");
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length) return focusFirstError();

    setBusy(true);
    loadCheckout().catch(() => {});
    try {
      const res = await fetch(monthly ? "/api/donations/subscribe" : "/api/donations/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...donor, amount, purpose, purposeNote }),
      });
      const data = (await res.json().catch(() => ({ ok: false }))) as OrderResponse;
      if (!data.ok) {
        setBusy(false);
        if (data.errors) {
          setErrors(data.errors);
          return focusFirstError();
        }
        if (data.code === "not_configured") return dlgRef.current?.showModal();
        return setAlert(data.message || "Something went wrong. Please try again.");
      }

      await loadCheckout();
      if (!window.Razorpay) throw new Error("Razorpay unavailable");
      const rzp = new window.Razorpay({
        key: data.keyId,
        ...(data.subscriptionId
          ? { subscription_id: data.subscriptionId }
          : { order_id: data.orderId, amount: data.amount, currency: data.currency }),
        name: data.name,
        description: data.description,
        image: SITE.logo,
        prefill: data.prefill,
        notes: data.notes,
        theme: { color: "#1F4D3F" },
        callback_url: data.callbackUrl,
        redirect: true,
        modal: {
          ondismiss: () => {
            setBusy(false);
            setAlert("Payment was not completed. You can try again whenever you are ready.");
          },
        },
      });
      rzp.open();
    } catch {
      setBusy(false);
      setAlert("We could not open the payment gateway. Please check your connection and try again.");
    }
  }

  const cls = (f: Field, extra = "") => `f${extra}${errors[f] ? " bad" : ""}`;
  const purposeLabel = purpose ? PURPOSE_LABELS[purpose] + (purpose === "other_seva" && purposeNote.trim() ? `: ${purposeNote.trim()}` : "") : "Choose a seva";

  return (
    <div className="d-grid">
      <form className="card rv" ref={formRef} noValidate onSubmit={submit} onFocus={() => loadCheckout().catch(() => {})}>
        <div className="blk">
          <h3><span>1</span>Choose your seva</h3>
          <div className="purp" role="radiogroup" aria-label="Seva">
            {PURPOSES.map((p) => (
              <label key={p.code}>
                <input
                  type="radio"
                  name="purpose"
                  value={p.code}
                  checked={purpose === p.code}
                  onChange={() => {
                    setPurpose(p.code);
                    clear("purpose");
                  }}
                />
                <div>
                  <b>{p.label}</b>
                  <small>{p.desc}</small>
                </div>
              </label>
            ))}
          </div>
          {errors.purpose && <span className="purp-err">{errors.purpose}</span>}
          {purpose === "other_seva" && (
            <div className={cls("purposeNote")} style={{ marginTop: 14 }}>
              <label htmlFor="dpn">Which seva? *</label>
              <input
                id="dpn"
                maxLength={200}
                placeholder="e.g. Annadanam, temple festival, a specific event"
                value={purposeNote}
                onChange={(e) => {
                  setPurposeNote(e.target.value);
                  clear("purposeNote");
                }}
              />
              <span className="err">{errors.purposeNote}</span>
            </div>
          )}
        </div>

        <div className="blk">
          <h3><span>2</span>Your offering</h3>
          <div className="purp freq" role="radiogroup" aria-label="How often" style={{ marginBottom: 14 }}>
            {(
              [
                ["once", "One-time", "Give once"],
                ["monthly", "Monthly auto-pay", "Debited every month via UPI Autopay, card or bank mandate"],
              ] as const
            ).map(([v, label, desc]) => (
              <label key={v}>
                <input type="radio" name="freq" value={v} checked={freq === v} onChange={() => setFreq(v)} />
                <div>
                  <b>{label}</b>
                  <small>{desc}</small>
                </div>
              </label>
            ))}
          </div>
          <div className={cls("amountRupees")}>
            <label htmlFor="amt">{monthly ? "Amount per month *" : "Amount *"}</label>
            <div className="rupee">
              <input
                id="amt"
                inputMode="numeric"
                autoComplete="off"
                placeholder="Enter amount in rupees"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value.replace(/\D/g, "").replace(/^0+/, "").slice(0, 7));
                  clear("amountRupees");
                }}
              />
            </div>
            <span className="err">{errors.amountRupees}</span>
          </div>
        </div>

        <div className="blk" id="donor-details">
          <h3><span>3</span>Your details</h3>
          <div className="fg">
            <div className={cls("name", " full")}>
              <label htmlFor="dn">Full name *</label>
              <input id="dn" autoComplete="name" maxLength={120} value={donor.name} onChange={setD("name")} />
              <span className="err">{errors.name}</span>
            </div>
            <div className={cls("dob")}>
              <label htmlFor="ddob">Date of birth *</label>
              <input id="ddob" type="date" autoComplete="bday" min="1900-01-01" max={today} value={donor.dob} onChange={setD("dob")} />
              <span className="err">{errors.dob}</span>
            </div>
            <div className="f">
              <label htmlFor="dg">Gothram <small>(optional)</small></label>
              <input id="dg" maxLength={80} value={donor.gothram} onChange={setD("gothram")} />
            </div>
            <div className={cls("city")}>
              <label htmlFor="dc">City *</label>
              <input id="dc" autoComplete="address-level2" maxLength={80} value={donor.city} onChange={setD("city")} />
              <span className="err">{errors.city}</span>
            </div>
            <div className={cls("phone")}>
              <label htmlFor="dp">Phone *</label>
              <input id="dp" type="tel" autoComplete="tel" maxLength={20} value={donor.phone} onChange={setD("phone")} />
              <span className="err">{errors.phone}</span>
            </div>
            <div className={cls("email", " full")}>
              <label htmlFor="de">Email ID *</label>
              <input id="de" type="email" autoComplete="email" maxLength={160} value={donor.email} onChange={setD("email")} />
              <span className="err">{errors.email}</span>
            </div>
          </div>
          <div className="checks" style={{ marginTop: 16 }}>
            <label className="ck">
              <input
                type="checkbox"
                checked={agree}
                onChange={(e) => {
                  setAgree(e.target.checked);
                  clear("agree");
                }}
              />
              <span>
                I agree to the Trust contacting me about this donation.
                {monthly && (
                  <>
                    {" "}
                    I authorise a debit of {amt ? inr(amt) : "this amount"} every month until I cancel the mandate from my UPI app
                    or bank.
                  </>
                )}{" "}
                <b style={{ color: "var(--kumkum)" }}>*</b>
              </span>
            </label>
            {errors.agree && (
              <span id="agerr" style={{ color: "var(--kumkum)", fontSize: ".8rem" }}>
                {errors.agree}
              </span>
            )}
          </div>
        </div>

        {alert && (
          <div className="form-alert" role="alert">
            {alert}
          </div>
        )}
        <button className="btn sun lg" type="submit" disabled={busy}>
          {busy
            ? "Opening secure payment…"
            : monthly
              ? amt
                ? `Set up ${inr(amt)} / month auto-pay →`
                : "Set up monthly auto-pay →"
              : amt
                ? `Proceed to pay ${inr(amt)} securely →`
                : "Proceed to secure payment →"}
        </button>
      </form>

      <aside className="side">
        <div className="sum rv">
          <div className="deva">सेवा</div>
          <p>Your seva</p>
          <div className="big">
            {amt ? inr(amt) : "₹ —"}
            {monthly && <small style={{ fontSize: "1.1rem", color: "#b9c6bb" }}> / month</small>}
          </div>
          <p>{purposeLabel}</p>
          <hr />
          <ul>
            <li>Secure payment via Razorpay</li>
            {monthly ? (
              <>
                <li>Approve once; debited automatically every month</li>
                <li>Cancel any time from your UPI app or bank</li>
              </>
            ) : (
              <li>UPI, cards, net banking and wallets</li>
            )}
            <li>Taught free of cost, always</li>
          </ul>
        </div>
        {Object.values(TRUST_DETAILS.bank).some(Boolean) && <BankBox />}
      </aside>

      <dialog className="gw" ref={dlgRef}>
        <h3>Payments are not live yet</h3>
        <p style={{ color: "var(--ink-2)" }}>
          The Razorpay keys have not been configured on the server. Your details were not saved. Please try again later or write to{" "}
          {SITE.email}.
        </p>
        <div className="row">
          <button className="btn ghost" type="button" onClick={() => dlgRef.current?.close()}>
            Close
          </button>
        </div>
      </dialog>
    </div>
  );
}

function BankBox() {
  const b = TRUST_DETAILS.bank;
  const [copied, setCopied] = useState("");
  const val = (v: string) => (v ? <b>{v}</b> : <b className="ph">[to be added]</b>);
  return (
    <div className="bank rv">
      <h3>Prefer a direct transfer?</h3>
      <div><span>Account name</span>{val(b.accountName)}</div>
      <div><span>Account no.</span>{val(b.accountNo)}</div>
      <div><span>IFSC</span>{val(b.ifsc)}</div>
      <div><span>UPI ID</span>{val(b.upi)}</div>
      <button
        type="button"
        disabled={!b.upi}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(b.upi);
            setCopied("Copied");
          } catch {
            setCopied("Copy not available");
          }
          setTimeout(() => setCopied(""), 1800);
        }}
      >
        {copied || "Copy UPI ID"}
      </button>
    </div>
  );
}
