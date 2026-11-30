import { NextResponse } from 'next/server';
import { z } from 'zod';
import { checkUrl } from '@/lib/security';
const schema=z.object({url:z.string().min(1).max(2048)});
export async function POST(req:Request){try{const body=await req.json();const parsed=schema.parse(body);return NextResponse.json(checkUrl(parsed.url));}catch(e){return NextResponse.json({error:'Invalid request'},{status:400});}}
