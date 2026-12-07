import Link from "next/link";
import { ArrowRight, BarChart3, Globe2, Search } from "lucide-react";
import { CraftReveal } from "@/components/craft-reveal";
import { SeiLogo } from "@/components/sei-logo";

const PRODUCTS = ["Footballs", "Surgical instruments", "Leather gloves", "Sportswear", "Musical instruments", "Leather goods"];

const FEATURES = [
  { icon: Search, title: "Discover buyers", text: "Search buyers connected to recorded shipments, then organise promising companies into private lead lists with notes and statuses." },
  { icon: Globe2, title: "Explore markets", text: "See shipment counts, products and participating companies by destination, with the dataset's limits stated right next to the numbers." },
  { icon: BarChart3, title: "Compare exporters", text: "Put up to four exporters side by side. Reported values stay in their original currency and are never converted." },
];

const PRINCIPLES = [
  { code: "COUNT(*)", title: "Records, not estimates", text: "Every figure is a count of shipment rows in the database. Nothing is stretched into market size or demand." },
  { code: "currency", title: "Currencies kept apart", text: "Values are shown in the currency they were reported in. No exchange rates, no cross-currency totals." },
  { code: "is_demo", title: "Demo data is labelled", text: "Seeded companies and shipments are synthetic and flagged wherever they appear in the app." },
];

/** Football pitch markings drawn behind the hero. */
function PitchLines() {
  return (
    <svg className="pitch-lines" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <rect x="40" y="40" width="1360" height="820" rx="2" />
      <path d="M720 40v820" />
      <circle cx="720" cy="450" r="170" />
      <circle cx="720" cy="450" r="5" fill="currentColor" />
      <path d="M40 230h190v440H40M40 340h70v220H40M1400 230h-190v440h190M1400 340h-70v220h70" />
      <path d="M230 380a90 90 0 0 1 0 140M1210 380a90 90 0 0 0 0 140" />
      <path d="M40 70a30 30 0 0 0 30-30M1370 40a30 30 0 0 0 30 30M40 830a30 30 0 0 1 30 30M1370 860a30 30 0 0 1 30-30" />
    </svg>
  );
}

export default function Home() {
  return (
    <main className="landing">
      <header className="site-nav">
        <div className="site-nav-inner">
          <SeiLogo href="/" />
          <span className="eyebrow brand-mark-center">Hand-stitched in Sialkot, PK</span>
          <nav className="site-nav-links" aria-label="Site">
            <a className="text-nav" href="#features">Features</a>
            <Link className="text-nav" href="/login">Sign in</Link>
            <Link className="button button-primary" href="/register">Get started <ArrowRight size={16} /></Link>
          </nav>
        </div>
      </header>

      <section className="hero" aria-label="Introduction">
        <PitchLines />
        <p className="hero-word" aria-hidden="true">SIALKOT</p>
        <div className="hero-stage">
          <CraftReveal
            baseSrc="/hero/ball-raw.webp"
            revealSrc="/hero/ball-finished.webp"
            width={2200}
            height={1800}
            alt="A football being hand-stitched: cream leather panels, orange waxed thread and a needle, with part of the inner bladder still showing."
            radius={0.12}
            focus={{ x: 0.5, y: 0.47, spread: 0.16 }}
            priority
          />
        </div>
        <span className="hero-hint"><i /><span className="hint-mouse">Move over the ball to finish it</span><span className="hint-touch">Tap or drag on the ball to finish it</span></span>

        <div className="hero-intro">
          <span className="eyebrow">Export intelligence · Research prototype</span>
          <h1>Find your next export opportunity.</h1>
          <p>Explore recorded shipment activity, discover international buyers, and understand the markets connected to Sialkot products.</p>
          <div className="hero-actions">
            <Link href="/register" className="button button-primary">Create free account <ArrowRight size={16} /></Link>
            <Link href="/login" className="button">Sign in</Link>
          </div>
        </div>

        <aside className="hero-card" aria-label="About the ball">
          <div className="hero-card-top"><span>On the bench</span><b>In progress</b></div>
          <ul>
            <li><span>Panels</span><strong>32</strong></li>
            <li><span>Stitching</span><strong>By hand</strong></li>
            <li><span>Thread</span><strong>Waxed polyester</strong></li>
            <li><span>Made in</span><strong>Sialkot, Pakistan</strong></li>
          </ul>
        </aside>
      </section>

      <div className="ticker" aria-label="Products Sialkot exports">
        <div className="ticker-track">
          {[...PRODUCTS, ...PRODUCTS].map((item, index) => <span key={index} aria-hidden={index >= PRODUCTS.length}>{item}</span>)}
        </div>
      </div>

      <section className="section" id="features">
        <div className="section-head">
          <div><span className="eyebrow">A practical research workspace</span><h2>Trade relationships, grounded in records.</h2></div>
          <p>SEI turns shipment records into something you can search, compare and act on, without pretending the data says more than it does.</p>
        </div>
        <div className="feature-grid">
          {FEATURES.map(({ icon: Icon, title, text }, index) => (
            <article className="feature-card" key={title}>
              <span className="feature-index">0{index + 1}</span>
              <span className="feature-icon"><Icon size={20} /></span>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="principles" id="principles">
        <div className="section">
          <div className="section-head">
            <div><span className="eyebrow">Data principles</span><h2>Honest about what the data can tell you.</h2></div>
            <p>Shipment records are useful evidence, not a full picture of a market. SEI is built so you never mistake one for the other.</p>
          </div>
          <div className="principle-list">
            {PRINCIPLES.map((item) => (
              <article className="principle" key={item.title}><code>{item.code}</code><h3>{item.title}</h3><p>{item.text}</p></article>
            ))}
          </div>
        </div>
      </section>

      <section className="cta-band">
        <div className="cta-inner">
          <h2>Start building your buyer research.</h2>
          <div className="hero-actions">
            <Link href="/register" className="button button-primary">Create free account <ArrowRight size={16} /></Link>
            <Link href="/login" className="button">Sign in</Link>
          </div>
        </div>
      </section>

      <footer className="landing-footer">
        <div className="landing-footer-inner">
          <span>SEI · Sialkot Export Intelligence · University prototype</span>
          <span>Prototype records are labelled as demonstration data and do not represent total market demand.</span>
        </div>
      </footer>
    </main>
  );
}
