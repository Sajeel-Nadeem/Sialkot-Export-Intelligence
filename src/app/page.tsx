import Link from "next/link";
import { Activity, ArrowRight, BarChart3, Globe2, Search } from "lucide-react";

export default function Home() {
  return (
    <main className="landing">
      <header className="landing-nav">
        <Link href="/" className="brand"><span className="brand-mark">SE</span><span><strong>SEI</strong><small>Export Intelligence</small></span></Link>
        <Link className="button" href="/login">Sign in <ArrowRight size={14} /></Link>
      </header>
      <section className="hero">
        <div className="hero-inner">
          <div>
            <span className="eyebrow">Trade data, made discoverable</span>
            <h1>Find your next export opportunity.</h1>
            <p>Sialkot Export Intelligence helps manufacturers and researchers explore recorded shipment activity, discover international buyers, and understand the markets connected to Sialkot products.</p>
            <div className="hero-actions"><Link href="/register" className="button button-primary">Explore the platform <ArrowRight size={15} /></Link><Link href="/login" className="button">Sign in</Link></div>
            <p style={{ fontSize: 11, marginTop: 16 }}>Prototype trade records are labeled as demonstration data and do not represent total market demand.</p>
          </div>
          <div className="preview-card" aria-label="Illustrative dashboard preview">
            <div className="preview-top"><span>Export overview</span><span>Sample layout</span></div>
            <div className="preview-stats"><div className="preview-stat">Companies<strong>—</strong></div><div className="preview-stat">Buyers<strong>—</strong></div><div className="preview-stat">Shipments<strong>—</strong></div></div>
            <div className="preview-bars" aria-hidden="true"><i style={{ height: "35%" }} /><i style={{ height: "52%" }} /><i style={{ height: "43%" }} /><i style={{ height: "72%" }} /><i style={{ height: "57%" }} /><i style={{ height: "90%" }} /><i style={{ height: "68%" }} /></div>
            <div style={{ display: "flex", gap: 16, color: "#77837c", fontSize: 10, paddingTop: 10 }}><span><Activity size={12} style={{ display: "inline", verticalAlign: "middle" }} /> Records over time</span><span>Preview only · no statistics shown</span></div>
          </div>
        </div>
      </section>
      <section className="feature-section">
        <span className="eyebrow">A practical research workspace</span>
        <h2>Trade relationships, grounded in records.</h2>
        <p>Explore what the available dataset shows — with clear source context and no unsupported market claims.</p>
        <div className="feature-grid">
          <article className="feature-card"><Search size={18} color="#176653" /><h3>Discover buyers</h3><p>Search buyers connected to recorded shipments and organize promising companies into lead lists.</p></article>
          <article className="feature-card"><Globe2 size={18} color="#176653" /><h3>Explore markets</h3><p>Review shipment counts, products, and participating companies by recorded destination.</p></article>
          <article className="feature-card"><BarChart3 size={18} color="#176653" /><h3>Compare activity</h3><p>Compare exporter activity with value totals kept separate by the original currency.</p></article>
        </div>
      </section>
    </main>
  );
}
