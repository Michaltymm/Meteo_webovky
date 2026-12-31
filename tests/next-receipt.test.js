const test=require('node:test');
const assert=require('node:assert/strict');
const header='Datum,Čas,T,P,H,I,R,N,V\n';
const sample=(time,t=1)=>'30.12.2026,'+time+','+t+',1000,,0,1,,4\n';
const base=+new Date(2026,11,30,12);
const stations=['0','1'].map(id=>({id,sheetId:id,sheetName:'Tab',source:'sheets',interval:300}));
test('Sheets receipts record observed new values, not the measurement timestamp or repeat fetches',async()=>{
 const {createMeteoStore}=await import('../meteo-next-data/index.mjs');
 let now=base,body=header+sample('11:58'),fail=false;
 const s=createMeteoStore(stations,{now:()=>now,fetcher:async()=>fail?new Response('',{status:503}):new Response(body)});
 assert.equal(s.snapshot().receipt,null);
 await s.select('0');assert.deepEqual(s.snapshot().receipt,{at:base,source:'sheets',first:true});
 now+=60000;await s.refresh();assert.equal(s.snapshot().receipt.at,base);
 body+=sample('11:55');await s.loadFull();assert.equal(s.snapshot().receipt.at,base);
 body=header+sample('11:58')+sample('11:58',2);now+=60000;await s.refresh();
 assert.deepEqual(s.snapshot().receipt,{at:now,source:'sheets',first:false});
 const second=now;now+=60000;body=header+sample('11:58');await s.refresh();assert.equal(s.snapshot().receipt.at,second);
 body=header+sample('11:59')+sample('12:10',9);await s.refresh();assert.equal(s.snapshot().receipt.at,now);
 const third=now;now+=60000;body=header+sample('11:57');await s.refresh();assert.equal(s.snapshot().receipt.at,third);
 fail=true;await s.refresh();assert.ok(s.snapshot().error);assert.equal(s.snapshot().receipt.at,third);
 fail=false;await s.select('1');assert.equal(s.snapshot().receipt.at,now);assert.equal(s.snapshot().receipt.first,true);
 await s.select('0');assert.equal(s.snapshot().receipt.at,third);
});
test('retained MQTT, invalid and wrong-station messages cannot refresh receipt',async()=>{
 const {createMeteoStore}=await import('../meteo-next-data/index.mjs');
 const s=createMeteoStore([{...stations[0],source:'mqtt'}],{now:()=>base});
 await s.select('0');
 s.ingest('0',{temp:0},base,{retained:true});assert.equal(s.snapshot().receipt,null);
 assert.equal(s.ingest('1',{temp:0},base),false);assert.equal(s.ingest('0',{temp:NaN},base),false);
 s.ingest('0',{temp:0},base);assert.deepEqual(s.snapshot().receipt,{at:base,source:'mqtt',first:false});
 s.ingest('0',{temp:8},base+60000,{retained:true});assert.equal(s.snapshot().receipt.at,base);
});
test('future-only Sheets and late cancelled station responses do not create a receipt',async()=>{
 const {createMeteoStore}=await import('../meteo-next-data/index.mjs');
 let release;
 const first=new Promise(resolve=>release=resolve);
 const s=createMeteoStore(stations,{now:()=>base,fetcher:url=>url.includes('/0/')?first:Promise.resolve(new Response(header+sample('12:10')))});
 const before=s.select('0');await Promise.resolve();await s.select('1');
 assert.equal(s.snapshot().receipt,null);
 release(new Response(header+sample('11:58')));await before;
 assert.equal(s.snapshot().station.id,'1');assert.equal(s.snapshot().receipt,null);
});

test('Sheets does not re-receive an unchanged future row when the clock catches up',async()=>{
 const {createMeteoStore}=await import('../meteo-next-data/index.mjs');
 let now=base,body=header+sample('12:05',9)+sample('11:58'),calls=0;
 const store=createMeteoStore(stations,{now:()=>now,fetcher:async()=>{calls++;return new Response(body);}});
 await store.select('0');
 assert.equal(store.snapshot().latest.temp,1);
 assert.deepEqual(store.snapshot().receipt,{at:base,source:'sheets',first:true});
 now+=3*60000;await store.refresh();
 assert.equal(store.snapshot().receipt.at,base);
 now+=3*60000;
 assert.equal(store.snapshot().latest.temp,9);
 assert.deepEqual(store.snapshot().receipt,{at:base,source:'sheets',first:true});
 await store.refresh();
 assert.deepEqual(store.snapshot().receipt,{at:base,source:'sheets',first:true});
 const newer=now+60000;now=newer;body=header+sample('12:07',0)+body.slice(header.length);
 await store.refresh();
 assert.deepEqual(store.snapshot().receipt,{at:newer,source:'sheets',first:false});
 assert.equal(store.snapshot().latest.temp,0);
 assert.equal(calls,4);
});

test('future-only Sheets records become eligible with their actual first fetch time, not the clock or repeat-fetch time',async()=>{
 const {createMeteoStore}=await import('../meteo-next-data/index.mjs');
 let now=base,body=header+sample('12:05',7),calls=0;
 const store=createMeteoStore(stations,{now:()=>now,fetcher:async()=>{calls++;return new Response(body);}});
 await store.select('0');
 assert.equal(store.snapshot().latest,null);assert.equal(store.snapshot().receipt,null);
 now+=60000;await store.refresh();
 assert.equal(store.snapshot().receipt,null);
 // A second value at the same timestamp arrives while still future. Only that
 // signature is new; repeated copies do not advance its actual receipt time.
 const second=now+60000;now=second;body+=sample('12:05',8);await store.refresh();
 now+=60000;await store.refresh();
 assert.equal(store.snapshot().receipt,null);
 now=base+5*60000;
 assert.equal(store.snapshot().futureCount,0);
 assert.equal(store.snapshot().latest.temp,7);
 assert.deepEqual(store.snapshot().receipt,{at:second,source:'sheets',first:true});
 assert.equal(calls,4,'clock tick must not initiate a request');
 await store.refresh();
 assert.equal(store.snapshot().receipt.at,second);
});

test('promotion of a future Sheets row cannot displace later MQTT or revive a deleted row',async()=>{
 const {createMeteoStore}=await import('../meteo-next-data/index.mjs');
 let now=base,body=header+sample('12:05',9)+sample('11:58',1);
 const store=createMeteoStore([{...stations[0],source:'both'}],{now:()=>now,fetcher:async()=>new Response(body)});
 await store.select('0');
 now+=60000;store.ingest('0',{temp:0},now);
 const mqtt=store.snapshot().receipt;
 body=header+sample('11:58',1)+sample('12:06',5);
 await store.refresh();
 now=base+5*60000;assert.deepEqual(store.snapshot().receipt,mqtt);
 assert.equal(store.snapshot().latest.temp,0,'deleted future reading must not reappear');
 now+=60000;assert.deepEqual(store.snapshot().receipt,mqtt);
 assert.equal(store.snapshot().latest.temp,5);
 await store.refresh();assert.deepEqual(store.snapshot().receipt,mqtt);
});
