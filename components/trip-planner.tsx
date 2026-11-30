
'use client';
import {FormEvent,useMemo,useState} from 'react';
import {useRouter} from 'next/navigation';
import {ArrowRight,ShieldCheck} from 'lucide-react';
import {allPriorities,priorityLabels,PriorityKey} from '@/lib/plan-data';
import styles from './plan-safe-trip.module.css';

const defaults=['safety','cost','time','reliability'] as PriorityKey[];
export function TripPlanner(){
 const router=useRouter();
 const [form,setForm]=useState({origin:'NIT Kurukshetra',destination:'Kurukshetra Railway Station',date:'',time:'',mode:'Any',travelType:'Solo',budget:''});
 const [priorities,setPriorities]=useState<PriorityKey[]>(defaults);
 const [extras,setExtras]=useState({preferDaytime:true,avoidIsolated:true,avoidHighRisk:true,preferRated:true,preferPublic:false,preferDirect:false});
 const [error,setError]=useState('');
 const choices=(i:number)=>allPriorities.filter(x=>x===priorities[i]||!priorities.includes(x)||x===priorities[i]);
 const set=(key:string,value:string)=>setForm(f=>({...f,[key]:value}));
 const setPriority=(i:number,value:PriorityKey)=>setPriorities(p=>{const n=[...p];n[i]=value;return n});
 function submit(e:FormEvent){e.preventDefault();if(!form.origin.trim()||!form.destination.trim()){setError('Please enter both a starting point and destination.');return;}if(new Set(priorities).size!==priorities.length){setError('Please choose a different priority in each field.');return;}setError('');const params=new URLSearchParams({...form});priorities.forEach((p,i)=>params.set(`priority${i+1}`,p));Object.entries(extras).forEach(([k,v])=>params.set(k,String(v)));if(typeof window!=='undefined')localStorage.setItem('safetrip-news-destination',form.destination);router.push('/results?'+params.toString())}
 return <form className={styles.wrap} onSubmit={submit}>
   <div className={styles.head}><div><span className={styles.demo}>LOCAL DEMO MODE · 10 KM AROUND NIT KURUKSHETRA</span><h2>Plan a safe trip</h2><p>Compare travel options using safety evidence, your priorities and estimated local fares.</p></div><div className={styles.icon}><ShieldCheck size={21}/></div></div>
   <div className={styles.formGrid}>
    <div className={styles.field}><label>STARTING POINT</label><input value={form.origin} onChange={e=>set('origin',e.target.value)} list="plan-places" required/></div>
    <div className={styles.field}><label>DESTINATION</label><input value={form.destination} onChange={e=>set('destination',e.target.value)} list="plan-places" required/></div>
    <datalist id="plan-places"><option value="NIT Kurukshetra"/><option value="Kurukshetra Railway Station"/><option value="Brahma Sarovar"/><option value="Thanesar"/><option value="Pipli"/></datalist>
    <div className={styles.field}><label>DATE</label><input type="date" value={form.date} onChange={e=>set('date',e.target.value)}/></div>
    <div className={styles.field}><label>TIME</label><input type="time" value={form.time} onChange={e=>set('time',e.target.value)}/></div>
    <div className={styles.field}><label>TRAVEL MODE</label><select value={form.mode} onChange={e=>set('mode',e.target.value)}><option>Any</option><option>Train</option><option>Bus</option><option>Taxi/Cab</option><option>Metro</option><option>Local transport</option></select></div>
    <div className={styles.field}><label>TRAVEL TYPE</label><select value={form.travelType} onChange={e=>set('travelType',e.target.value)}><option>Solo</option><option>Couple</option><option>Family</option><option>Group</option></select></div>
    <div className={`${styles.field} ${styles.span2}`}><label>MAXIMUM BUDGET <span className={styles.muted}>OPTIONAL</span></label><input type="number" min="0" placeholder="e.g. 500" value={form.budget} onChange={e=>set('budget',e.target.value)}/></div>
   </div>
   <div className={styles.prioritySection}><div className={styles.sectionTitle}><div><h3>What matters most?</h3><p>Choose your priorities in order. A choice used above cannot be selected again.</p></div><ShieldCheck size={19}/></div>
    <div className={styles.priorityGrid}>{priorities.map((p,i)=><div className={styles.priorityField} key={i}><label>PRIORITY {i+1}{i===0?' · MOST IMPORTANT':''}</label><select value={p} onChange={e=>setPriority(i,e.target.value as PriorityKey)}>{choices(i).map(x=><option value={x} key={x}>{priorityLabels[x]}</option>)}</select></div>)}</div>
    <div className={styles.explain}><ShieldCheck size={15}/>Recommendations are ranked according to your selected priorities: <b>{priorityLabels[priorities[0]]} → {priorityLabels[priorities[1]]} → {priorityLabels[priorities[2]]}</b>.</div>
   </div>
   <div className={styles.prioritySection}><div className={styles.sectionTitle}><div><h3>Additional safety preferences</h3><p>These refine the recommendation without replacing your priority order.</p></div></div>
    <div className={styles.checks}>{Object.entries({preferDaytime:'Prefer daytime travel',avoidIsolated:'Avoid isolated routes',avoidHighRisk:'Avoid high-risk areas',preferRated:'Prefer highly reviewed operators',preferPublic:'Prefer public transport',preferDirect:'Prefer direct routes'}).map(([key,label])=><label className={styles.check} key={key}><input type="checkbox" checked={(extras as any)[key]} onChange={e=>setExtras(x=>({...x,[key]:e.target.checked}))}/>{label}</label>)}</div>
   </div>
   {error&&<div className={styles.explain} role="alert">{error}</div>}
   <div className={styles.footer}><span className={styles.note}>Safety indicators and fares are demo estimates, not guarantees or live quotes.</span><button className={styles.button} type="submit">Find Safe Travel Options <ArrowRight size={17}/></button></div>
 </form>
}
