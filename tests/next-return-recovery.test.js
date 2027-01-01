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

for (const priorFailure of [false,true]) test(`return after an interrupted refresh retries station ${priorFailure?'after a previous failure':'with a recently verified cache'}`,async()=>{
 const {createMeteoStore}=await import('../meteo-next-data/index.mjs');
 let now=base,mode='initial',release;const calls=[];
 const started=new Promise(resolve=>{release=resolve;});
 const store=createMeteoStore(stations,{now:()=>now,fetcher:async(url,{signal})=>{
  const id=url.includes('/0/')?'0':'1';calls.push(id);
  if(id==='0'&&mode==='fail')return new Response('',{status:503});
  if(id==='0'&&mode==='pending')return new Promise((_resolve,reject)=>{
   signal.addEventListener('abort',()=>reject(new DOMException('Aborted','AbortError')),{once:true});
   release();
  });
  const value=id==='0'?(mode==='new'?9:1):2;
  return new Response(header+`30.12.2026,11:${value===9?'59':'58'},${value},1000,,0,0,,4`);
 }});
 await store.select('0');
 const first=store.snapshot();assert.equal(first.latest.temp,1);
 now+=30000;
 if(priorFailure){mode='fail';await store.refresh();assert.ok(store.snapshot().error);}
 mode='pending';const inFlight=store.refresh();await started;
 assert.equal(store.snapshot().loading,true);
 await store.select('1');await inFlight;
 assert.equal(store.snapshot().latest.temp,2);
 mode='new';now+=15000;
 await store.select('0');
 const returned=store.snapshot();
 assert.equal(returned.latest.temp,9,'aborted refresh must not make an older checkedAt healthy');
 assert.equal(returned.receipt.at,now);
 assert.equal(returned.error,null);assert.equal(returned.loading,false);
 assert.deepEqual(calls,priorFailure?['0','0','0','0','1','0']:['0','0','1','0']);
 await store.select('1');await store.select('0');
 assert.deepEqual(calls,priorFailure?['0','0','0','0','1','0']:['0','0','1','0'],'completed cache remains healthy');
});
