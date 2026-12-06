import type { Metadata } from "next";
import PolicyPage, { ContactLine } from "@/components/site/PolicyPage";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: `How ${SITE.trust} collects, uses and protects your personal information.`,
  alternates: { canonical: "/privacy-policy" },
};

export default function PrivacyPage() {
  return (
    <PolicyPage
      eyebrow="Policies"
      title="Privacy Policy"
      intro={
        <p>
          {SITE.trust} respects your privacy. This policy explains what personal information we collect through this website, why we
          collect it, and how we protect it.
        </p>
      }
    >
      <h2>1. Information we collect</h2>
      <p>When you donate, we collect:</p>
      <ul>
        <li>Your name, date of birth, gothram (optional) and city</li>
        <li>Your phone number and email address</li>
        <li>The seva you chose, the amount, and whether it is a one-time or monthly donation</li>
        <li>
          Payment references from Razorpay (order, payment and subscription IDs, payment method such as UPI or card, and payment
          status)
        </li>
        <li>Technical information such as your IP address and browser type, used to prevent fraud and abuse</li>
      </ul>
      <p>
        When you use the contact or class enquiry form, we collect the details you enter, such as your name, phone number, email and
        message.
      </p>
      <p>
        <b>We do not collect or store your card number, CVV, UPI PIN or bank login details.</b> These are entered directly on
        Razorpay’s secure checkout.
      </p>

      <h2>2. How we use your information</h2>
      <ul>
        <li>To process your donation and confirm whether the payment succeeded</li>
        <li>To manage monthly auto-pay donations and record each monthly debit</li>
        <li>To issue receipts and keep accounting and tax records required by law</li>
        <li>To contact you about your donation, a class enquiry, or a question you asked us</li>
      </ul>
      <p>We do not sell, rent or trade your personal information, and we do not use it for third-party advertising.</p>

      <h2>3. Sharing of information</h2>
      <p>We share your information only:</p>
      <ul>
        <li>With Razorpay, our payment gateway, to process payments and mandates</li>
        <li>With our hosting provider, which stores the website and database on our behalf</li>
        <li>With auditors, tax authorities or other government bodies when the law requires it</li>
      </ul>

      <h2>4. Cookies</h2>
      <p>
        The public website does not use advertising or analytics cookies. Only strictly necessary cookies are used, for example to keep
        Trust administrators signed in to the admin area. Razorpay’s checkout may set its own cookies to process payments securely.
      </p>

      <h2>5. Data security and retention</h2>
      <p>
        Your information is stored on secured servers, sent over encrypted (HTTPS) connections, and is accessible only to authorised
        Trust administrators. We keep donation records for as long as required under Indian accounting and tax laws, and other
        information only for as long as it is needed for the purposes above.
      </p>

      <h2>6. Your choices and rights</h2>
      <p>
        You may ask us to see, correct or update the personal information we hold about you, or to delete information we are not
        required by law to keep. You may also withdraw consent to being contacted. To do so, write to us using the details below. We
        will respond within a reasonable time, in line with the Digital Personal Data Protection Act, 2023.
      </p>

      <h2>7. Children</h2>
      <p>Donations should be made by adults. If a minor attends classes, a parent or guardian should provide the contact details.</p>

      <h2>8. Changes to this policy</h2>
      <p>We may update this policy from time to time. The date at the top of this page shows when it was last changed.</p>

      <h2>9. Contact</h2>
      <p>
        For privacy questions or requests: <ContactLine />
      </p>
    </PolicyPage>
  );
}
