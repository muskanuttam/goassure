
'use client';
import { MapPin, Route, ShieldCheck } from 'lucide-react';
import styles from './plan-safe-trip.module.css';

const places:Record<string,{x:number;y:number}>={
'NIT Kurukshetra':{x:19,y:68},'Kurukshetra Railway Station':{x:76,y:27},'Brahma Sarovar':{x:53,y:22},'Thanesar':{x:43,y:42},'Pipli':{x:82,y:55}
};
export function SafeTripMap({origin,destination}:{origin:string;destination:string}){
 const a=places[origin]||{x:18,y:70}, b=places[destination]||{x:80,y:28};
 const cx=(a.x+b.x)/2, cy=(a.y+b.y)/2-12;
 return <div className={styles.mapBox} aria-label={`Demo route map from ${origin} to ${destination}`}>
   <div className={styles.mapGrid}/>
   <div className={styles.mapRoad} style={{left:`${Math.min(a.x,b.x)}%`,top:`${Math.min(a.y,b.y)+18}%`,width:`${Math.max(35,Math.abs(b.x-a.x)+10)}%`,transform:`rotate(${Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI}deg)`}}/>
   <svg className={styles.routeSvg} viewBox="0 0 100 100" preserveAspectRatio="none"><path d={`M ${a.x} ${a.y} Q ${cx} ${cy} ${b.x} ${b.y}`} /></svg>
   <div className={styles.mapPin} style={{left:`${a.x}%`,top:`${a.y}%`}}><MapPin size={16}/><span>START</span></div>
   <div className={`${styles.mapPin} ${styles.destinationPin}`} style={{left:`${b.x}%`,top:`${b.y}%`}}><MapPin size={16}/><span>END</span></div>
   <div className={styles.mapLabel} style={{left:`${Math.max(3,a.x-8)}%`,top:`${Math.max(5,a.y-16)}%`}}><b>{origin}</b><small>Starting point</small></div>
   <div className={styles.mapLabel} style={{left:`${Math.min(68,b.x-5)}%`,top:`${Math.min(78,b.y+8)}%`}}><b>{destination}</b><small>Destination</small></div>
   <div className={styles.mapLegend}><span><Route size={13}/> Demo route</span><span><ShieldCheck size={13}/> Safety-aware journey view</span></div>
   <div className={styles.mapNotice}>Live map provider not connected · fallback route visualization</div>
 </div>
}
