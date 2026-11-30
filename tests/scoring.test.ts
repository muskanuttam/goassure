import { describe, expect, it } from 'vitest';
import { rankOptions } from '../lib/scoring';
import { TravelOption } from '../lib/types';
const base: TravelOption[]=[
{id:'safe',providerName:'Safe',mode:'Train',cost:500,durationMinutes:240,comfortScore:7,reviewScore:8,safetyScore:9,safetyConfidence:'HIGH',safetyBasis:null,source:'DEMO'},
{id:'cheap',providerName:'Cheap',mode:'Bus',cost:100,durationMinutes:300,comfortScore:6,reviewScore:6,safetyScore:5,safetyConfidence:'HIGH',safetyBasis:null,source:'DEMO'}];
describe('recommendation engine',()=>{it('keeps safety central by default',()=>{const r=rankOptions(base,{safety:5,cost:3,time:3,comfort:2,preferDaytime:false,avoidIsolated:true,avoidHighRisk:true,preferRated:true,preferPublic:false,preferDirect:false});expect(r[0].option.id).toBe('safe')});it('does not invent a missing safety score',()=>{const r=rankOptions([{...base[0],safetyScore:null,safetyConfidence:'UNAVAILABLE'}],{safety:5,cost:3,time:3,comfort:2,preferDaytime:false,avoidIsolated:false,avoidHighRisk:true,preferRated:true,preferPublic:false,preferDirect:false});expect(r[0].option.safetyScore).toBeNull()})});
