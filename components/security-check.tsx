'use client';
import { useState } from 'react';
import { AlertTriangle, CheckCircle2, ExternalLink, Globe2, ShieldAlert } from 'lucide-react';

type Result = { url:string; https:boolean; validDomain:boolean; punycode:boolean; shortened:boolean; verdict:string; checks:{label:string;status:'pass'|'warn'|'fail';detail:string}[] };

export function SecurityCheck(){
 const [url,setUrl]=useState('https://example.com/booking'); const [result,setResult]=useState<Result|null>(null); const [loading,setLoading]=useState(false);
 async function check(e:React.FormEvent){e.preventDefault();setLoading(true);setResult(null);try{const r=await fetch('/api/security-check',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({url})});setResult(await r.json())}finally{setLoading(false)}}
 const domain = (()=>{try{return new URL(result?.url||url).hostname}catch{return 'Unable to parse domain'}})();
 const status = result?.verdict==='NO OBVIOUS TECHNICAL WARNING' ? 'caution' : result?.verdict==='INVALID URL' ? 'danger' : 'warning';
 return <div className="securityTool card"><span className="demo">TECHNICAL SIGNALS · NOT A SAFETY GUARANTEE</span><h2>Check a travel or booking link</h2><p className="muted">SafeTrip stays on this page while checking basic URL signals. It does <b>not</b> certify ownership, payment safety or booking legitimacy.</p>
   <form onSubmit={check}><div className="field"><label htmlFor="travel-url">TRAVEL / BOOKING URL</label><input id="travel-url" value={url} onChange={e=>setUrl(e.target.value)} placeholder="https://official-provider.example" required/></div><button className="button" style={{marginTop:12}} disabled={loading}>{loading?'Checking…':'Run Security Check'}</button></form>
   {result&&<div className="securityReport" aria-live="polite"><div className={'verdictBanner '+status}>{status==='caution'?<CheckCircle2/>:status==='danger'?<ShieldAlert/>:<AlertTriangle/>}<div><span>SafeTrip verification state</span><b>{result.verdict}</b></div></div><div className="domainPreview"><Globe2 size={18}/><div><small>DESTINATION DOMAIN</small><b>{domain}</b><span>{result.url}</span></div><a className="iconLink" href={result.url} target="_blank" rel="noreferrer" aria-label="Open checked link"><ExternalLink size={17}/></a></div><div className="checkGrid">{result.checks?.map(c=><div className="securityCheckRow" key={c.label}><div className={'status '+c.status}>{c.status==='pass'?'✓':c.status==='warn'?'⚠':'✕'} {c.label}</div><p className="small muted">{c.detail}</p></div>)}</div><div className="safety"><b>External navigation stays your choice.</b><p className="small" style={{marginBottom:0}}>If an official provider website is known to you, prefer entering that domain yourself. SafeTrip does not claim this URL is safe merely because basic checks pass.</p></div></div>}
 </div>
}
