import Link from 'next/link';
import { ArrowLeft, ExternalLink, ShieldCheck } from 'lucide-react';
import MetaStatus from '../../components/meta-status';

export default function ConnectInstagramPage() {
  return (
    <main className="analyze-shell connect-shell">
      <div className="aurora aurora-a" /><div className="aurora aurora-b" />
      <header className="analyze-top container">
        <Link className="back-link" href="/analyze"><ArrowLeft size={16} /> Back to analyzer</Link>
        <div className="brand"><div className="brand-mark"><ShieldCheck size={16} /></div><span>InstaGrade <em>AI</em></span></div>
        <div className="privacy-chip">Server-side only</div>
      </header>

      <section className="connect-container container">
        <div className="analyze-title">
          <div className="eyebrow"><span className="pulse-dot" /> Public profile access</div>
          <h1>Connect the public-data layer.</h1>
          <p>InstaGrade now uses an Apify public-profile Actor for the MVP. Users only enter an Instagram username or public profile URL; they never enter an Instagram password.</p>
        </div>

        <MetaStatus />

        <div className="connect-grid">
          <section className="flow-card">
            <span className="panel-kicker">SETUP</span>
            <h2>What you need</h2>
            <div className="setup-list">
              <div><b>01</b><span>Create a free Apify account and open the Instagram Profile Scraper Actor.</span></div>
              <div><b>02</b><span>Copy your API token from Apify's API &amp; Integrations page. Keep it private.</span></div>
              <div><b>03</b><span>Put the token in <code>.env.local</code> as <code>APIFY_API_TOKEN</code>.</span></div>
              <div><b>04</b><span>Restart the server and use <b>Check again</b>.</span></div>
            </div>
            <a className="primary-btn inline-btn" href="https://apify.com/apify/instagram-profile-scraper" target="_blank" rel="noreferrer">Open Apify Instagram Profile Scraper <ExternalLink size={16} /></a>
          </section>

          <section className="flow-card">
            <span className="panel-kicker">CURRENT PRODUCT LIMIT</span>
            <h2>What InstaGrade can analyze</h2>
            <p>The public-profile provider can return profile identity, bio, website, follower/following counts, post count, profile photo, account flags and recent public posts/captions where the provider returns them.</p>
            <div className="info-callout"><ShieldCheck size={18} /><span>Private profiles are rejected instead of being scored as if we could see them.</span></div>
            <div className="info-callout"><ShieldCheck size={18} /><span>We only score fields the provider actually returned. Unobserved fields stay unscored.</span></div>
          </section>
        </div>

        <div className="analyzer-footnote"><ShieldCheck size={14} /> Keep the Apify token only in <code>.env.local</code>; never put it in client-side React code.</div>
      </section>
    </main>
  );
}
