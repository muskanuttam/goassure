import { NextResponse } from 'next/server';
import { demoOptions, NIT_KKR } from '@/lib/demo-data';
import { rankOptions } from '@/lib/scoring';
import { z } from 'zod';
const schema=z.object({origin:z.string(),destination:z.string(),mode:z.string().optional(),safety:z.coerce.number().min(1).max(5).default(5),cost:z.coerce.number().min(1).max(5).default(3),time:z.coerce.number().min(1).max(5).default(3),comfort:z.coerce.number().min(1).max(5).default(2)});
export async function POST(req:Request){try{const b=schema.parse(await req.json());const options=demoOptions.filter(o=>b.mode==='Any'||!b.mode||o.mode===b.mode);return NextResponse.json({scope:NIT_KKR,mode:'DEMO',message:'Live transport provider not configured.',options:rankOptions(options,{safety:b.safety as any,cost:b.cost as any,time:b.time as any,comfort:b.comfort as any,preferDaytime:false,avoidIsolated:false,avoidHighRisk:true,preferRated:true,preferPublic:false,preferDirect:false})});}catch{return NextResponse.json({error:'Invalid trip request'},{status:400});}}
