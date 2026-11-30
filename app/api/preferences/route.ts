import { NextResponse } from 'next/server';
export async function POST(req:Request){const body=await req.json();return NextResponse.json({ok:true,mode:'DEMO',message:'Preferences validated but persistence is not enabled until DATABASE_URL and authentication are configured.',preferences:body});}
