import type { Metadata } from "next";
import PolicyPage, { ContactLine } from "@/components/site/PolicyPage";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Shipping and Exchange Policy",
  description: `${SITE.trust} accepts donations only and does not ship physical goods.`,
  alternates: { canonical: "/shipping-policy" },
};

export default function ShippingPage() {
  return (
    <PolicyPage
      eyebrow="Policies"
      title="Shipping and Exchange Policy"
      intro={
        <p>
          {SITE.trust} accepts donations for charitable seva. We do not sell or ship any physical products through this website.
        </p>
      }
    >
      <h2>1. Shipping</h2>
      <p>
        <b>Shipping is not applicable.</b> No physical goods are sold or delivered through this website. Vedic classes are free and
        are conducted online or in person, as described on the website.
      </p>

      <h2>2. Delivery of confirmations and receipts</h2>
      <ul>
        <li>
          After a successful donation, a confirmation is shown on screen immediately, and Razorpay emails a payment receipt to the
          email address you provided.
        </li>
        <li>For monthly donations, a confirmation is sent for each successful monthly debit.</li>
        <li>
          If you need a donation receipt from the Trust (for example, for tax purposes once 80G details are available), write to us and
          we will email it within 7 working days.
        </li>
      </ul>

      <h2>3. Exchange</h2>
      <p>
        <b>Exchange is not applicable</b>, because there are no products. If you selected the wrong seva or amount, please see our{" "}
        <a href="/refund-policy">Cancellation and Refund Policy</a> or contact us so that we can help.
      </p>

      <h2>4. Contact</h2>
      <p>
        <ContactLine />
      </p>
    </PolicyPage>
  );
}
