export function statsFor(pools,day,threshold){
 const values=pools.map(p=>p.volume[day]).filter(v=>typeof v==='number'&&Number.isFinite(v)&&v>=0);
 const hits=values.filter(v=>v>=threshold).length;
 return {hits,observed:values.length,missing:pools.length-values.length,rate:!values.length?null:Math.round(100*hits/values.length)};
}
const escape=v=>{if(v===null||v===undefined)return ''; let s=String(v);if(typeof v==='string'&&/^\s*[=+\-@\t\r\n]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';};
export function csvFor(pools){
 return 'pool_address,venue,pool_name,created_utc,d1_volume_usd,d7_volume_usd,d30_volume_usd,source\r\n'+pools.map(p=>[p.id,p.venue,p.name,p.created,p.volume[1],p.volume[7],p.volume[30],'https://www.geckoterminal.com/solana/pools/'+p.id].map(escape).join(',')).join('\r\n')+'\r\n';
}
