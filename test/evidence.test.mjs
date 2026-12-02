import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {statsFor,csvFor} from '../public/metrics.mjs';
test('explicit zero is observable; missing data is not zero',()=>{
 assert.deepEqual(statsFor([{volume:[null]},{volume:[0]},{volume:[100]}],0,100),{hits:1,observed:2,missing:1,rate:50});
 assert.deepEqual(statsFor([{volume:[null]}],0,1),{hits:0,observed:0,missing:1,rate:null});
});
test('CSV preserves absence and defuses unsafe spreadsheet formula starts',()=>{
 const csv=csvFor([{id:'blah',venue:'xyz',name:'=1+2',created:'date',volume:Array(31).fill(null)}]);
 assert.ok(csv.includes('"\'=1+2"'));assert.ok(csv.includes(',,,,"https://www.geckoterminal.com/solana/pools/blah"'));
});
test('published dataset has unique Solana pool addresses, dated records and valid candles',()=>{
 const data=JSON.parse(readFileSync(new URL('../public/data.json',import.meta.url)));
 assert.equal(data.network,'solana'); assert.equal(data.venues.length,2);
 assert.equal(new Set(data.pools.map(p=>p.id)).size,data.pools.length);
 for(const pool of data.pools){
  assert.match(pool.id,/^[1-9A-HJ-NP-Za-km-z]{32,44}$/);
  assert.equal(pool.created.slice(0,10),data.cohort);
  assert.equal(pool.volume.length,31);
  assert.ok(pool.volume.every(v=>v===null||(Number.isFinite(v)&&v>=0)));
 }
 assert.ok(statsFor(data.pools,7,100).observed>0); assert.ok(statsFor(data.pools,30,100).observed>0);
});
