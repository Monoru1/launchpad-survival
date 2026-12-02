import {statsFor, csvFor} from './metrics.mjs';
const $=id=>document.getElementById(id);
const money=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2});
const element=(tag,cls,text)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(text!==undefined)a.textContent=text;return a;};
const dollars=n=>n===null?'Unavailable':money.format(n);
async function main(){
 const r=await fetch('/data.json'); if(!r.ok)throw Error('Missing dataset'); const data=await r.json();
 if(data.version!==1||!data.pools?.length)throw Error('Unexpected dataset');
 const {pools}=data, map=new Map(data.venues.map(v=>[v.id,v.label]));
 $('cohort').textContent='COHORT '+data.cohort+' UTC';$('coverage').textContent=pools.length+' INDEXED POOLS';
 for(const v of data.venues){const opt=element('option','',v.label);opt.value=v.id;$('venue').append(opt);}
 const render=()=>{
  const threshold=+$('threshold').value, all7=statsFor(pools,7,threshold), all30=statsFor(pools,30,threshold);
  $('finding').textContent='In this sample, '+all7.hits+' of '+all7.observed+' observable pools reached '+money.format(threshold)+' on day 7. On day 30, '+all30.hits+' of '+all30.observed+' did. '+(all7.missing||all30.missing?'Some pools had no available candle.':'All selected pools had data at both checkpoints.');
  const paired=pools.filter(p=>p.volume[7]!==null&&p.volume[30]!==null);
  const a=statsFor(paired,7,threshold),b=statsFor(paired,30,threshold);
  $('paired').textContent=paired.length?'Matched check: among the same '+paired.length+' pools observed on both days, '+a.hits+' met the threshold at D+7 and '+b.hits+' at D+30.':'No pool has both checkpoints; a matched comparison is not available.';
  $('stats').replaceChildren(...[['DAY +7',all7.rate===null?'n/a':all7.rate+'%',all7.hits+' met threshold · '+all7.missing+' unavailable'],['DAY +30',all30.rate===null?'n/a':all30.rate+'%',all30.hits+' met threshold · '+all30.missing+' unavailable'],['INDEXED SAMPLE',pools.length,'Pools across '+map.size+' launch venues']].map(([label,num,caption])=>{
   const box=element('article','stat');box.append(element('small','',label),element('b','',num),element('p','',caption));return box;
  }));
  $('chart').replaceChildren(...data.venues.map(({id,label})=>{
   const venue=element('div','venue'), wrap=element('div');
   venue.append(element('strong','',label),wrap);
   [7,30].forEach(day=>{const s=statsFor(pools.filter(p=>p.venue===id),day,threshold);
    const line=element('div','checkpoint'),rail=element('div','meter'),bar=element('span');
    rail.setAttribute('aria-hidden','true');bar.style.setProperty('--pc',(s.rate??0)+'%');rail.append(bar);line.append(rail,element('span','measure','D+'+day+' '+s.hits+'/'+s.observed+' · '+s.missing+' unknown'));wrap.append(line);
   });return venue;
  }));
  const q=$('query').value.toLowerCase().trim(), venue=$('venue').value, sort=$('sort').value;
  const filtered=pools.filter(p=>(!venue||p.venue===venue)&&(!q||(p.name+' '+p.id).toLowerCase().includes(q))).toSorted((a,b)=>{
   const day=sort==='d7'?7:30;return (sort!=='created'?((b.volume[day]??-1)-(a.volume[day]??-1)):0)||b.created.localeCompare(a.created)||a.id.localeCompare(b.id);
  });
  $('rows-count').textContent=filtered.length+' of '+pools.length+' pools · Collected '+new Date(data.collectedAt).toISOString().slice(0,16).replace('T',' ')+' UTC';
  $('rows').replaceChildren(...filtered.map(p=>{
   const row=element('tr'), label=element('td'), name=element('div','',p.name);
   name.title=p.name;label.append(name,element('small','',map.get(p.venue)+' · '+p.id.slice(0,6)+'…'+p.id.slice(-4)));row.append(label,element('td','',p.created.slice(0,10)));
   [1,7,30].forEach(day=>{const n=p.volume[day];row.append(element('td',n===null?'unknown':n>=threshold?'hit':'',dollars(n)));});
   const cell=element('td'), a=element('a','source','GeckoTerminal ↗');a.href='https://www.geckoterminal.com/solana/pools/'+encodeURIComponent(p.id);a.setAttribute('aria-label','GeckoTerminal market for '+p.name);cell.append(a);row.append(cell);return row;
  }));
  $('csv').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csvFor(filtered)],{type:'text/csv;charset=utf-8'}));a.download='aftermint-'+data.cohort+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};
 };
 ['threshold','venue','sort'].forEach(id=>$(id).addEventListener('change',render));$('query').addEventListener('input',render);
 render();$('report').hidden=false;
}
main().catch(()=>{$('error').hidden=false;$('cohort').textContent='Snapshot unavailable';});
