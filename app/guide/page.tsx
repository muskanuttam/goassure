import Link from 'next/link';
import { BookOpen, HelpCircle, LockKeyhole, MapPin, ShieldCheck, Siren } from 'lucide-react';

export default function GuidePage() {
  return (
    <div className="container section">
      <span className="eyebrow">
        <BookOpen size={15} /> User Documentation
      </span>
      <h1 className="pageHead" style={{ paddingBottom: 6 }}>
        GoAssure User Guide
      </h1>
      <p className="sectionLead">
        How to use GoAssure modules responsibly and understand data status labels.
      </p>

      <div className="cards" style={{ marginTop: 24 }}>
        <article className="card">
          <MapPin />
          <h3>1. Getting Started & Profile</h3>
          <p className="muted">
            Visit <Link href="/profile" style={{ color: 'var(--brand)', fontWeight: 700 }}>Profile</Link> to register or sign
            in, or configure browser-local guest preferences (preferred transport, budget, priority ranking, and safety
            toggles).
          </p>
        </article>
        <article className="card">
          <ShieldCheck />
          <h3>2. Trip Planning Guide</h3>
          <p className="muted">
            Open <Link href="/trip" style={{ color: 'var(--brand)', fontWeight: 700 }}>Plan Trip</Link>, enter valid starting
            and destination names, pick your priority order, and compare options on an interactive map.
          </p>
        </article>
        <article className="card">
          <HelpCircle />
          <h3>3. Fare Labels: DEMO, ESTIMATED, LIVE</h3>
          <p className="muted">
            <b>DEMO</b> means illustrative local rate-card values; <b>ESTIMATED</b> means calculated from route distance
            and local rules; <b>LIVE</b> is reserved strictly for verified live operator APIs.
          </p>
        </article>
        <article className="card">
          <Siren />
          <h3>4. Safety & Emergency Guide</h3>
          <p className="muted">
            Check <Link href="/safety" style={{ color: 'var(--brand)', fontWeight: 700 }}>Safety</Link> and{' '}
            <Link href="/emergency" style={{ color: 'var(--brand)', fontWeight: 700 }}>Emergency</Link> for nearby police
            stations and hospitals (10 km radius) and official India <b>112</b> access.
          </p>
        </article>
        <article className="card">
          <LockKeyhole />
          <h3>5. Digital Security Check</h3>
          <p className="muted">
            Paste a booking URL into{' '}
            <Link href="/security" style={{ color: 'var(--brand)', fontWeight: 700 }}>Security Check</Link> to check HTTPS,
            shortened hosts, punycode, and suspicious patterns before paying.
          </p>
        </article>
        <article className="card">
          <BookOpen />
          <h3>6. Help & Limitations</h3>
          <p className="muted">
            GoAssure is a decision-support tool. Missing incident data or passing technical URL checks never guarantee
            that a route, hotel, or website is completely safe.
          </p>
        </article>
      </div>
    </div>
  );
}
