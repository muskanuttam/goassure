
'use client';
import {useMemo,useState} from 'react';
import {Bus,Car,Clock3,MapPin,Route,ShieldCheck,Star,TrainFront,X} from 'lucide-react';
import {allPriorities,options,PlanOption,PriorityKey,priorityLabels,rankOptions} from '@/lib/plan-data';
import {LocalFareEstimates} from './local-fare-estimates';
import {SafeTripMap} from './safe-trip-map';
import styles from './plan-safe-trip.module.css';

const categories=[['All','All'],['Rail','Rail'],['Bus','Bus'],['Cab','Cabs & Local Rides']] as const;
const subcats:Record<string,string[]>={
 Rail:['All rail','Local · Passenger','Express · Chair Car'],
 Bus:['All bus','AC · Government','AC · Private'],
 Cab:['All cabs','Standard · App Cab','Shared · Ride','Auto · Local Ride']
};
const money=(a:number,b:number)=>`₹${a}–₹${b}`;
const duration=(m:number)=>`${Math.floor(m/60)}h ${m%60?`${m%60}m`:''}`.trim();
const priorityFromQuery=(q:Record<string,string|undefined>)=>allPriorities.map((_,i)=>q[`priority${i+1}`] as PriorityKey).filter(Boolean);
export function ResultsClient({query}:{query:Record<string,string|undefined>}){
 const order=priorityFromQuery(query).length>=3?priorityFromQuery(query):(['safety','cost','time','reliability'] as PriorityKey[]);
 const [category,setCategory]=useState('All'),[sub,setSub]=useState('All'),[tab,setTab]=useState('Best Match');
 const [compare,setCompare]=useState<string[]>([]),[modal,setModal]=useState<{kind:'reviews'|'safety'|'incidents';option:PlanOption}|null>(null);
 const filtered=useMemo(()=>options.filter(o=>(category==='All'||o.mode===category)&&(sub==='All'||o.subcategory===sub)),[category,sub]);
 const ranked=useMemo(()=>rankOptions(filtered,order),[filtered,order.join(',')]);
 let visible=ranked.map(x=>x.option);
 if(tab==='Safest')visible=[...filtered].sort((a,b)=>b.safetyValue-a.safetyValue);
 if(tab==='Cheapest')visible=[...filtered].sort((a,b)=>a.fareMin-b.fareMin);
 if(tab==='Fastest')visible=[...filtered].sort((a,b)=>a.duration-b.duration);
 const best=ranked[0]?.option;
 const compareOptions=options.filter(o=>compare.includes(o.id));
 const toggle=(id:string)=>setCompare(x=>x.includes(id)?x.filter(v=>v!==id):x.length<3?[...x,id]:x);
 return <div className={styles.results}><div className="container">
   <div className={styles.resultHeader}><div><span className={styles.demo}>DEMO DATA · LOCAL JOURNEY</span><h1>{query.origin||'Origin'} → {query.destination||'Destination'}</h1><p>{query.date||'Flexible date'} {query.time?`· ${query.time}`:''} · {query.travelType||'Solo'} · Budget {query.budget?`₹${query.budget}`:'not set'}</p></div><div className={styles.explain}><ShieldCheck size={15}/> Priorities: <b>{order.slice(0,3).map(x=>priorityLabels[x]).join(' → ')}</b></div></div>
   <div className={styles.card}><SafeTripMap origin={query.origin||'NIT Kurukshetra'} destination={query.destination||'Kurukshetra Railway Station'}/></div>
   <div className={styles.resultsGrid}>
    <main className={styles.mainCol}>
      <div className={styles.card}><div className={styles.sectionTitle}><div><h3>Travel Recommendations</h3><p>Recommendations are ranked according to your selected priorities.</p></div></div>
       <div className={styles.tabs}>{['Best Match','Safest','Cheapest','Fastest'].map(t=><button className={`${styles.tab} ${tab===t?styles.active:''}`} key={t} onClick={()=>setTab(t)}>{t}</button>)}</div>
       <div className={styles.categories}>{categories.map(([id,label])=><button key={id} className={`${styles.cat} ${category===id?styles.active:''}`} onClick={()=>{setCategory(id);setSub('All')}}>{label}</button>)}</div>
       {category!=='All'&&<div className={styles.subcats}>{subcats[category].map(s=><button key={s} className={sub===s||s.toLowerCase().startsWith('all')&&sub==='All'?styles.active:''} onClick={()=>setSub(s.toLowerCase().startsWith('all')?'All':s)}>{s}</button>)}</div>}
      </div>
      {best&&<div className={`${styles.card} ${styles.best}`}><div className={styles.bestTop}><div><span className={styles.badge}>★ BEST MATCH FOR YOU</span><h3>{best.provider}</h3><span className={styles.sub}>{best.mode} · {best.type} · {duration(best.duration)}</span></div><div><b style={{fontSize:22,color:'#176b5b'}}>{ranked[0].score}%</b><span className={styles.sub}> preference match</span></div></div>
       <div className={styles.metrics}><div className={styles.metric}><small>Safety</small><b>{best.safety}</b></div><div className={styles.metric}><small>Estimated fare</small><b>{money(best.fareMin,best.fareMax)}</b></div><div className={styles.metric}><small>Travel time</small><b>{duration(best.duration)}</b></div><div className={styles.metric}><small>Reliability</small><b>{best.reliability}</b></div></div>
       <p className={styles.sub}>Because you prioritized <b>{order.slice(0,3).map(x=>priorityLabels[x]).join(', ')}</b>, this option currently provides the strongest balance of the factors you selected.</p>
       <div className={styles.reasons}>{best.reasons.map(x=><span className={styles.reason} key={x}>✓ {x}</span>)}</div><div className={styles.limits}><b>WHY NOT / LIMITATIONS</b><br/>{best.limitations.map(x=><span key={x}>× {x}</span>)}</div>
       <div className={styles.actions}><button className={styles.smallBtn} onClick={()=>setModal({kind:'reviews',option:best})}><Star size={12}/> Reviews {best.rating}/5 ({best.reviews})</button><button className={styles.smallBtn} onClick={()=>setModal({kind:'safety',option:best})}><ShieldCheck size={12}/> Safety · {best.safety}</button><button className={styles.smallBtn} onClick={()=>setModal({kind:'incidents',option:best})}><Route size={12}/> Incident History</button></div>
      </div>}
      <LocalFareEstimates origin={query.origin} destination={query.destination}/>
      {visible.filter(o=>o.id!==best?.id).map(o=><div className={styles.card} key={o.id}><div className={styles.cardTop}><div><span className={styles.badge}>{o.mode}</span><h3>{o.provider}</h3><span className={styles.sub}>{o.type} · {o.subcategory}</span></div><label className={styles.check}><input type="checkbox" checked={compare.includes(o.id)} onChange={()=>toggle(o.id)}/> Compare</label></div><div className={styles.metrics}><div className={styles.metric}><small>Estimated fare</small><b>{money(o.fareMin,o.fareMax)}</b></div><div className={styles.metric}><small>Time</small><b>{duration(o.duration)}</b></div><div className={styles.metric}><small>Safety</small><b>{o.safety}</b></div><div className={styles.metric}><small>Reviews</small><b>{o.rating}/5</b></div></div><div className={styles.actions}><button className={styles.smallBtn} onClick={()=>setModal({kind:'reviews',option:o})}>Reviews</button><button className={styles.smallBtn} onClick={()=>setModal({kind:'safety',option:o})}>Safety</button><button className={styles.smallBtn} onClick={()=>setModal({kind:'incidents',option:o})}>Incident History</button></div></div>)}
      {!visible.length&&<div className={styles.card}><b>No transport options match these filters.</b><p className={styles.sub}>Try another category or subcategory.</p></div>}
    </main>
    <aside className={styles.sideCol}>
      <div className={styles.card}><h3 className={styles.sideTitle}>Compare Options</h3><p className={styles.sideLead}>Select up to three options. The comparison updates instantly.</p>{options.slice(0,6).map(o=><label className={styles.compareRow} key={o.id}><input type="checkbox" checked={compare.includes(o.id)} onChange={()=>toggle(o.id)}/><span>{o.type}</span></label>)}{compareOptions.length>0&&<div className={styles.compareTable}>{compareOptions.map(o=><div className={styles.compareCell} key={o.id}><b>{o.type}</b><span>{money(o.fareMin,o.fareMax)}</span><br/><span>{duration(o.duration)} · {o.safety}</span><br/><span>{o.reliability} reliability · {o.transfers} transfer{o.transfers===1?'':'s'}</span></div>)}</div>}</div>
      <div className={styles.card}><h3 className={styles.sideTitle}>Local Fare Estimate</h3><p className={styles.sideLead}>Compare local modes, estimate this route, and check a quoted fare for possible overcharging.</p><a className={styles.smallBtn} href="#local-fares">Open fare checker →</a></div>
      <div className={styles.card}><h3 className={styles.sideTitle}>Journey Summary</h3><div className={styles.routeSummary}><div className={styles.summaryLine}><span>From</span><b>{query.origin||'Origin'}</b></div><div className={styles.summaryLine}><span>To</span><b>{query.destination||'Destination'}</b></div><div className={styles.summaryLine}><span>Priority</span><b>{priorityLabels[order[0]]}</b></div>{best&&<><div className={styles.summaryLine}><span>Recommended</span><b>{best.type}</b></div><div className={styles.summaryLine}><span>Fare</span><b>{money(best.fareMin,best.fareMax)}</b></div><div className={styles.summaryLine}><span>Time</span><b>{duration(best.duration)}</b></div></>}</div></div>
    </aside>
   </div>
   </div>{modal&&<DetailModal modal={modal} close={()=>setModal(null)}/>}</div>
}
function DetailModal({modal,close}:{modal:{kind:'reviews'|'safety'|'incidents';option:PlanOption};close:()=>void}){
 const o=modal.option;return <div className={styles.modalBackdrop} onClick={close}><div className={styles.modal} onClick={e=>e.stopPropagation()}><div className={styles.modalHead}><div><span className={styles.badge}>{modal.kind==='reviews'?'REVIEWS':modal.kind==='safety'?'SAFETY EVIDENCE':'INCIDENT HISTORY'}</span><h3>{modal.kind==='reviews'?`${o.rating}/5 from ${o.reviews} reviews`:modal.kind==='safety'?`${o.safety} safety · evidence behind the recommendation`:'Reported/demo incidents for this option'}</h3></div><button className={styles.close} onClick={close}><X size={17}/></button></div>
 {modal.kind==='reviews'&&<>{(o.reviewsData.length?o.reviewsData:[{reviewer:'Demo reviewer',rating:o.rating,date:'Aug 2026',text:'Illustrative review used for the SafeTrip demonstration.',safety:'Safety feedback is illustrative.',comfort:'Comfort feedback is illustrative.'}]).map(r=><div className={styles.review} key={r.reviewer}><div className={styles.reviewTop}><b>{r.reviewer} · ★ {r.rating}</b><span>{r.date}</span></div><p>{r.text}</p><small>Safety: {r.safety} · Comfort: {r.comfort}</small></div>)}</>}
 {modal.kind==='safety'&&<div className={styles.detailGrid}>{[['Route Safety',o.routeSafety],['Operator Verification',o.verified?'Verified in demo':'Not verified in demo'],['CCTV / Monitoring',o.cctv],['Emergency Support',o.emergency],['Night Travel',o.night],['Reliability',`${o.reliability} (${o.reliabilityValue}/10)`]].map(([a,b])=><div className={styles.detailBox} key={a}><b>{a}</b><span>{b}</span></div>)}</div>}
 {modal.kind==='incidents'&&<div>{o.incidents.map(i=><div className={styles.review} key={i.date+i.type}><div className={styles.reviewTop}><b>{i.type} · {i.severity}</b><span>{i.date}</span></div><p>{i.location} · {i.status}</p><small>{i.context}</small></div>)}</div>}
 <p className={styles.sideLead} style={{marginTop:14}}>Demo information is evidence for the interface demonstration, not a guarantee of current safety or live conditions.</p></div></div>
}
