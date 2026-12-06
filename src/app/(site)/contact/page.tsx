import type { Metadata } from "next";
import Link from "next/link";
import PolicyPage from "@/components/site/PolicyPage";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact Us",
  description: `Contact ${SITE.trust} and ${SITE.org}: phone, email and address.`,
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <PolicyPage
      eyebrow="Get in touch"
      title="Contact Us"
      intro={<p>For questions about donations, monthly auto-pay, refunds, receipts or Vedic classes, please reach us at:</p>}
    >
      <dl className="contact">
        <dt>Organisation</dt>
        <dd>
          {SITE.trust}
          <br />
          <small>supporting {SITE.org}</small>
        </dd>
        <dt>Address</dt>
        <dd>{SITE.address || SITE.city}</dd>
        <dt>Phone</dt>
        <dd>
          <a href={`tel:+91${SITE.phone}`}>+91 {SITE.phone}</a>
        </dd>
        <dt>Email</dt>
        <dd>
          <a href={`mailto:${SITE.policyEmail}`}>{SITE.policyEmail}</a>
        </dd>
      </dl>

      <h2>Donations and payments</h2>
      <p>
        Please include your name, phone number, donation date and the Razorpay payment ID when writing about a donation. We reply to
        payment queries within 3 working days.
      </p>

      <h2>Vedic classes</h2>
      <p>
        To join a class, use the <Link href="/#contact">enquiry form on the home page</Link> or call us.
      </p>
    </PolicyPage>
  );
}
