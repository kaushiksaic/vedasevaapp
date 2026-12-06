import type { Metadata } from "next";
import Link from "next/link";
import PolicyPage, { ContactLine } from "@/components/site/PolicyPage";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms and Conditions",
  description: `Terms and conditions for using ${SITE.url.replace(/^https?:\/\//, "")} and donating to ${SITE.trust}.`,
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <PolicyPage
      eyebrow="Policies"
      title="Terms and Conditions"
      intro={
        <p>
          This website is operated by {SITE.trust} (“the Trust”, “we”, “us”), which supports the work of {SITE.org}. By using this
          website or making a donation, you agree to these terms.
        </p>
      }
    >
      <h2>1. About the Trust and this website</h2>
      <p>
        The Trust is a non-profit organisation with its office at {SITE.address}. It supports free Vedic education, Gou Seva, Dharma Prachara and
        related activities. Vedic classes offered through this website are free of cost. The Trust does not sell any goods or
        commercial services through this website.
      </p>

      <h2>2. Donations</h2>
      <ul>
        <li>All donations are voluntary contributions to the Trust and are not payment for any goods or services.</li>
        <li>
          Donations are used for the seva you choose. Where a specific seva is fully funded or cannot be carried out, the Trust may
          apply the donation to its other charitable activities.
        </li>
        <li>
          You must provide accurate details (name, date of birth, city, phone and email) when donating. These are used for receipts
          and our records.
        </li>
        <li>
          The minimum donation is ₹1. The Trust may decline or refund a donation at its discretion, for example where it cannot verify
          the source of funds.
        </li>
        <li>
          Information about tax exemption (80G) will be published on the <Link href="/seva-trust">Seva Trust page</Link> once
          available. Until then, donations should not be assumed to be tax-deductible.
        </li>
      </ul>

      <h2>3. Monthly auto-pay donations</h2>
      <ul>
        <li>
          If you choose a monthly donation, you authorise the Trust, through its payment gateway Razorpay, to debit the amount you
          selected once a month using a UPI Autopay, card or bank (e-mandate) mandate that you approve.
        </li>
        <li>The first debit may take place at the time you set up the mandate. Later debits take place on or around the same date each month.</li>
        <li>Your bank, card issuer or UPI app will notify you before each debit, as required by RBI rules.</li>
        <li>
          You can stop future debits at any time by cancelling the mandate in your UPI app, net banking or with your bank, or by
          writing to us. See our <Link href="/refund-policy">Cancellation and Refund Policy</Link>.
        </li>
      </ul>

      <h2>4. Payments</h2>
      <p>
        Online payments are processed by Razorpay Software Private Limited. Your card, UPI and bank details are entered on Razorpay’s
        secure checkout and are never collected or stored by the Trust. Your use of the payment gateway is also subject to Razorpay’s
        own terms and policies. The Trust is not responsible for delays or failures caused by banks, card networks, UPI apps or the
        payment gateway.
      </p>

      <h2>5. Use of the website</h2>
      <ul>
        <li>You agree not to misuse the website, attempt to gain unauthorised access to it, or interfere with its operation.</li>
        <li>
          Text, images, audio and other content on this website belong to the Trust or {SITE.org}, or are used with permission. They
          may not be copied for commercial use without written permission.
        </li>
        <li>Content on the website is provided for information and learning. We try to keep it accurate but do not guarantee that it is complete or error-free.</li>
      </ul>

      <h2>6. Limitation of liability</h2>
      <p>
        To the extent permitted by law, the Trust is not liable for any indirect or consequential loss arising from the use of this
        website. Our total liability in connection with any donation is limited to the amount of that donation.
      </p>

      <h2>7. Governing law</h2>
      <p>
        These terms are governed by the laws of India. Any dispute is subject to the exclusive jurisdiction of the courts at Hyderabad, Telangana.
      </p>

      <h2>8. Changes to these terms</h2>
      <p>
        We may update these terms from time to time. The date at the top of this page shows when they were last changed. Donations are
        governed by the terms in force on the date of the donation.
      </p>

      <h2>9. Contact</h2>
      <p>
        <ContactLine />
      </p>
    </PolicyPage>
  );
}
