import type { Metadata } from "next";
import Link from "next/link";
import ContactForm from "@/components/home/ContactForm";
import Gallery from "@/components/home/Gallery";
import LevelFinder from "@/components/home/LevelFinder";
import LevelTabs from "@/components/home/LevelTabs";
import SunSlider from "@/components/home/SunSlider";
import FallbackImg from "@/components/site/FallbackImg";
import Footer from "@/components/site/Footer";
import Header from "@/components/site/Header";
import JsonLd from "@/components/site/JsonLd";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: `${SITE.name} | ${SITE.org} — Learn the Veda` },
  description:
    "Online and weekend Vedic classes from Sri Shankara Vedabhyasa Samithi. Learn Krishna Yajurveda, Sri Rudram and Nitya Karmas, free of cost.",
  alternates: { canonical: "/" },
  openGraph: {
    url: "/",
    title: `${SITE.name} | ${SITE.org} — Learn the Veda`,
    description: "Free online and weekend classes in Krishna Yajurveda, Sri Rudram and the Nitya Karmas.",
    images: [{ url: SITE.founderImage }],
  },
};

const NAV = [
  { href: "#nitya", label: "Nitya Karma" },
  { href: "#path", label: "Learning Path" },
  { href: "#journey", label: "Journey" },
  { href: "#founder", label: "Founder" },
  { href: "#gallery", label: "Gallery" },
  { href: "/seva-trust", label: "Seva Trust", className: "seva" },
  { href: "#contact", label: "Join a class", className: "btn fill" },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "EducationalOrganization",
  name: `${SITE.name} — ${SITE.org}`,
  url: SITE.url,
  logo: SITE.logo,
  email: SITE.email,
  telephone: `+91-${SITE.phone}`,
  foundingDate: "2018-05",
  founder: { "@type": "Person", name: "Sri Kovvali Srirama Chandra Murthy", alternateName: "Sriram Sharma Kovvali" },
  address: {
    "@type": "PostalAddress",
    streetAddress: "10/9A, 1st Floor, Janapriya Bungalow, Dowton Road, Macha Bolarum",
    addressLocality: "Secunderabad",
    addressRegion: "Telangana",
    postalCode: "500010",
    addressCountry: "IN",
  },
  description:
    "Online and weekend Vedic classes in Krishna Yajurveda, Sri Rudram and the Nitya Karmas, taught free of cost.",
  hasOfferCatalog: {
    "@type": "OfferCatalog",
    name: "Vedic classes",
    itemListElement: [
      { "@type": "Course", name: "Level 1 · Mukhya Sooktas & Sri Rudram", provider: { "@type": "Organization", name: SITE.org } },
      { "@type": "Course", name: "Level 2 · Mahaanyaasam & Upanishads", provider: { "@type": "Organization", name: SITE.org } },
      { "@type": "Course", name: "Level 3 · Krishna Yajurvedam", provider: { "@type": "Organization", name: SITE.org } },
    ],
  },
};

export default function HomePage() {
  return (
    <div className="home">
      <JsonLd data={jsonLd} />
      <Header homeHref="#top" title="Vedamātā" subtitle={SITE.org} links={NAV} />

      <main id="top">
        <section className="hero">
          <div className="wrap grid">
            <div>
              <div className="sk" lang="sa">वेदो नित्यमधीयताम्</div>
              <h1>
                The Veda is learned by ear, kept in the <em>voice</em>, lived every day.
              </h1>
              <p className="lead">
                Online and weekend classes in Krishna Yajurveda, Sri Rudram and the Nitya Karmas, taught free of cost to every
                Dvija who wishes to begin, wherever life has taken them.
              </p>
              <div className="cta">
                <a className="btn fill" href="#path">Find your level →</a>
                <a className="btn ghost" href="#contact">Join a class</a>
              </div>
              <div className="trust">
                <span>Blessed by the Sringeri &amp; Kanchi Jagadgurus</span>
                <span>Since 2018</span>
                <span>Students across the world</span>
              </div>
            </div>
            <div className="stack" aria-label="Three levels of study">
              <div className="leaf">
                <span className="deva">१</span>
                <small>Level 1 · Foundation</small>
                <h3>Mukhya Sooktas &amp; Sri Rudram</h3>
                <p>Swara-sahita Sandhyavandanam and the process of Nitya &amp; Naimittika Karmas.</p>
              </div>
              <div className="leaf">
                <span className="deva">२</span>
                <small>Level 2 · Depth</small>
                <h3>Mahaanyaasam &amp; Upanishads</h3>
                <p>Aruna Prashna, Taittariya and Maha Narayana Upanishad, Udaka Shanti.</p>
              </div>
              <div className="leaf">
                <span className="deva">३</span>
                <small>Level 3 · Mastery</small>
                <h3>Krishna Yajurvedam</h3>
                <p>Advanced lessons from the Krishna Yajurvedam.</p>
              </div>
            </div>
          </div>
        </section>

        <div className="stats">
          <div className="wrap row">
            <div><b>2018</b><span>Inaugurated</span></div>
            <div><b data-count="150">150</b><span>+ Shiksharthis worldwide</span></div>
            <div><b data-count="3">3</b><span>Progressive levels</span></div>
            <div><b>Free</b><span>Vedam teaching</span></div>
          </div>
        </div>

        <section className="nitya" id="nitya">
          <div className="wrap">
            <div className="eyebrow rv">A day of Nitya Karma</div>
            <h2 className="rv" style={{ maxWidth: "20ch" }}>Follow the sun. The practice follows you.</h2>
            <p className="lead rv" style={{ marginTop: 14 }}>
              Move through the day and see where daily practice sits. Each lesson at Vedamātā is built so you can carry it home.
            </p>
            <SunSlider />
          </div>
        </section>

        <section id="path">
          <div className="wrap">
            <div className="eyebrow rv">The learning path</div>
            <h2 className="rv" style={{ maxWidth: "18ch" }}>Three levels, one steady climb.</h2>
            <LevelTabs />
            <div className="finder rv">
              <div>
                <div className="eyebrow">Level finder</div>
                <h3>Not sure where to begin?</h3>
                <p className="lead">Four quick questions point you to the right class.</p>
              </div>
              <LevelFinder />
            </div>
          </div>
        </section>

        <section className="journey" id="journey">
          <div className="wrap">
            <div className="eyebrow rv">Our journey</div>
            <h2 className="rv" style={{ maxWidth: "20ch" }}>From five students to a worldwide classroom.</h2>
            <div className="chain rv" aria-label="Lineage of blessings">
              <div><b>Sri Adi Shankaracharya</b>Founded the four Amnaya Peethams and the Moolamnaya Sarvagnya Peetham</div>
              <div><b>Sringeri &amp; Kanchi Peethams</b>Centres of spiritual wisdom</div>
              <div><b>Ubhaya Jagadgurus</b>Blessings and guidance of both Peethams</div>
              <div><b>Samithi</b>Sri Shankara Vedabhyasa Samithi</div>
              <div><b>Shiksharthis</b>Learning online across the world</div>
            </div>
            <div className="tl">
              <div className="it rv">
                <div className="leaf">
                  <time dateTime="2018-05">May 2018 · Vilambi year, Vaishakha</time>
                  <h3>The Samithi is inaugurated</h3>
                  <p>Launched with the blessings of the Sringeri and Kanchi Jagadgurus and elders, beginning with just five Shiksharthis.</p>
                </div>
              </div>
              <div className="it rv">
                <div className="leaf">
                  <time>Growth</time>
                  <h3>150+ students, one online classroom</h3>
                  <p>Dvijas from many parts of the world now study Vedam together through the online platform.</p>
                </div>
              </div>
              <div className="it rv">
                <div className="leaf">
                  <time dateTime="2023-07-29">29 July 2023 · Ekadashi</time>
                  <h3>Weekend classes begin in Delhi</h3>
                  <p>
                    Inaugurated at the Kanchi Kamakoti Cultural Centre with the blessings of Jagadguru Sri Sri Sri Shankara Vijayendra
                    Saraswati Swami.
                  </p>
                </div>
              </div>
              <div className="it rv">
                <div className="leaf">
                  <time dateTime="2024-10">October 2024</time>
                  <h3>Honoured by Sringeri Mutt</h3>
                  <p>
                    Recognition for “Vaidikamaarga Pravardhaka Krishi”, with the guidance of the Jagadgurus of Sringeri Sri Sarada
                    Peetham.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="founder">
          <div className="wrap founder-grid">
            <div className="portrait rv">
              <div className="ph">ॐ</div>
              <FallbackImg src={SITE.founderImage} alt="Sri Sriram Sharma Kovvali" />
            </div>
            <div className="rv">
              <div className="eyebrow">Founder</div>
              <h2>Sri Kovvali Srirama Chandra Murthy</h2>
              <p className="lead" style={{ marginTop: 6, fontStyle: "italic", fontFamily: "var(--serif)" }}>
                Widely known as Sriram Sharma Kovvali
              </p>
              <p style={{ marginTop: 16, color: "var(--ink-2)" }}>
                Holding dual post-graduate degrees (MBA in Marketing and in Operations Management), he has been settled in Delhi for
                over two decades. His parents are from Tanuku and Iragavaram Agraharam in West Godavari, Andhra Pradesh. He actively
                spreads awareness of Nityakarmas and Vedic studies and offers Vedam teaching free of cost.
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

        <section id="gallery" style={{ paddingTop: 20 }}>
          <div className="wrap">
            <div className="eyebrow rv">Gallery</div>
            <h2 className="rv">Moments from the classroom.</h2>
            <Gallery />
          </div>
        </section>

        <div className="seva-band">
          <div className="wrap row">
            <div>
              <div className="eyebrow" style={{ color: "var(--turmeric)" }}>Vedamata Seva Trust</div>
              <h2>Help keep Vedam free for the next student.</h2>
              <p>
                Every class here is taught without a fee. Your seva sustains teachers, study material and the classrooms that carry
                the tradition forward.
              </p>
            </div>
            <Link className="btn sun" href="/seva-trust">Visit the Seva Trust →</Link>
          </div>
        </div>

        <section id="contact">
          <div className="wrap">
            <div className="eyebrow rv">Join a class</div>
            <h2 className="rv">Write to us. We will guide you.</h2>
            <div className="contact-grid">
              <div className="info rv">
                <a href={`tel:${SITE.phone}`}>
                  <i>☎</i>
                  <span><small>Phone</small><b>{SITE.phone}</b></span>
                </a>
                <a href={`mailto:${SITE.email}`}>
                  <i>✉</i>
                  <span><small>Email</small><b>{SITE.email}</b></span>
                </a>
                <div>
                  <i>⌖</i>
                  <span><small>Location</small><b>{SITE.city}</b></span>
                </div>
              </div>
              <ContactForm />
            </div>
          </div>
        </section>
      </main>

      <Footer
        text={`© ${new Date().getFullYear()} Vedamātā · ${SITE.org}`}
        links={[
          { href: "#nitya", label: "Nitya Karma" },
          { href: "#path", label: "Courses" },
          { href: "/seva-trust", label: "Seva Trust" },
          { href: "#contact", label: "Contact" },
        ]}
      />
    </div>
  );
}
