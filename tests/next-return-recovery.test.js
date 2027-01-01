const test=require('node:test');
const assert=require('node:assert/strict');
const header='Datum,Čas,T,P,H,I,R,N,V\n';
const base=+new Date(2026,11,30,12);
const stations=['0','1'].map(id=>({id,sheetId:id,sheetName:'Tab',source:'sheets',interval:300}));
test('returning to a station with a failed refresh retries even during its cache TTL; healthy cache is reused',async()=>{
 const {createMeteoStore}=await import('../meteo-next-data/index.mjs');
 let now=base,failed=false,updated=false;const calls=[];
 const store=createMeteoStore(stations,{now:()=>now,fetcher:async url=>{
  const id=url.includes('/0/')?'0':'1';calls.push(id);
  if(id==='0'&&failed)return new Response('',{status:503});
  return new Response(header+(id==='0'?(updated?'30.12.2026,11:59,9':'30.12.2026,11:58,1'):'30.12.2026,11:58,2')+',1000,,0,0,,4');
 }});
 await store.select('0');assert.equal(store.snapshot().latest.temp,1);
 now+=60000;failed=true;await store.refresh();
 assert.ok(store.snapshot().error);assert.equal(store.snapshot().latest.temp,1);
 await store.select('1');assert.equal(store.snapshot().latest.temp,2);
 failed=false;updated=true;now+=15000;await store.select('0');
 assert.equal(store.snapshot().error,null);
 assert.equal(store.snapshot().latest.temp,9);
 assert.equal(store.snapshot().receipt.at,now);
 assert.deepEqual(calls,['0','0','0','1','0']);
 await store.select('1');await store.select('0');
 assert.deepEqual(calls,['0','0','0','1','0'],'do not refetch healthy cached stations');
});
