
export type PriorityKey = 'safety'|'cost'|'time'|'comfort'|'reliability'|'transfers'|'reviews'|'night';
export type PlanPrefs = Record<PriorityKey, number>;
export type DemoReview = {reviewer:string;rating:number;date:string;text:string;safety:string;comfort:string};
export type Incident = {date:string;location:string;type:string;severity:'Low'|'Medium'|'High';status:string;context:string};
export type PlanOption = {
 id:string; mode:'Rail'|'Bus'|'Cab'; type:string; subcategory:string; provider:string;
 fareMin:number; fareMax:number; duration:number; safety:'High'|'Moderate'|'Caution';
 safetyValue:number; reliability:'High'|'Medium'|'Low'; reliabilityValue:number;
 rating:number; reviews:number; transfers:number; daytime:boolean; verified:boolean;cctv:string;
 routeSafety:string; emergency:string; night:string; reasons:string[]; limitations:string[];
 checkpoints:string[]; incidents:Incident[]; reviewsData:DemoReview[];
};

const incident=(type:string,severity:'Low'|'Medium'|'High',date:string):Incident=>({
 date,location:'Major route / station checkpoint',type,severity,status:'Resolved',
 context:'Illustrative demo record used to explain the type of safety evidence SafeTrip would surface.'
});

export const options:PlanOption[]=[
{id:'express',mode:'Rail',type:'Express Train',subcategory:'Express · Chair Car',provider:'Kurukshetra Express Link',fareMin:300,fareMax:450,duration:140,safety:'High',safetyValue:9.1,reliability:'High',reliabilityValue:9.1,rating:4.6,reviews:842,transfers:1,daytime:true,verified:true,cctv:'Available at major station areas and monitored platforms',routeSafety:'Major station-to-station route with staffed stops and well-lit boarding areas.',emergency:'112 emergency support plus station/operator assistance where available.',night:'Prefer daytime; late-night staffing and service frequency may be limited.',reasons:['Strong safety history','Verified service information','CCTV-covered station areas','High reliability','Matches safety-focused priorities'],limitations:['Fixed departure times','Slightly higher fare than local options'],checkpoints:['Staffed major station','CCTV-covered platform','Marked passenger access'],incidents:[incident('Service disruption','Low','12 Aug 2026')],reviewsData:[
{reviewer:'Aarav S.',rating:5,date:'18 Aug 2026',text:'Clear platform information and comfortable afternoon journey.',safety:'Felt well monitored at the station.',comfort:'Clean seating and orderly boarding.'},
{reviewer:'Meera K.',rating:4.5,date:'02 Aug 2026',text:'Reliable option with an easy platform flow.',safety:'Staff were visible around the boarding area.',comfort:'Comfortable for the journey.'}]},
{id:'localtrain',mode:'Rail',type:'Local Train',subcategory:'Local · Passenger',provider:'Local Passenger Rail',fareMin:60,fareMax:130,duration:175,safety:'High',safetyValue:8.3,reliability:'Medium',reliabilityValue:7.8,rating:4.1,reviews:516,transfers:1,daytime:true,verified:true,cctv:'Available at major stations',routeSafety:'Uses major railway access points; crowding can increase at peak periods.',emergency:'112 plus railway/station assistance where available.',night:'Daytime is preferred because staffing and frequency can vary late at night.',reasons:['Low typical cost','Public transport network','Major station access','Good daytime fit'],limitations:['Longer travel time','Crowding can increase at peak hours'],checkpoints:['Staffed station','Well-lit boarding area','Major interchange'],incidents:[incident('Crowding-related delay','Low','05 Aug 2026')],reviewsData:[]},
{id:'govbus',mode:'Bus',type:'Government Bus',subcategory:'AC · Government',provider:'State Bus Service',fareMin:180,fareMax:280,duration:185,safety:'High',safetyValue:8.4,reliability:'High',reliabilityValue:8,rating:4.2,reviews:624,transfers:0,daytime:true,verified:true,cctv:'Available at main bus stands; operator dependent on vehicle',routeSafety:'Direct route using main roads and established bus stops.',emergency:'112 and staffed bus-stand/operator assistance where available.',night:'Good daytime fit; late-night frequency may be limited.',reasons:['Verified public operator','Direct route','Regularly monitored bus stand','Good reviews'],limitations:['Less frequent late at night','Traffic can affect arrival time'],checkpoints:['Main bus stand','Staffed boarding point','Well-lit waiting area'],incidents:[incident('Traffic delay','Medium','09 Aug 2026')],reviewsData:[]},
{id:'privatebus',mode:'Bus',type:'Private AC Bus',subcategory:'AC · Private',provider:'Private AC Coach',fareMin:220,fareMax:330,duration:165,safety:'High',safetyValue:8.0,reliability:'Medium',reliabilityValue:7.7,rating:4.3,reviews:391,transfers:0,daytime:true,verified:true,cctv:'Operator dependent; pickup location is monitored in demo',routeSafety:'Direct connection through known pickup points and main roads.',emergency:'112 plus operator support where available.',night:'Check the actual late-night operator schedule before choosing.',reasons:['Strong comfort and reviews','Direct connection','Known pickup point','Good operator feedback'],limitations:['Operator-specific availability','Higher fare than government bus'],checkpoints:['Known pickup point','Operator desk','Main-road route'],incidents:[incident('Schedule change','Low','15 Aug 2026')],reviewsData:[]},
{id:'cab',mode:'Cab',type:'Standard Cab',subcategory:'Standard · App Cab',provider:'App Cab Standard',fareMin:200,fareMax:320,duration:115,safety:'High',safetyValue:8.5,reliability:'High',reliabilityValue:8.3,rating:4.5,reviews:1120,transfers:0,daytime:true,verified:true,cctv:'App trip monitoring and pickup confirmation in demo',routeSafety:'Door-to-door main-road routing with a confirmed pickup landmark.',emergency:'112 plus in-app/operator support where available.',night:'Better than an unverified street pickup, but verify driver and vehicle before boarding.',reasons:['Door-to-door trip','Strong review volume','Direct route','Operator verification in demo'],limitations:['Dynamic pricing may raise cost','Driver/vehicle details require live verification'],checkpoints:['App pickup confirmation','Main-road route','Pickup landmark'],incidents:[incident('Pickup delay','Low','20 Aug 2026')],reviewsData:[
{reviewer:'Rohan P.',rating:5,date:'20 Aug 2026',text:'Driver and vehicle details were visible before pickup.',safety:'Pickup verification made the trip feel more controlled.',comfort:'Fast and comfortable.'},
{reviewer:'Isha M.',rating:4,date:'11 Aug 2026',text:'Fast and comfortable; price increased during peak demand.',safety:'Would still verify the vehicle before boarding.',comfort:'Good for a direct trip.'}]},
{id:'shared',mode:'Cab',type:'Shared Cab',subcategory:'Shared · Ride',provider:'Shared Cab',fareMin:120,fareMax:200,duration:135,safety:'Moderate',safetyValue:7.7,reliability:'Medium',reliabilityValue:7.4,rating:3.9,reviews:438,transfers:0,daytime:true,verified:false,cctv:'Depends on provider/pickup location',routeSafety:'Main-road route; shared pickup requires attention to the meeting point.',emergency:'112; verify the provider\'s support channel before travel.',night:'Less preferred at night; use a verified pickup point.',reasons:['Lower typical fare','Direct road connection','Good daytime availability'],limitations:['Pickup may take longer','Shared rides can feel crowded','Provider verification varies'],checkpoints:['Designated pickup','Main road','Shared-ride meeting point'],incidents:[incident('Pickup crowding','Medium','03 Aug 2026')],reviewsData:[]},
{id:'auto',mode:'Cab',type:'Auto / E-rickshaw',subcategory:'Auto · Local Ride',provider:'Local Auto / E-rickshaw',fareMin:60,fareMax:150,duration:130,safety:'Moderate',safetyValue:7.4,reliability:'Medium',reliabilityValue:7.2,rating:3.8,reviews:287,transfers:0,daytime:true,verified:false,cctv:'Not guaranteed; use public pickup landmarks',routeSafety:'Suitable for local last-mile movement; avoid isolated pickup points.',emergency:'112; confirm driver/fare before departure.',night:'Night travel is less preferred; use a busy, well-lit pickup point.',reasons:['Low local cost','Flexible pickup','Useful for short last-mile trips'],limitations:['Fare can vary','Confirm fare before departure','Night travel is less preferred'],checkpoints:['Public pickup landmark','Main-road preference','Avoid isolated pickup'],incidents:[incident('Fare dispute','Low','07 Aug 2026')],reviewsData:[]}
];

export const priorityLabels:Record<PriorityKey,string>={safety:'Safety',cost:'Cost',time:'Travel Time',comfort:'Comfort',reliability:'Reliability',transfers:'Fewer Transfers',reviews:'Reviews',night:'Night-time Safety'};
export const allPriorities=Object.keys(priorityLabels) as PriorityKey[];

export function rankOptions(list:PlanOption[], order:PriorityKey[]){
 const weights:Record<PriorityKey,number>={safety:0,cost:0,time:0,comfort:0,reliability:0,transfers:0,reviews:0,night:0};
 order.forEach((k,i)=>weights[k]=Math.max(.08,(order.length-i)*.16));
 return [...list].map(o=>{
   const maxFare=Math.max(...list.map(x=>x.fareMax)), minFare=Math.min(...list.map(x=>x.fareMin));
   const maxTime=Math.max(...list.map(x=>x.duration)), minTime=Math.min(...list.map(x=>x.duration));
   const maxTransfers=Math.max(...list.map(x=>x.transfers),1);
   const cost=maxFare===minFare?1:1-(o.fareMin-minFare)/(maxFare-minFare);
   const time=maxTime===minTime?1:1-(o.duration-minTime)/(maxTime-minTime);
   const vals:Record<PriorityKey,number>={safety:o.safetyValue/10,cost,time,comfort:o.safetyValue/10*.25+o.rating/5*.75,reliability:o.reliabilityValue/10,transfers:1-o.transfers/maxTransfers,reviews:o.rating/5,night:o.daytime?1:.55};
   const total=order.reduce((s,k)=>s+weights[k],0)||1;
   const score=Math.round(order.reduce((s,k)=>s+vals[k]*weights[k],0)/total*100);
   return {option:o,score};
 }).sort((a,b)=>b.score-a.score);
}
export function localFare(origin:string,destination:string){
 const known=['NIT Kurukshetra','Kurukshetra Railway Station','Brahma Sarovar','Thanesar','Pipli'];
 const same=origin.trim().toLowerCase()===destination.trim().toLowerCase();
 const factor=same?0.65:(known.includes(origin)&&known.includes(destination)?1:1.1);
 const base=[['Auto',80,120],['E-rickshaw',60,100],['Local Cab',180,280],['Local Bus',20,40]] as const;
 return base.map(([name,a,b])=>({name,min:Math.round(a*factor/10)*10,max:Math.round(b*factor/10)*10}));
}
