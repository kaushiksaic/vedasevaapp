import type { Metadata } from "next";
import PolicyPage, { ContactLine } from "@/components/site/PolicyPage";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Cancellation and Refund Policy",
  description: `Cancellation of monthly donations and refunds for donations made to ${SITE.trust}.`,
  alternates: { canonical: "/refund-policy" },
};

export default function RefundPage() {
  return (
    <PolicyPage
      eyebrow="Policies"
      title="Cancellation and Refund Policy"
      intro={
        <p>
          Donations to {SITE.trust} are voluntary offerings towards charitable seva. This policy explains when a donation can be
          refunded and how to cancel a monthly donation.
        </p>
      }
    >
      <h2>1. One-time donations</h2>
      <p>
        Donations are generally <b>not refundable</b> once the payment is successful, because they are applied to the Trust’s
        charitable activities. We will, however, refund a donation in these cases:
      </p>
      <ul>
        <li>You were charged more than once for the same donation (duplicate payment)</li>
        <li>An amount different from the one you entered was debited</li>
        <li>The payment was made without your authorisation (please also report this to your bank)</li>
        <li>A technical error on our side caused an incorrect debit</li>
      </ul>

      <h2>2. Monthly auto-pay donations: cancellation</h2>
      <ul>
        <li>You can cancel a monthly donation at any time. There is no minimum period and no cancellation fee.</li>
        <li>
          <b>To cancel</b>, revoke the mandate in your UPI app (for UPI Autopay), in net banking or by contacting your bank (for
          e-mandates), or with your card issuer (for card mandates). You may also write to us at{" "}
          <a href={`mailto:${SITE.policyEmail}`}>{SITE.policyEmail}</a> with your name, phone number and payment ID, and we will cancel it for you.
        </li>
        <li>
          Cancellation stops all future debits. If you cancel at least 24 hours before the next scheduled debit, that debit will not
          take place.
        </li>
        <li>Monthly debits that were made before the cancellation are not refundable, except in the cases listed in section 1.</li>
        <li>If a monthly debit fails, the payment gateway may retry it a few times. No amount is taken for failed attempts.</li>
      </ul>

      <h2>3. Failed payments</h2>
      <p>
        If money was debited from your account but the payment shows as failed, no request is needed. The amount is automatically
        returned to your account by your bank or the payment gateway, usually within 5 to 7 working days.
      </p>

      <h2>4. How to request a refund</h2>
      <p>
        Write to <a href={`mailto:${SITE.policyEmail}`}>{SITE.policyEmail}</a> within <b>7 days</b> of the payment, with your name, phone number,
        donation amount, date, and the Razorpay payment ID (shown on the confirmation page and in the Razorpay email receipt).
      </p>
      <p>
        We will review the request and reply within 3 working days. Approved refunds are made to the original payment method (the same
        UPI ID, card or bank account) within <b>7 to 10 working days</b> of approval. The time for the amount to show in your account
        depends on your bank.
      </p>

      <h2>5. Contact</h2>
      <p>
        <ContactLine />
      </p>
    </PolicyPage>
  );
}
