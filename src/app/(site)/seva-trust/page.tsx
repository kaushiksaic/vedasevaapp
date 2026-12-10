import type { Metadata } from "next";
import DonationForm from "@/components/seva/DonationForm";
import MobileDonateBar from "@/components/seva/MobileDonateBar";
import Footer from "@/components/site/Footer";
import Header from "@/components/site/Header";
import JsonLd from "@/components/site/JsonLd";
import { SITE, TRUST_DETAILS } from "@/lib/site";

const TITLE = "Vedamata Seva Trust | Veda Seva – Dharma Seva";
const DESCRIPTION =
  "Vedamata Seva Trust, an initiative of Sri Shankara Vedabhyasa Samithi, supports Veda Patashalas, Vedic students and scholars, and the propagation of Dharma. Donate securely online.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: { url: "/", title: TITLE, description: DESCRIPTION },
};

const NAV = [
  { href: "#about", label: "About" },
  { href: "#founder", label: "Founder" },
  { href: "#faq", label: "FAQ" },
  { href: "/contact", label: "Contact" },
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
  [
    "Which payment methods can I use?",
    "UPI, debit and credit cards, net banking and popular wallets, all through Razorpay. You can also choose a monthly auto-pay donation.",
  ],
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
    url: SITE.url,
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
    parentOrganization: { "@type": "EducationalOrganization", name: SITE.org },
    description: DESCRIPTION,
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
  },
];

export default function SevaTrustPage() {
  return (
    <div className="seva">
      <JsonLd data={jsonLd} />
      <Header homeHref="/" title={SITE.trust} subtitle={`An initiative of ${SITE.org}`} links={NAV} />

      <main>
        <section className="hero" id="top">
          <div className="wrap hero-copy">
            <div className="sk" lang="sa">धर्मो विश्वस्य जगतः प्रतिष्ठा।</div>
            <div className="tr">“Dharma is the foundation and sustaining principle of the entire universe.”</div>
            <h1>
              Vedamata Seva Trust: <em>Veda Seva</em>, Dharma Seva.
            </h1>
            <p className="lead">
              An initiative by {SITE.org} (established in 2018), to support Veda Patashalas, students and scholars of the Vedas, and the
              propagation of Dharma.
            </p>
            <p className="reg">Reg. No. {TRUST_DETAILS.registrationNo}</p>
            <div className="cta">
              <a className="btn sun" href="#donate">Contribute now →</a>
              <a className="btn ghost" href="#about">Our vision and purpose</a>
            </div>
          </div>
        </section>

        <section id="about" style={{ paddingTop: 30 }}>
          <div className="wrap about">
            <div className="rv prose">
              <div className="eyebrow">Our vision and purpose</div>
              <h2>The Vedas are the very source and foundation of Dharma.</h2>
              <p>
                With the noble objective of introducing the Vedas into every household and encouraging members of the Dvija community,
                while engaged in worldly life, to undertake at least a basic level of Vedic learning, {SITE.org} has been conducting both
                in-person and online classes for over eight years, with the blessings of Jagadgurus and revered Acharyas. Through these
                initiatives, more than 400 students have been taught the Vedas with proper chanting and intonation (Swara).
              </p>
              <p>
                Alongside Vedic education, {SITE.org} has also been working towards creating awareness, understanding and devotion
                towards the observance of Dharma, including Nitya Karmas (daily obligatory rituals), Samskaras (sacraments) and
                traditional customs and practices.
              </p>
              <p>
                <b>
                  With the blessings of our Acharyas and the dedicated efforts of our students, we are happy to announce the
                  establishment of Vedamata Seva Trust as the next step in our endeavour to serve the cause of Veda Seva and Dharma Seva.
                </b>
              </p>
              <p>
                In its initial phase, the Trust intends to extend whatever financial assistance is possible to Veda Patashalas (Vedic
                schools), students and scholars who are in need of financial support. It also seeks to further strengthen and promote
                the propagation of Dharma. Although this noble initiative has begun with a small group of committed individuals, we
                sincerely aspire to see it grow into a significant movement through the collective support and participation of
                like-minded people.
              </p>
            </div>
            <div className="leaf rv" style={{ padding: "30px 60px" }}>
              <h3>Trust at a glance</h3>
              <dl className="glance">
                <dt>Name</dt><dd>{SITE.trust}</dd>
                <dt>Reg. No.</dt><dd>{TRUST_DETAILS.registrationNo}</dd>
                <dt>Founder</dt><dd>Sri Sriram Sharma Kovvali</dd>
                <dt>An initiative by</dt><dd>{SITE.org} (est. 2018)</dd>
                <dt>Registered office</dt><dd>{SITE.address}</dd>
                {TRUST_DETAILS.pan && (
                  <>
                    <dt>PAN</dt><dd>{TRUST_DETAILS.pan}</dd>
                  </>
                )}
                {TRUST_DETAILS.taxExemption && (
                  <>
                    <dt>80G / 12A</dt><dd>{TRUST_DETAILS.taxExemption}</dd>
                  </>
                )}
                <dt>Phone</dt><dd><a href={`tel:+91${SITE.phone}`}>{SITE.phone}</a></dd>
                <dt>Email</dt><dd><a href={`mailto:${SITE.email}`}>{SITE.email}</a></dd>
              </dl>
            </div>
          </div>
        </section>

        <section id="founder" style={{ paddingTop: 20 }}>
          <div className="wrap founder-grid">
            <div className="portrait rv">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/founder.jpg" alt="Sri Sriram Sharma Kovvali, founder of Vedamata Seva Trust" width={960} height={1280} loading="lazy" />
            </div>
            <div className="rv">
              <div className="eyebrow">Founder</div>
              <h2>Sri Kovvali Srirama Chandra Murthy</h2>
              <p className="lead" style={{ marginTop: 6, fontStyle: "italic", fontFamily: "var(--serif)" }}>
                Widely known as Sriram Sharma Kovvali
              </p>
              <p style={{ marginTop: 16, color: "var(--ink-2)" }}>
                Holding dual post-graduate degrees (MBA in Marketing and in Operations Management), he has been settled in Delhi for over
                two decades. His parents are from Tanuku and Iragavaram Agraharam in West Godavari, Andhra Pradesh. He actively spreads
                awareness of Nityakarmas and Vedic studies and offers Vedam teaching free of cost.
              </p>
              <div className="gurus">
                <div>
                  <b>Brahmasri Manjunath Sharma</b>Mattur, Karnataka — Krishna Yajurveda; disciple of Brahmasri Mattur Keshava Avadhani
                </div>
                <div>
                  <b>Brahmasri Ramesh Dravid</b>Continuing studies; younger brother of Maha Mahopadhyaya Dr. Mani Dravid
                </div>
              </div>
              <div className="awards">
                <div className="leaf">
                  <h3>Sringeri Mutt award</h3>
                  <p>“Vaidikamaarga Pravardhaka Krishi”, October 2024.</p>
                </div>
                <div className="leaf">
                  <h3>SEWA award · Spiritual</h3>
                  <p>Samaikya Telugu Employees Welfare Association, New Delhi.</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="glory" className="slokas">
          <div className="wrap">
            <div className="eyebrow rv">Why it matters</div>
            <div className="sl-grid">
              <article className="sloka rv">
                <h2>The Glory of Vedic Learning</h2>
                <p className="dv" lang="sa">
                  वेदः शिवः शिवो वेदो वेदाध्यायी सदाशिवः ।<br />
                  तस्मात् सर्वप्रयत्नेन वेदाध्यायिनमर्चयेत् ॥
                </p>
                <p className="tl">
                  Vedaḥ Śivaḥ Śivo Vedo Vedādhyāyī Sadāśivaḥ |<br />
                  Tasmāt Sarvaprayatnena Vedādhyāyinam Arcayet ||
                </p>
                <p className="en">
                  “The Veda is Shiva, and Shiva is the Veda. One who studies the Vedas is verily the embodiment of Sadashiva. Therefore,
                  one should, with every possible effort, honour and revere those who study the Vedas.”
                </p>
                <p>
                  The Vedas themselves are the embodiment of Lord Shiva, and Lord Shiva is the embodiment of the Vedas. A person engaged
                  in Vedic learning is considered to embody Sadashiva Himself.
                </p>
                <p>
                  <b>Therefore, it is our Dharma to extend whatever support we can to those who study and teach the Vedas.</b>
                </p>
              </article>
              <article className="sloka rv">
                <h2>The Sacred Merit of Supporting Vedic Scholars</h2>
                <p className="dv" lang="sa">
                  कुक्षौ तिष्ठति यस्यान्नं वेदाभ्यासेन जीर्यते ।<br />
                  कुलं तारयते तेषां दशपूर्वान्दशापरान् ॥
                </p>
                <p className="tl">
                  Kukṣau tiṣṭhati yasyānnaṃ vedābhyāsena jīryate ।<br />
                  Kulaṃ tārayate teṣāṃ daśapūrvān daśāparān ॥
                </p>
                <p className="en">
                  “The family lineage of the person who offers food to a Vedic scholar, which is consumed and digested while the scholar
                  continues his Vedic studies, is uplifted. The merit of such an offering is said to benefit ten generations of ancestors
                  and ten generations of descendants.”
                </p>
                <p>
                  This Sloka highlights the immense spiritual merit associated with supporting those who dedicate their lives to Vedic
                  learning. Providing food and sustenance to Vedic scholars is considered a sacred act of service, whose spiritual
                  benefit extends across generations.
                </p>
              </article>
            </div>
          </div>
        </section>

        <section className="donate" id="donate">
          <div className="wrap">
            <div className="eyebrow rv">Contribute</div>
            <h2 className="rv" style={{ maxWidth: "22ch" }}>Join us in this noble endeavour.</h2>
            <p className="lead rv" style={{ marginTop: 12 }}>
              As we take this initiative forward, we sincerely request those who are in a position to support us to contribute, and
              to share this initiative with family members, relatives and friends who are committed to such noble causes. We
              wholeheartedly invite you to become a part of the Vedamata Seva initiative and contribute to the preservation and
              propagation of our Vedic heritage.
            </p>
            <p className="lead rv" style={{ marginTop: 10 }}>
              Payments are completed on Razorpay’s secure checkout. We never ask for card details on this page.
            </p>
            <DonationForm />
          </div>
        </section>

        <section className="closing">
          <div className="wrap rv">
            <p className="dv" lang="sa">वेदो रक्षतु रक्षितः ।</p>
            <p className="tl">Vedo Rakṣatu Rakṣitaḥ.</p>
            <p className="en">“May the Vedas protect those who protect them.”</p>
            <p>
              Let us join hands to preserve, practise and propagate our timeless Vedic heritage for the benefit of future generations.
            </p>
            <p className="sign">
              With respectful salutations,
              <br />
              <b>{SITE.org}</b>
              <br />
              {SITE.trust}
            </p>
          </div>
        </section>

        <section id="faq" style={{ paddingTop: 20 }}>
          <div className="wrap">
            <div style={{ textAlign: "center" }}>
              <div className="eyebrow rv">Questions</div>
              <h2 className="rv">Before you contribute.</h2>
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
          { href: "#about", label: "About" },
          { href: "#donate", label: "Donate" },
        ]}
      />
      <MobileDonateBar />
    </div>
  );
}
