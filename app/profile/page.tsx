
'use client';
import {useEffect,useState} from 'react';
import {Check,Edit3,ShieldCheck,SlidersHorizontal} from 'lucide-react';
import styles from '@/components/plan-safe-trip.module.css';

const priorities=['Safety','Cost','Travel Time','Reliability'];
export default function Profile(){
 const [editing,setEditing]=useState(false),[saved,setSaved]=useState(false);
 const [prefs,setPrefs]=useState({transport:'Train + Local Ride',budget:'Balanced',comfort:'Balanced',transfers:'Up to 1',verified:true,lit:true,monitored:true,isolated:true,night:true});
 useEffect(()=>{try{const raw=localStorage.getItem('safetrip-profile');if(raw)setPrefs({...prefs,...JSON.parse(raw)})}catch{}},[]);
 const save=()=>{localStorage.setItem('safetrip-profile',JSON.stringify(prefs));setEditing(false);setSaved(true);setTimeout(()=>setSaved(false),1800)};
 return <div className="container section"><div className={styles.head}><div><span className={styles.demo}>SAFE TRAVEL PROFILE</span><h1 style={{margin:'10px 0 6px'}}>Your travel preferences</h1><p className="muted">Set the choices SafeTrip can use when you plan a journey. Preferences stay in this browser for this MVP.</p></div><div className={styles.icon}><ShieldCheck size={22}/></div></div>
 <div style={{display:'grid',gridTemplateColumns:'minmax(0,1.5fr) minmax(260px,.8fr)',gap:18,marginTop:22}}>
  <div className={styles.wrap}>
   <div className={styles.sectionTitle}><div><h3>Travel priorities</h3><p>These appear as your default ranking when planning a trip.</p></div><button className={styles.smallBtn} onClick={()=>setEditing(!editing)}><Edit3 size={12}/>{editing?'Close':'Edit Profile'}</button></div>
   <div className={styles.priorityGrid}>{priorities.map((p,i)=><div className={styles.priorityField} key={p}><label>PRIORITY {i+1}</label><strong>{p}</strong></div>)}</div>
   <div className={styles.prioritySection}><div className={styles.sectionTitle}><div><h3>Preferred travel</h3><p>Simple defaults for future recommendations.</p></div><SlidersHorizontal size={18}/></div>
    <div className={styles.formGrid}><div className={styles.field}><label>PREFERRED TRANSPORT</label><select disabled={!editing} value={prefs.transport} onChange={e=>setPrefs({...prefs,transport:e.target.value})}><option>Train + Local Ride</option><option>Bus + Local Ride</option><option>Cab</option><option>Public transport</option></select></div><div className={styles.field}><label>BUDGET PREFERENCE</label><select disabled={!editing} value={prefs.budget} onChange={e=>setPrefs({...prefs,budget:e.target.value})}><option>Budget focused</option><option>Balanced</option><option>Comfort focused</option></select></div><div className={styles.field}><label>COMFORT</label><select disabled={!editing} value={prefs.comfort} onChange={e=>setPrefs({...prefs,comfort:e.target.value})}><option>Basic</option><option>Balanced</option><option>High comfort</option></select></div><div className={styles.field}><label>MAX TRANSFERS</label><select disabled={!editing} value={prefs.transfers} onChange={e=>setPrefs({...prefs,transfers:e.target.value})}><option>0</option><option>Up to 1</option><option>Up to 2</option></select></div></div>
   </div>
   <div className={styles.prioritySection}><div className={styles.sectionTitle}><div><h3>Safety preferences</h3><p>These preferences can refine recommendations and warnings.</p></div></div>
    <div className={styles.checks}>{[['verified','Prefer verified operators'],['lit','Prefer well-lit routes'],['monitored','Prefer monitored stations'],['isolated','Avoid isolated transfers'],['night','Show night travel warnings']].map(([k,l])=><label className={styles.check} key={k}><input type="checkbox" disabled={!editing} checked={(prefs as any)[k]} onChange={e=>setPrefs({...prefs,[k]:e.target.checked})}/><Check size={14}/>{l}</label>)}</div>
   </div>
   {editing&&<div className={styles.footer}><span className={styles.note}>Changes apply to this browser's MVP profile.</span><button className={styles.button} onClick={save}>Save Preferences</button></div>}{saved&&<div className={styles.explain}><Check size={15}/> Preferences saved.</div>}
  </div>
  <div><div className={styles.card}><h3 className={styles.sideTitle}>Recent trips</h3><div className={styles.routeSummary}><div className={styles.summaryLine}><span>Delhi → Gurugram</span><b>Train + Auto</b></div><div className={styles.summaryLine}><span>Safety</span><b>High</b></div><div className={styles.summaryLine}><span>Chandigarh → Delhi</span><b>AC Bus</b></div><div className={styles.summaryLine}><span>Safety</span><b>High</b></div></div></div>
   <div className={styles.card}><h3 className={styles.sideTitle}>Emergency information</h3><p className={styles.sideLead}>Keep emergency details concise and accessible. Existing emergency functionality remains on its own page.</p><div className={styles.explain}><ShieldCheck size={15}/><span>Emergency number: <b>112</b></span></div></div>
   <div className={styles.card}><h3 className={styles.sideTitle}>Account</h3><div className={styles.routeSummary}><span className={styles.sub}>Edit Profile · Preferences · Notifications · Privacy · Logout</span></div></div>
  </div>
 </div>
 </div>
}
