import type { Metadata } from "next";
import AboutTabs from "@/components/seva/AboutTabs";
import DonationForm from "@/components/seva/DonationForm";
import FundSplit from "@/components/seva/FundSplit";
import MobileDonateBar from "@/components/seva/MobileDonateBar";
import Footer from "@/components/site/Footer";
import Header from "@/components/site/Header";
import JsonLd from "@/components/site/JsonLd";
import { SITE, TRUST_DETAILS } from "@/lib/site";

const TITLE = "Vedamata Seva Trust | Support free Vedic education";
const DESCRIPTION =
  "Vedamata Seva Trust supports free Vedic education, Gou Seva, Dharma Prachara and the transmission of Vedam. Donate securely online.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/seva-trust" },
  openGraph: { url: "/seva-trust", title: TITLE, description: DESCRIPTION },
};

const NAV = [
  { href: "/", label: "← Vedamātā" },
  { href: "#about", label: "About" },
  { href: "#activities", label: "Activities" },
  { href: "#impact", label: "Impact" },
  { href: "#trustees", label: "Trustees" },
  { href: "#faq", label: "FAQ" },
  { href: "#donate", label: "Donate", className: "btn sun" },
];

const FAQ: [string, string][] = [
  [
    "Is my donation eligible for tax benefits?",
    "The Trust’s 80G details will be published here once available. Please write to us if you need a receipt for tax purposes.",
  ],
  [
    "Is the payment secure?",
    "Payment is completed on Razorpay’s secure checkout. This website never collects or stores your card, UPI or bank details.",
  ],
  ["Which payment methods can I use?", "UPI, debit and credit cards, net banking and popular wallets, all through Razorpay."],
  [
    "Can I give to a seva that is not listed?",
    "Yes. Choose “Other Sevas” in the form and tell us which seva you would like your offering to support.",
  ],
  ["Will I get a receipt?", "Razorpay emails a payment receipt to the address you provide as soon as the payment succeeds."],
];

const jsonLd = [
  {
    "@context": "https://schema.org",
    "@type": "NGO",
    name: SITE.trust,
    url: `${SITE.url}/seva-trust`,
    logo: SITE.logo,
    email: SITE.email,
    telephone: `+91-${SITE.phone}`,
    address: {
      "@type": "PostalAddress",
      streetAddress: "10/9A, 1st Floor, Janapriya Bungalow, Dowton Road, Macha Bolarum",
      addressLocality: "Secunderabad",
      addressRegion: "Telangana",
      postalCode: "500010",
      addressCountry: "IN",
    },
    parentOrganization: { "@type": "EducationalOrganization", name: SITE.org, url: SITE.url },
    description: DESCRIPTION,
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
  },
];

const ph = (v: string, label = "[to be added]") => (v ? v : <span className="ph">{label}</span>);

export default function SevaTrustPage() {
  return (
    <div className="seva">
      <JsonLd data={jsonLd} />
      <Header homeHref="/" title={SITE.trust} subtitle={`Vedamātā · ${SITE.org}`} links={NAV} />

      <main>
        <section className="hero" id="top">
          <div className="wrap hero-copy">
            <div className="sk" lang="sa">ॐ सह नाववतु सह नौ भुनक्तु</div>
            <div className="tr">May we be protected together. May we be nourished together.</div>
            <h1>
              Your seva keeps the Veda <em>free</em> to learn and alive to teach.
            </h1>
            <p className="lead">
              Vedamata Seva Trust supports the free teaching of Vedam, the practice of the Nitya Karmas and the teachers and
              students who carry the tradition forward.
            </p>
            <div className="cta">
              <a className="btn sun" href="#donate">Donate now →</a>
              <a className="btn ghost" href="#about">About the Trust</a>
            </div>
          </div>
        </section>

        <section id="about" style={{ paddingTop: 30 }}>
          <div className="wrap about">
            <div className="rv">
              <div className="eyebrow">About the Trust</div>
              <h2>A seva built on a simple promise.</h2>
              <p className="lead" style={{ marginTop: 14 }}>
                Since 2018, Sri Shankara Vedabhyasa Samithi has taught Vedam without charging a fee, growing from five Shiksharthis to
                150+ students across the world. The Trust exists so that promise can last.
              </p>
              <AboutTabs />
            </div>
            <div className="leaf rv" style={{ padding: "30px 60px" }}>
              <h3>Trust at a glance</h3>
              <dl className="glance">
                <dt>Name</dt><dd>{SITE.trust}</dd>
                <dt>Associated with</dt><dd>{SITE.org}</dd>
                <dt>Founder</dt><dd>Sri Sriram Sharma Kovvali</dd>
                <dt>Registered office</dt><dd>{SITE.address}</dd>
                <dt>Registration no.</dt><dd>{ph(TRUST_DETAILS.registrationNo)}</dd>
                <dt>PAN</dt><dd>{ph(TRUST_DETAILS.pan)}</dd>
                <dt>80G / 12A</dt><dd>{ph(TRUST_DETAILS.taxExemption, "[if applicable]")}</dd>
                <dt>Phone</dt><dd>{SITE.phone}</dd>
                <dt>Email</dt><dd>{SITE.email}</dd>
              </dl>
            </div>
          </div>
        </section>

        <section id="activities" style={{ paddingTop: 20 }}>
          <div className="wrap">
            <div className="eyebrow rv">What the Trust does</div>
            <h2 className="rv" style={{ maxWidth: "20ch" }}>Six ways your seva reaches the classroom.</h2>
            <div className="acts">
              <article className="act rv">
                <div className="n">१</div>
                <h3>Free online Vedabhyasa</h3>
                <p>Structured classes through three levels, open to Shiksharthis across the world.</p>
                <span className="tag">Veda Seva</span>
              </article>
              <article className="act rv">
                <div className="n">२</div>
                <h3>Weekend classes in Delhi</h3>
                <p>In-person study at the Kanchi Kamakoti Cultural Centre, begun on 29 July 2023.</p>
                <span className="tag">Veda Seva</span>
              </article>
              <article className="act rv">
                <div className="n">३</div>
                <h3>Nitya Karma awareness</h3>
                <p>Inspiring Dvijas to take up Sandhyavandanam, Brahmayajnam and daily Swadhyaya at home.</p>
                <span className="tag">Dharma Prachara</span>
              </article>
              <article className="act rv">
                <div className="n">४</div>
                <h3>Guru dakshina &amp; teachers</h3>
                <p>Honouring the teachers who give their time and sustaining their work.</p>
                <span className="tag">Veda Seva</span>
              </article>
              <article className="act rv">
                <div className="n">५</div>
                <h3>Gatherings &amp; recitations</h3>
                <p>Vedic recitation events and festivals that bring students and families together.</p>
                <span className="tag">Dharma Prachara</span>
              </article>
              <article className="act rv">
                <div className="n">६</div>
                <h3>Gou Seva</h3>
                <p>Care, feeding and protection of cows, in keeping with the tradition. <span className="ph">[edit]</span></p>
                <span className="tag">Gou Seva</span>
              </article>
            </div>
          </div>
        </section>

        <section className="impact" id="impact">
          <div className="wrap imp-grid">
            <div className="rv">
              <div className="eyebrow">Impact</div>
              <h2>Growing, one Shiksharthi at a time.</h2>
              <div className="nums">
                <div><b>2018</b><span>Year inaugurated</span></div>
                <div><b data-count="150">150</b><span>+ Shiksharthis</span></div>
                <div><b data-count="3">3</b><span>Levels of study</span></div>
                <div><b>Free</b><span>Of cost, always</span></div>
              </div>
            </div>
            <div className="use rv">
              <h3>Where your seva goes</h3>
              <div className="sub">Illustrative split. Replace with the Trust’s actual figures.</div>
              <FundSplit />
            </div>
          </div>
        </section>

        <section id="trustees">
          <div className="wrap">
            <div className="eyebrow rv">Governance</div>
            <h2 className="rv">The people and papers behind the Trust.</h2>
            <div className="tr-grid">
              <div className="tcard rv">
                <div className="av">ॐ</div>
                <h3>Sri Sriram Sharma Kovvali</h3>
                <small>Founder</small>
              </div>
              {TRUST_DETAILS.trustees.map((name, i) => (
                <div className="tcard rv" key={i}>
                  <div className="av">श्री</div>
                  <h3>{ph(name, "[Trustee name]")}</h3>
                  <small>Trustee</small>
                </div>
              ))}
            </div>
            <div className="docs rv">
              <span className="doc">Trust deed &amp; registration <span>↓</span></span>
              <span className="doc">80G / 12A certificates <span>↓</span></span>
              <span className="doc">Annual report <span>↓</span></span>
            </div>
          </div>
        </section>

        <section className="donate" id="donate">
          <div className="wrap">
            <div className="eyebrow rv">Donate</div>
            <h2 className="rv" style={{ maxWidth: "18ch" }}>Offer your seva.</h2>
            <p className="lead rv" style={{ marginTop: 12 }}>
              Fill in a few details, then complete the payment on Razorpay’s secure checkout. We never ask for card details on this
              page.
            </p>
            <DonationForm />
          </div>
        </section>

        <section id="faq" style={{ paddingTop: 20 }}>
          <div className="wrap">
            <div style={{ textAlign: "center" }}>
              <div className="eyebrow rv">Questions</div>
              <h2 className="rv">Before you donate.</h2>
            </div>
            <div className="faq rv">
              {FAQ.map(([q, a], i) => (
                <details key={q} open={i === 0}>
                  <summary>{q}</summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer
        text={`© ${new Date().getFullYear()} ${SITE.trust} · ${SITE.city} · ${SITE.phone} · ${SITE.email}`}
        links={[
          { href: "/", label: "Vedamātā home" },
          { href: "#about", label: "About" },
          { href: "#donate", label: "Donate" },
        ]}
      />
      <MobileDonateBar />
    </div>
  );
}
