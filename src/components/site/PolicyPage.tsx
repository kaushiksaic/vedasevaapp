import Link from "next/link";
import Footer from "@/components/site/Footer";
import Header from "@/components/site/Header";
import { POLICY_LINKS, SITE } from "@/lib/site";

export const POLICY_UPDATED = "6 December 2026";

/* Shared shell for the Terms, Privacy, Refund, Shipping and Contact pages. */
export default function PolicyPage(props: { eyebrow: string; title: string; intro?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="seva">
      <Header
        homeHref="/"
        title={SITE.trust}
        subtitle={`Vedamātā · ${SITE.org}`}
        links={[
          { href: "/", label: "← Vedamātā" },
          { href: "/seva-trust", label: "Seva Trust" },
          { href: "/contact", label: "Contact" },
          { href: "/seva-trust#donate", label: "Donate", className: "btn sun" },
        ]}
      />
      <main>
        <section className="legal">
          <div className="wrap">
            <div className="eyebrow">{props.eyebrow}</div>
            <h1>{props.title}</h1>
            <p className="upd">Last updated: {POLICY_UPDATED}</p>
            {props.intro && <div className="intro">{props.intro}</div>}
            <article>{props.children}</article>
            <nav className="others" aria-label="Policies">
              {POLICY_LINKS.map((l) => (
                <Link key={l.href} href={l.href}>
                  {l.label}
                </Link>
              ))}
            </nav>
          </div>
        </section>
      </main>
      <Footer
        text={`© ${new Date().getFullYear()} ${SITE.trust} · ${SITE.city} · ${SITE.phone} · ${SITE.policyEmail}`}
        links={[
          { href: "/", label: "Vedamātā home" },
          { href: "/seva-trust", label: "Seva Trust" },
        ]}
      />
    </div>
  );
}

/* Contact line used inside the policies. */
export function ContactLine() {
  return (
    <>
      {SITE.trust}, {SITE.address || SITE.city} · Phone <a href={`tel:+91${SITE.phone}`}>+91 {SITE.phone}</a> · Email{" "}
      <a href={`mailto:${SITE.policyEmail}`}>{SITE.policyEmail}</a>
    </>
  );
}
