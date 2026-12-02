import {writeFile} from 'node:fs/promises'
import {connect} from './mcp.mjs'
const DAY=86400
const venues=[{id:'pump-fun',label:'Pump.fun'},{id:'raydium-launchlab',label:'Raydium LaunchLab'}]
const date=process.argv[2]||'2026-10-31'
if(!/^\d{4}-\d{2}-\d{2}$/.test(date))throw Error('Use YYYY-MM-DD UTC')
const start=Date.parse(date+'T00:00:00Z')/1000
const now=Date.now()/1000
if(!Number.isFinite(start)||now<start+31*DAY||now>start+175*DAY)throw Error('Select a complete cohort 31–175 days old')
const end=start+DAY, before=start+31*DAY-1
const run=await connect()
const options={networks:'solana',sort:'pool_created_at_desc',pool_created_hour_min:Math.max(0,Math.floor((now-end)/3600)-2),pool_created_hour_max:Math.ceil((now-start)/3600)+2}
const summary='/onchain/pools/megafilter'
const sources=[]
for(const v of venues){
 const p={...options,dexes:v.id}
 const res=await run(`async function run(client) {
   const params=${JSON.stringify(p)} as const;
   const batches=[];
   for(let page=1;page<=4;page++){
    const {data}=await client.onchain.pools.megafilter.get({...params,page});
    batches.push(data.map(({attributes:a,relationships:r})=>[a.address,a.name,a.pool_created_at,a.reserve_in_usd,r.base_token.data.id,r.quote_token.data.id]));
    if(data.length<20||data.some(x=>Date.parse(x.attributes.pool_created_at)/1000<${start}))break;
   }
   return batches;
 }`,`Read source-ordered indexed ${v.label} Solana pool records for the frozen UTC inception cohort`)
 const found=res.flat().filter(([,,d])=>Date.parse(d)/1000>=start&&Date.parse(d)/1000<end)
 const uniq=Array.from(new Map(found.map(row=>[row[0],row])).values()).slice(0,12)
 if(!uniq.length)throw Error('Empty cohort: '+v.id)
 v.selected=uniq.map(([id,name,created,reserve,base,quote])=>({id,name,created,reserveAtCollection:Number.isFinite(+reserve)&&reserve!==null?+reserve:null,base,quote,venue:v.id}))
 sources.push({venue:v.id,endpoint:summary,options:p,pages:res.length,counts:res.map(x=>x.length),inWindow:found.length,retained:uniq.length})
 console.log(v.id,JSON.stringify({window:found.length,sample:uniq.length}))
}
const pools=venues.flatMap(v=>v.selected)
const blocks=Array.from({length:Math.ceil(pools.length/4)},(_,i)=>pools.slice(i*4,i*4+4))
for(const batch of blocks){
 const ids=batch.map(x=>x.id)
 const rows=await run(`async function run(client) {
 const ids=${JSON.stringify(ids)}, out=[];
 for(const id of ids){
  try{
   const r=await client.onchain.networks.pools.ohlcv.getTimeframe('day',{network:'solana',pool_address:id,limit:40,before_timestamp:${before},currency:'usd',include_empty_intervals:true});
   const data=r.data.attributes.ohlcv_list.filter(x=>x[0]>=${start}&&x[0]<=${before});
   out.push({id, candles:data.map(x=>[x[0],x[5]])});
  }catch(e){out.push({id,error:true})}
 }
 return out;
 }`, 'Read timestamped UTC daily historical USD volume for selected Solana pool addresses')
 for(const pool of batch){
  const r=rows.find(x=>x.id===pool.id)
  pool.volume=Array(31).fill(null)
  pool.providerStatus=r?.error||!r?'upstream unavailable':'returned'
  for(const [ts,v] of r?.candles??[]){
   const d=(ts-start)/DAY
   if(Number.isInteger(d)&&d>=0&&d<=30&&typeof v==='number'&&Number.isFinite(v)&&v>=0)pool.volume[d]=v
  }
  console.log(pool.venue,pool.id,pool.volume[0],pool.volume[7],pool.volume[30],pool.providerStatus)
 }
}
const snapshot={version:1,cohort:date,collectedAt:new Date().toISOString(),network:'solana',venues:venues.map(({id,label})=>({id,label})),sources,history:{endpoint:'/onchain/networks/solana/pools/{address}/ohlcv/day',before_timestamp:before,limit:40,currency:'usd',include_empty_intervals:true},pools}
if(!pools.some(p=>p.volume[7]!==null)||!pools.some(p=>p.volume[30]!==null))throw Error('No comparable data; existing snapshot preserved.')
await writeFile(new URL('../public/data.json',import.meta.url),JSON.stringify(snapshot,null,2)+'\n')
