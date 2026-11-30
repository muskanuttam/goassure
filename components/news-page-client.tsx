'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, ArrowLeft, ChevronLeft, ChevronRight, Clock3, MapPin, Newspaper, RefreshCw } from 'lucide-react';
import type { TravelNewsItem } from '@/lib/news';

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Time unavailable' : date.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
}

export function NewsPageClient({ initialArea = '' }: { initialArea?: string }) {
  const [area, setArea] = useState(initialArea);
  const [input, setInput] = useState(initialArea);
  const [news, setNews] = useState<TravelNewsItem[]>([]);
  const [status, setStatus] = useState<'idle'|'locating'|'loading'|'ready'|'unavailable'>('idle');
  const [message, setMessage] = useState('');
  const [slide, setSlide] = useState(0);

  async function loadNews(target: string) {
    setArea(target); setInput(target); setStatus('loading'); setMessage(''); setSlide(0);
    try {
      const response = await fetch(`/api/news?area=${encodeURIComponent(target)}`, { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.message || 'Live travel news is temporarily unavailable.');
      setNews(data.news || []); setStatus('ready');
      if (!data.news?.length) setMessage('No major travel-related news was found for this area from the available sources.');
    } catch (error) {
      setNews([]); setStatus('unavailable'); setMessage(error instanceof Error ? error.message : 'Live travel news is temporarily unavailable.');
    }
  }

  async function useLocation() {
    if (!navigator.geolocation) { setStatus('unavailable'); setMessage('Location access is not available in this browser.'); return; }
    setStatus('locating'); setMessage('Requesting your current location…');
    navigator.geolocation.getCurrentPosition(async position => {
      try {
        const r = await fetch(`/api/news/location?lat=${position.coords.latitude}&lng=${position.coords.longitude}`, { cache: 'no-store' });
        const data = await r.json();
        if (!r.ok || !data.ok) throw new Error(data.message || 'Your location could not be resolved.');
        await loadNews(data.area);
      } catch (error) { setStatus('unavailable'); setMessage(error instanceof Error ? error.message : 'Your location could not be resolved.'); }
    }, () => { setStatus('unavailable'); setMessage('Location permission was unavailable. Choose a destination below if you want to view area news.'); }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 });
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requested = params.get('area')?.trim();
    const planned = localStorage.getItem('safetrip-news-destination')?.trim();
    if (requested) { loadNews(requested); return; }
    if (planned) { loadNews(planned); return; }
    useLocation();
  }, []);

  const categories = useMemo(() => Array.from(new Set(news.map(item => item.category))), [news]);
  const visible = news.slice(0, 12);
  const featured = visible.slice(0, 2);

  return <div className="newsPage container section">
    <div className="pageHead" style={{marginBottom:18}}><span className="eyebrow"><Newspaper size={15}/> Location-specific travel news</span><h1>News</h1><p className="muted">Important information that could affect travel in the selected city or area. SafeTrip does not invent current incidents.</p></div>
    <div className="newsLocationBar">
      <div><b>NEWS AREA</b><div className="selectedNewsArea"><MapPin size={16}/>{area || 'No location selected'}</div></div>
      <div className="newsLocationActions"><button className="button secondary" onClick={useLocation}><RefreshCw size={15}/> Use my location</button><form onSubmit={e=>{e.preventDefault(); if(input.trim()) loadNews(input.trim())}}><input aria-label="Search a city or destination for news" placeholder="Search city or destination" value={input} onChange={e=>setInput(e.target.value)}/><button className="button">View news</button></form></div>
    </div>
    {status==='loading'||status==='locating' ? <div className="newsState"><div className="spinner"/><h2>{status==='locating'?'Finding your area':'Loading travel news'}</h2><p className="muted">{message || 'Checking the configured live news source.'}</p></div> : status==='unavailable' ? <div className="newsState newsUnavailable"><AlertTriangle size={28}/><h2>Live travel news is unavailable</h2><p>{message || 'Live travel news is temporarily unavailable.'}</p></div> : !area ? <div className="newsState"><MapPin size={28}/><h2>A location is needed</h2><p>Allow location access or select a city/destination to see location-specific travel news.</p></div> : news.length===0 ? <div className="newsState"><h2>No major travel-related news</h2><p>{message}</p></div> : <>
      <div className="newsCategoryRow" aria-label="News categories">{categories.map(category=><span className="badge" key={category}>{category}</span>)}</div>
      <div className="newsGrid">{visible.map(item=><NewsCard item={item} key={item.id}/>)}</div>
    </>}
    <p className="dataNote">News is sourced from the configured live provider and linked to the original publisher. Publication times may differ from local update times. Verify critical instructions with the relevant official authority.</p>
  </div>
}

export function NewsCard({ item }: { item: TravelNewsItem }) {
  return <article className="newsCard"><div className="newsCardTop"><span className="badge">{item.category}</span>{item.official&&<span className="officialNewsBadge">Official/authority source</span>}</div><h2>{item.title}</h2><p>{item.summary}</p><div className="newsMeta"><span><Clock3 size={13}/> {formatDate(item.publishedAt)}</span><span><MapPin size={13}/> {item.area}</span></div><div className="newsSource"><b>{item.sourceName}</b><Link href={item.url} target="_blank" rel="noreferrer">Read original source →</Link></div></article>
}

export function NewsPreview({ area = '' }: { area?: string }) {
  const [news, setNews] = useState<TravelNewsItem[]>([]); const [message, setMessage] = useState(''); const [index,setIndex]=useState(0); const [resolvedArea,setResolvedArea]=useState(area); const [loading,setLoading]=useState(true);
  useEffect(()=>{
    async function start(){
      try {
        let target=area || localStorage.getItem('safetrip-news-destination')?.trim() || '';
        if(!target && navigator.geolocation){
          const pos=await new Promise<GeolocationPosition>((resolve,reject)=>navigator.geolocation.getCurrentPosition(resolve,reject,{timeout:8000,maximumAge:300000}));
          const r=await fetch(`/api/news/location?lat=${pos.coords.latitude}&lng=${pos.coords.longitude}`); const d=await r.json(); if(d.ok) target=d.area;
        }
        if(!target){setMessage('Allow location access to see local travel news.'); return;}
        setResolvedArea(target); const r=await fetch(`/api/news?area=${encodeURIComponent(target)}`); const d=await r.json(); if(!r.ok||!d.ok) throw new Error(d.message||'Live travel news is unavailable.'); setNews((d.news||[]).slice(0,2)); if(!(d.news||[]).length) setMessage('No major travel-related news was found for this area from the available sources.');
      } catch(error){setMessage(error instanceof Error?error.message:'Live travel news is temporarily unavailable.');} finally{setLoading(false)}
    } start();
  },[area]);
  const item=news[index] || news[0];
  return <section className="homeNews card" aria-labelledby="home-news-title"><div className="homeNewsHead"><div><span className="eyebrow"><Newspaper size={14}/> News</span><h2 id="home-news-title">Important travel news</h2>{resolvedArea&&<p className="muted small">For {resolvedArea}</p>}</div><Link className="button secondary" href={resolvedArea?`/news?area=${encodeURIComponent(resolvedArea)}`:'/news'}>MORE NEWS</Link></div>{loading?<div className="newsPreviewState"><div className="spinner"/></div>:item?<div className="newsPreviewItem"><span className="badge">{item.category}</span><h3>{item.title}</h3><p>{item.summary}</p><div className="newsPreviewControls"><button aria-label="Previous news" onClick={()=>setIndex((index-1+news.length)%news.length)} disabled={news.length<2}><ChevronLeft size={16}/></button><span>{index+1} / {news.length}</span><button aria-label="Next news" onClick={()=>setIndex((index+1)%news.length)} disabled={news.length<2}><ChevronRight size={16}/></button><Link href={item.url} target="_blank" rel="noreferrer">Original source</Link></div></div>:<div className="newsPreviewState"><p>{message||'Live travel news is not currently available.'}</p><Link className="button secondary" href="/news">Open News</Link></div>}</section>
}

export function BestMatchNews({ area }: { area: string }) {
  const [news,setNews]=useState<TravelNewsItem[]>([]); const [state,setState]=useState<'loading'|'ready'|'unavailable'>('loading'); const [message,setMessage]=useState('');
  useEffect(()=>{fetch(`/api/news?area=${encodeURIComponent(area)}`).then(async r=>{const d=await r.json(); if(!r.ok||!d.ok) throw new Error(d.message); setNews((d.news||[]).filter((x:TravelNewsItem)=>x.score>=45).slice(0,2)); setState('ready')}).catch(e=>{setMessage(e instanceof Error?e.message:'Live travel news is temporarily unavailable.');setState('unavailable')})},[area]);
  return <section className="bestMatchNews"><div className="bestMatchNewsHead"><div><span className="eyebrow">Important travel news</span><h3>Travel alerts for {area}</h3></div><Link className="button secondary" href={`/news?area=${encodeURIComponent(area)}`}>VIEW ALL AREA NEWS</Link></div>{state==='loading'?<div className="newsInlineLoading"><div className="spinner"/></div>:state==='unavailable'?<p className="muted">{message}</p>:news.length?news.map(item=><NewsCard item={item} key={item.id}/>):<p className="muted">No major travel-related alerts found for this area.</p>}</section>
}
