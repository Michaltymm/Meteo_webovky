const test=require('node:test');
const assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const modules=Promise.all([import('../meteo-next-data/index.mjs'),import('../meteo-next-data/csv.mjs'),import('../meteo-next-data/optional.mjs')]);
const csv='Datum,Čas,T,P,H,I,R,N,V\n17.12.2026,12:00,0,1000,,0,1,,4\n17.12.2026,12:00,1,1000,45,0,1,,4\n17.12.2026,11:00,,,,,,,';
const stations=['a','b','c'].map((sheetId,id)=>({id:String(id),sheetId,sheetName:'Tab',source:'sheets',interval:300}));
test('verified interface consumes zero, null and two samples in the same minute',async()=>{
 const [,m]=await modules;const v=m.newCSVValidation(),r=m.parseHistoryCSV(csv,v);
 assert.deepEqual(r.map(x=>[x.temp,x.rainInc,x.hum]),[[0,0,null],[1,0,45],[null,null,null]]);
 assert.equal(m.hasCSVMeasurements(v),true);
});
test('Sheets rain diagnostics count accepted rows per sensor, including future rows but excluding invalid times',async()=>{
 const [{createMeteoStore}]=await modules;
 const sample=[
  'Datum,Čas,T,P,H,I,R,N,V',
  '17.12.2026,25:00,,,,99,99,,',
  '17.12.2026,12:05,,,,,9,,',
  '17.12.2026,11:59:41,,,,0,bad,,',
  '17.12.2026,11:55,,,,2bad,0,,',
  '17.12.2026,11:50,,,,"1,2 mm",4.5,,',
  '17.12.2026,11:45,7,,,,,,'
 ].join('\n');
 const store=createMeteoStore(stations,{
  now:()=>+new Date(2026,11,17,12),fetcher:async()=>new Response(sample)
 });
 await store.select('0');
 const {rows,validation,latest,futureCount,error}=store.snapshot();
 assert.equal(error,null);
 assert.equal(validation.reasons.DATETIME_INVALID,1);
 assert.equal(validation.accepted,5);
 assert.equal(futureCount,1);
 assert.deepEqual(rows.map(r=>[r.rainInc,r.rain]),[[null,9],[0,null],[null,0],[1.2,4.5],[null,null]]);
 assert.deepEqual(validation.sensors[3],{valid:2,empty:2,invalid:1});
 assert.deepEqual(validation.sensors[4],{valid:3,empty:1,invalid:1});
 assert.deepEqual([latest.time,latest.rainInc,latest.rain],['11:59:41',0,null]);
});
test('failed full data is shared: no repeat in queue, prior data preserved, manual retry succeeds',async()=>{
 const [{createMeteoStore}]=await modules;let fail=false,calls=0;
 const store=createMeteoStore(stations,{fetcher:async()=>{calls++;return fail?new Response('',{status:503}):new Response(csv);}});
 await store.select('0');fail=true;
 await Promise.all([store.loadFull(),store.loadFull(),store.loadFull()]);
 assert.equal(calls,2);assert.equal(store.snapshot().rows.length,3);assert.ok(store.snapshot().error);
 fail=false;await store.loadFull();assert.equal(calls,3);assert.equal(store.snapshot().full,true);
});
test('rapid A→B→A rejects late responses and does not clear a newer loading state',async()=>{
 const [{createMeteoStore}]=await modules;let requests=[];
 const store=createMeteoStore(stations,{fetcher:()=>new Promise(resolve=>requests.push(resolve))});
 const a=store.select('0');await Promise.resolve();
 const b=store.select('1');await Promise.resolve();
 const c=store.select('0');await Promise.resolve();
 requests[0](new Response(csv));await a;
 requests[1](new Response(csv));await b;
 assert.equal(store.snapshot().loading,true);assert.equal(store.snapshot().rows.length,0);
 requests[2](new Response(csv));await c;
 assert.equal(store.snapshot().station.id,'0');assert.equal(store.snapshot().rows.length,3);
});
test('MQTT-only never uses Sheets; source and zeros survive, UV uses exact UTC hour',async()=>{
 const [{createMeteoStore},,{readMQTT,loadUV}]=await modules;
 const store=createMeteoStore([{...stations[0],source:'mqtt'}],{fetcher:()=>assert.fail('Sheets not expected')});
 await store.select('0');await store.loadFull();await store.refresh();
 assert.equal(store.ingest('0',readMQTT('{"teplota":"0","vlhkost":"12bad"}'),1000),true);
 assert.equal(store.snapshot().rows[0].temp,0);assert.equal(store.snapshot().rows[0].hum,null);assert.equal(store.snapshot().rows[0].timeKind,'received');
 const uv=await loadUV({lat:50,lon:14},{now:7500000,fetcher:async()=>Response.json({hourly:{time:[3600,7200],uv_index:[3,0]}})});
 assert.deepEqual(uv,{time:7200000,value:0});
});
test('calendar Dnes and inclusive last day work across both Prague DST transitions',()=>{
 const js=`import assert from 'node:assert/strict'; import {bounds,selectRows} from './meteo-next-data/index.mjs';
 for(const [month,day,hours] of [[2,29,23],[9,25,25]]) {
 const begin=+new Date(2026,month,day),end=+new Date(2026,month,day+1);
 const key='2026-'+String(month+1).padStart(2,'0')+'-'+day;
 assert.equal(end-begin,hours*3600000);
 assert.deepEqual(bounds('today',{now:end-1}),[begin,end-1]);
 assert.equal(bounds('24h',{now:end})[0],end-86400000);
 assert.deepEqual(selectRows([{ts:end},{ts:end-1},{ts:begin},{ts:begin-1}],'custom',{now:end+3600000,from:key,to:key}).map(x=>x.ts),[end-1,begin]);
 }`;
 const r=spawnSync(process.execPath,['--input-type=module','-e',js],{env:{...process.env,TZ:'Europe/Prague'}});
 assert.equal(r.status,0,r.stderr.toString());
});
test('future samples are kept for diagnostics but never emitted as selected data',async()=>{
 const [{createMeteoStore,selectRows}]=await modules;
 const now=+new Date(2026,11,17,11,30),store=createMeteoStore(stations,{now:()=>now,fetcher:async()=>new Response(csv)});
 await store.select('0');const s=store.snapshot();assert.equal(s.futureCount,2);
 assert.equal(s.latest,null);
 assert.equal(selectRows(s.rows,'today',{now}).length,1);
});
