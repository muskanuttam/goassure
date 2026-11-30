'use client';

import { useMemo, useState } from 'react';
import { MapPin, MessageSquare, ShieldCheck, SlidersHorizontal, Star, X } from 'lucide-react';
import { demoHotels } from '@/lib/demo-data';

type Hotel = typeof demoHotels[number];

export default function Accommodation() {
  const [sort, setSort] = useState('recommended');
  const [price, setPrice] = useState('all');
  const [distance, setDistance] = useState('all');
  const [rating, setRating] = useState('all');
  const [type, setType] = useState('all');
  const [selected, setSelected] = useState<Hotel | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const filtered = useMemo(() => {
    let items = [...demoHotels];
    if (price !== 'all') items = items.filter(h => price === 'low' ? h.price <= 1200 : price === 'mid' ? h.price > 1200 && h.price <= 1700 : h.price > 1700);
    if (distance !== 'all') items = items.filter(h => distance === 'near' ? h.distance <= 2 : h.distance <= 3);
    if (rating !== 'all') items = items.filter(h => h.rating >= Number(rating));
    if (type !== 'all') items = items.filter(() => type === 'hotel');
    if (sort === 'price') items.sort((a,b)=>a.price-b.price);
    if (sort === 'distance') items.sort((a,b)=>a.distance-b.distance);
    if (sort === 'reviews') items.sort((a,b)=>b.rating-a.rating);
    if (sort === 'recommended') items.sort((a,b)=>b.safety-a.safety || b.rating-a.rating);
    return items;
  }, [sort,price,distance,rating,type]);

  return <div className="container accommodationPage">
    <div className="pageHead accommodationHead"><div><span className="eyebrow"><ShieldCheck size={15}/> Accommodation</span><h1>Choose a stay on your terms.</h1><p className="sectionLead">Nearby options are shown first. Current inventory is <b>UNAVAILABLE</b>; the cards below are explicitly marked <b>DEMO DATA</b>.</p></div><div className="scopeMini"><MapPin size={16}/><span>10 km around NIT Kurukshetra</span></div></div>

    <section className="accommodationToolbar" aria-label="Accommodation filters">
      <div className="toolbarTitle"><SlidersHorizontal size={17}/><b>Filter & sort</b></div>
      <label>Sort<select value={sort} onChange={e=>setSort(e.target.value)}><option value="recommended">Recommended / safety-focused</option><option value="price">Price: low to high</option><option value="distance">Distance: nearest first</option><option value="reviews">Reviews: highest first</option></select></label>
      <label>Price<select value={price} onChange={e=>setPrice(e.target.value)}><option value="all">Any</option><option value="low">Up to ₹1,200</option><option value="mid">₹1,201–₹1,700</option><option value="high">₹1,701+</option></select></label>
      <label>Distance<select value={distance} onChange={e=>setDistance(e.target.value)}><option value="all">Any</option><option value="near">Up to 2 km</option><option value="scope">Up to 3 km</option></select></label>
      <label>Review rating<select value={rating} onChange={e=>setRating(e.target.value)}><option value="all">Any</option><option value="4.5">4.5+</option><option value="4">4.0+</option></select></label>
      <label>Type<select value={type} onChange={e=>setType(e.target.value)}><option value="all">All services</option><option value="hotel">Accommodation</option></select></label>
      <label>Female travelers<select disabled><option>UNAVAILABLE</option></select></label>
      <label>Safety / accessibility<select disabled><option>UNAVAILABLE</option></select></label>
    </section>

    <div className="dataNotice"><b>DEMO DATA</b> Prices, distances, ratings and accommodation names are illustrative. Availability, facilities, safety scores and booking outcomes are not verified. <span>Female-traveler preferences and live availability require connected provider data.</span></div>

    <div className="accommodationLayout">
      <section><div className="resultsCount">{filtered.length} option{filtered.length!==1?'s':''} shown <span>· ranked using your selected controls</span></div>{filtered.length ? <div className="accommodationGrid">{filtered.map(h=><HotelCard key={h.id} hotel={h} onSelect={()=>setSelected(h)}/>)}</div> : <div className="emptyState"><h3>No demo options match those filters.</h3><p>Relax a filter or switch back to the recommended view.</p></div>}</section>
      <aside className="card compareCard"><span className="demo">DATA STATUS</span><h2>Compare with confidence</h2><div className="compareLine"><span>Live availability</span><b>UNAVAILABLE</b></div><div className="compareLine"><span>Verified safety score</span><b>UNAVAILABLE</b></div><div className="compareLine"><span>Complete user reviews</span><b>UNAVAILABLE</b></div><div className="compareLine"><span>Official booking links</span><b>UNAVAILABLE</b></div><p className="small muted">We do not convert missing data into a positive claim. Connect legitimate accommodation and review providers to enable these fields.</p><button className="button secondary" onClick={()=>setReviewOpen(true)}><MessageSquare size={16}/> Add your review</button></aside>
    </div>

    {selected && <HotelDetails hotel={selected} onClose={()=>setSelected(null)} onReview={()=>{setSelected(null);setReviewOpen(true)}}/>}
    {reviewOpen && <ReviewModal submitted={submitted} setSubmitted={setSubmitted} onClose={()=>{setReviewOpen(false);setSubmitted(false)}}/>}
  </div>;
}

function HotelCard({hotel,onSelect}:{hotel:Hotel,onSelect:()=>void}) {
  return <article className="hotelCard"><div className="hotelCardTop"><span className="demo">DEMO DATA</span><span className="hotelDistance"><MapPin size={13}/> {hotel.distance} km*</span></div><h2>{hotel.name}</h2><p className="hotelAddress">Location details: <b>DEMO DATA</b></p><div className="hotelStats"><div><small>Illustrative price</small><b>₹{hotel.price}/night</b></div><div><small>Demo reviews</small><b><Star size={14}/> {hotel.rating}/5</b></div><div><small>Safety signal</small><b>UNAVAILABLE</b></div></div><div className="hotelTags"><span>Location-based</span><span>Review-aware</span><span>Safety-first ranking</span></div><div className="actions"><button className="button" onClick={onSelect}>View details</button><button className="button secondary" onClick={onSelect}>Compare</button></div><small className="cardFootnote">* Distance and all listing facts are demo-only.</small></article>;
}

function HotelDetails({hotel,onClose,onReview}:{hotel:Hotel,onClose:()=>void,onReview:()=>void}) {
  return <div className="modalBackdrop" role="dialog" aria-modal="true" aria-labelledby="hotel-details-title"><div className="modal detailModal"><div className="modalHead"><div><span className="demo">DEMO DATA</span><h2 id="hotel-details-title">{hotel.name}</h2></div><button className="iconButton" onClick={onClose} aria-label="Close accommodation details"><X/></button></div><div className="detailGrid"><div><h3>Location</h3><p className="muted">Full address: <b>UNAVAILABLE</b></p><p className="muted">Distance from NIT Kurukshetra: <b>DEMO DATA · {hotel.distance} km</b></p></div><div><h3>Services & facilities</h3><p className="muted">UNAVAILABLE — no verified facility feed is connected.</p></div><div><h3>Contact / official website</h3><p className="muted">UNAVAILABLE — no verified provider link is connected.</p></div><div><h3>Location notices</h3><p className="muted">No verified accommodation-specific notice is available in this MVP.</p></div></div><div className="reviewPanel"><div className="reviewPanelHead"><div><h3>Reviews</h3><p className="small muted">Complete verified reviews are <b>UNAVAILABLE</b>. The displayed rating is demo-only.</p></div><span className="demo">NO VERIFIED REVIEWS</span></div><div className="reviewUnavailable"><Star size={20}/><b>Review content unavailable</b><span>Do not treat the demo rating as a current user-review summary.</span></div><button className="button" onClick={onReview}><MessageSquare size={16}/> Add your review or problem report</button></div></div></div>;
}

function ReviewModal({onClose,submitted,setSubmitted}:{onClose:()=>void,submitted:boolean,setSubmitted:(v:boolean)=>void}) {
  function submit(e:React.FormEvent){e.preventDefault();setSubmitted(true)}
  return <div className="modalBackdrop" role="dialog" aria-modal="true" aria-labelledby="review-title"><div className="modal reviewModal"><div className="modalHead"><div><span className="eyebrow"><MessageSquare size={15}/> User report</span><h2 id="review-title">Share your experience</h2></div><button className="iconButton" onClick={onClose} aria-label="Close review form"><X/></button></div>{submitted ? <div className="successState"><ShieldCheck size={30}/><h3>Submitted for moderation</h3><p>Your report is stored as user-submitted content in this demo UI. It is not presented as a verified fact.</p><button className="button" onClick={onClose}>Close</button></div> : <form onSubmit={submit} className="reviewForm"><label>Rating<select required><option value="">Choose</option>{[1,2,3,4,5].map(n=><option key={n}>{n}/5</option>)}</select></label><label>Review / problem report<textarea required minLength={10} placeholder="What happened? Avoid passwords, OTPs, card numbers or other sensitive information."/></label><label>Service type<select><option>Accommodation</option><option>Booking</option><option>Transport</option><option>Travel link</option></select></label><label>Problem category (optional)<select><option>None</option><option>Payment failure</option><option>Cancellation / refund</option><option>Hidden charge</option><option>Booking confirmation delay</option><option>Incorrect listing</option><option>Technical error</option><option>Suspicious / fraudulent link</option></select></label><label>Date of experience<input type="date"/></label><label>Evidence / reference (optional)<input placeholder="Non-sensitive reference only"/></label><label className="privacyCheck"><input type="checkbox" required/> I understand this is user-submitted content and may be moderated before publication.</label><div className="notice">Privacy: never include passwords, OTPs, payment card details, government IDs or private contact information.</div><button className="button" type="submit">Submit for moderation</button></form>}</div></div>;
}
