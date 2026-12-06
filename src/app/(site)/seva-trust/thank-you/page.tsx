import type { Metadata } from "next";
import Link from "next/link";
import AutoRefresh from "@/components/seva/AutoRefresh";
import Footer from "@/components/site/Footer";
import Header from "@/components/site/Header";
import { findByPublicId, purposeText, receiptNo } from "@/lib/donations";
import { findRecurringByPublicId, recurringRef } from "@/lib/recurring";
import { SITE } from "@/lib/site";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Thank you for your seva",
  robots: { index: false, follow: false },
};

const fmt = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

const fmtDay = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" });

export default async function ThankYouPage({ searchParams }: { searchParams: Promise<{ ref?: string; sub?: string }> }) {
  const { ref, sub } = await searchParams;
  if (sub) return <Shell>{await monthlyBody(sub)}</Shell>;

  const d = ref ? await findByPublicId(ref) : null;
  const amount = d ? "₹" + (Number(d.amount_paise) / 100).toLocaleString("en-IN") : "";

  let body: React.ReactNode;
  if (!d) {
    body = (
      <>
        <div className="deva big">ॐ</div>
        <h1>We could not find that donation.</h1>
        <p className="lead">If money was debited from your account, please write to {SITE.email} and we will help.</p>
      </>
    );
  } else if (d.status === "paid") {
    body = (
      <>
        <div className="deva big">धन्यवादः</div>
        <h1>Thank you for your seva, {d.donor_name.split(" ")[0]}.</h1>
        <p className="lead">
          Your offering of {amount} towards {purposeText(d.purpose, d.purpose_note)} has been received. Razorpay will email you a
          payment receipt.
        </p>
      </>
    );
  } else if (d.status === "created") {
    body = (
      <>
        <AutoRefresh />
        <div className="deva big">ॐ</div>
        <h1>Confirming your payment…</h1>
        <p className="lead">
          We are waiting for confirmation from the payment gateway. This page refreshes on its own. If you closed the payment window,
          no money has been taken and you can try again.
        </p>
      </>
    );
  } else {
    body = (
      <>
        <div className="deva big">ॐ</div>
        <h1>The payment did not go through.</h1>
        <p className="lead">
          {d.failure_reason ? `${d.failure_reason}. ` : ""}No money has been taken for this attempt. If an amount was debited, it is
          refunded automatically by your bank.
        </p>
      </>
    );
  }

  return (
    <Shell>
      {body}
      {d && (
        <div className="leaf" style={{ padding: "26px 56px", marginTop: 30 }}>
          <dl className="glance" style={{ marginTop: 0 }}>
            <dt>Reference</dt><dd>{receiptNo(d.id)}</dd>
            <dt>Seva</dt><dd>{purposeText(d.purpose, d.purpose_note)}</dd>
            <dt>Amount</dt><dd>{amount}</dd>
            <dt>Date</dt><dd>{fmt.format(d.paid_at ?? d.created_at)}</dd>
            {d.razorpay_payment_id && (
              <>
                <dt>Payment ID</dt><dd>{d.razorpay_payment_id}</dd>
              </>
            )}
            {d.payment_method && (
              <>
                <dt>Paid via</dt><dd>{d.payment_method}</dd>
              </>
            )}
          </dl>
        </div>
      )}
      <div className="cta">
        {d && d.status !== "paid" && d.status !== "created" ? (
          <Link className="btn sun" href="/seva-trust#donate">Try again →</Link>
        ) : null}
        <Link className="btn ghost" href="/">Back to Vedamātā</Link>
      </div>
    </Shell>
  );
}

async function monthlyBody(publicId: string) {
  const r = await findRecurringByPublicId(publicId);
  if (!r) {
    return (
      <>
        <div className="deva big">ॐ</div>
        <h1>We could not find that monthly seva.</h1>
        <p className="lead">If money was debited from your account, please write to {SITE.email} and we will help.</p>
        <div className="cta">
          <Link className="btn ghost" href="/">Back to Vedamātā</Link>
        </div>
      </>
    );
  }

  const amount = "₹" + (Number(r.amount_paise) / 100).toLocaleString("en-IN");
  const seva = purposeText(r.purpose, r.purpose_note);
  const live = r.status === "authenticated" || r.status === "active";
  const failed = !live && r.status !== "created";

  let head: React.ReactNode;
  if (live) {
    head = (
      <>
        <div className="deva big">धन्यवादः</div>
        <h1>Your monthly seva is set up, {r.donor_name.split(" ")[0]}.</h1>
        <p className="lead">
          {amount} will be offered towards {seva} every month.{" "}
          {r.first_payment_id ? "This month's offering has been received." : "The first debit will appear shortly."} You will be
          notified before each debit, and you can stop it any time from your UPI app or bank.
        </p>
      </>
    );
  } else if (!failed) {
    head = (
      <>
        <AutoRefresh />
        <div className="deva big">ॐ</div>
        <h1>Confirming your monthly mandate…</h1>
        <p className="lead">
          We are waiting for confirmation from the payment gateway. This page refreshes on its own. If you closed the payment window,
          no mandate has been set up and you can try again.
        </p>
      </>
    );
  } else {
    head = (
      <>
        <div className="deva big">ॐ</div>
        <h1>The monthly auto-pay was not set up.</h1>
        <p className="lead">
          {r.failure_reason ? `${r.failure_reason}. ` : ""}No mandate is active for this attempt. If an amount was debited, it is
          refunded automatically by your bank.
        </p>
      </>
    );
  }

  return (
    <>
      {head}
      <div className="leaf" style={{ padding: "26px 56px", marginTop: 30 }}>
        <dl className="glance" style={{ marginTop: 0 }}>
          <dt>Reference</dt><dd>{recurringRef(r.id)}</dd>
          <dt>Seva</dt><dd>{seva}</dd>
          <dt>Amount</dt><dd>{amount} / month</dd>
          <dt>Started</dt><dd>{fmt.format(r.first_paid_at ?? r.created_at)}</dd>
          {live && r.next_charge_at && (
            <>
              <dt>Next debit</dt><dd>{fmtDay.format(r.next_charge_at)}</dd>
            </>
          )}
          {r.first_payment_id && (
            <>
              <dt>Payment ID</dt><dd>{r.first_payment_id}</dd>
            </>
          )}
          {r.payment_method && (
            <>
              <dt>Paid via</dt><dd>{r.payment_method}</dd>
            </>
          )}
        </dl>
      </div>
      <div className="cta">
        {failed ? <Link className="btn sun" href="/seva-trust#donate">Try again →</Link> : null}
        <Link className="btn ghost" href="/">Back to Vedamātā</Link>
      </div>
    </>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="seva">
      <Header
        homeHref="/"
        title={SITE.trust}
        subtitle={`Vedamātā · ${SITE.org}`}
        links={[
          { href: "/", label: "← Vedamātā" },
          { href: "/seva-trust", label: "Seva Trust" },
          { href: "/seva-trust#donate", label: "Donate", className: "btn sun" },
        ]}
      />
      <main>
        <section className="donate" style={{ minHeight: "70vh" }}>
          <div className="wrap result">{children}</div>
        </section>
      </main>
      <Footer text={`© ${new Date().getFullYear()} ${SITE.trust} · ${SITE.email}`} links={[{ href: "/seva-trust", label: "Seva Trust" }]} />
    </div>
  );
}
