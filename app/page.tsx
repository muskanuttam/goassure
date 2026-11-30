import Link from 'next/link';
import { ArrowRight, CheckCircle2, Hotel, LockKeyhole, MapPinned, Route, ShieldCheck, Siren } from 'lucide-react';
import { NewsPreview } from '@/components/news-page-client';

export default function Home() {
  return <>
    <section className="hero">
      <div className="container heroGrid">
        <div>
          <span className="eyebrow"><ShieldCheck size={15} aria-hidden="true"/> Safety-first travel technology</span>
          <h1>Travel smarter.<br/><span>Travel safer.</span></h1>
          <p className="heroLead">Plan local journeys with safety signals, transparent data quality, safer-stay options and link checks — without pretending incomplete data is certainty.</p>
          <div className="actions" aria-label="Primary actions">
            <Link href="/trip" className="button buttonLarge">Plan a Safe Trip <ArrowRight size={18}/></Link>
            <Link href="/fares" className="button secondary buttonLarge">Estimate Local Fares</Link>
            <Link href="/security" className="button ghost buttonLarge"><LockKeyhole size={17}/> Check a Travel Link</Link>
          </div>
          <div className="trustRow" aria-label="SafeTrip scope">
            <span><CheckCircle2 size={15}/> Data states are explicit</span>
            <span><MapPinned size={15}/> Local-first scope</span>
          </div>
        </div>
        <div className="mapVisual" aria-label="DEMO DATA map placeholder showing the NIT Kurukshetra local scope">
          <div className="mapGrid"/>
          <div className="mapLabel"><MapPinned size={15}/> DEMO DATA · map placeholder</div>
          <div className="mapRing ringOuter"/>
          <div className="mapRing ringInner"/>
          <div className="mapRoad roadA"/><div className="mapRoad roadB"/><div className="mapRoad roadC"/>
          <div className="mapPin mainPin"><span>★</span></div>
          <div className="mapCampus">NIT Kurukshetra<br/><small>10 km local scope</small></div>
          <div className="mapLegend"><span><i/> Scope boundary</span><span><b/> Reference point</span></div>
        </div>
      </div>
    </section>

    <section className="scopeSection">
      <div className="container scopeGrid">
        <div><span className="eyebrow"><MapPinned size={15}/> Local scope</span><h2>Built around NIT Kurukshetra.</h2><p className="sectionLead">The current MVP focuses on a <strong>10 km radius around NIT Kurukshetra, Haryana</strong>. That keeps planning practical and makes it clear where the available data is intended to apply.</p></div>
        <div className="scopeCard"><div className="scopeCardTop"><div className="scopeIcon"><MapPinned size={20}/></div><span className="demo">LOCAL DEMO MODE</span></div><h3>NIT Kurukshetra</h3><p>Reference point for the current SafeTrip experience.</p><div className="scopeMeter"><span style={{width:'100%'}}/></div><div className="scopeMeta"><b>10 km</b><span>planning radius</span></div><small>Live map tiles, live incidents and live route geometry are not connected in this MVP.</small></div>
      </div>
    </section>

    <section className="section">
      <div className="container"><div className="sectionKicker">A safety-first workflow</div><h2>One trip. Clearer decisions.</h2><p className="sectionLead">SafeTrip keeps useful travel tools together while separating verified information, user reports and demo content.</p>
        <div className="cards">
          <Feature icon={<Route/>} title="Plan around your priorities" text="Compare travel choices by safety, cost, time and comfort instead of booking blindly."/>
          <Feature icon={<Hotel/>} title="Compare nearby stays" text="Filter accommodation by price, distance, reviews and your own preferences."/>
          <Feature icon={<LockKeyhole/>} title="Check links before leaving SafeTrip" text="See the destination domain and technical warning signals before opening a booking link."/>
          <Feature icon={<ShieldCheck/>} title="Know what the data means" text="Unavailable and DEMO DATA states are shown instead of invented confidence."/>
          <Feature icon={<Siren/>} title="Keep emergency access close" text="Emergency information remains one step away while you plan locally."/>
          <Feature icon={<MapPinned/>} title="Stay within the local scope" text="The current experience is designed for journeys around NIT Kurukshetra."/>
        </div>
      </div>
    </section>

    <section className="section sectionSoft"><div className="container"><NewsPreview/></div></section>
    <section className="section"><div className="container"><div className="notice"><b>Safety disclaimer:</b> SafeTrip provides informational safety insights based on available data. A score or recommendation is not a guarantee of personal safety. Always consider official advisories and your own judgment.</div></div></section>
  </>;
}

function Feature({icon,title,text}:{icon:React.ReactNode,title:string,text:string}) {
  return <article className="card featureCard"><div className="featureIcon">{icon}</div><h3>{title}</h3><p className="muted">{text}</p></article>;
}
