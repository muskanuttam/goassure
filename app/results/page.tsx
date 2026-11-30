import { ResultsClient } from '@/components/results-client';
export default async function Results({searchParams}:{searchParams:Promise<Record<string,string|undefined>>}){return <ResultsClient query={await searchParams}/>}
