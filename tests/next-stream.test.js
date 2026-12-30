const test=require('node:test');
const assert=require('node:assert/strict');
const csv=import('../meteo-next-data/csv.mjs');
const limitError=/CSV.*limit/;

test('Sheets stops at the first excess byte even if Content-Length is missing or too small',async()=>{
 const {readCSVResponse}=await csv;
 for(const headers of [{},{'Content-Length':'2'}]){
  let reads=0,cancelled=false;
  const response=new Response(new ReadableStream({
   pull(c){
    if(++reads>2)return c.close();
    c.enqueue(new Uint8Array(4));
   },
   cancel(){cancelled=true;}
  },{highWaterMark:0}),{headers});
  await assert.rejects(readCSVResponse(response,7),limitError);
  assert.equal(reads,2);
  assert.equal(cancelled,true);
  assert.equal(response.body.locked,false);
 }
});

test('Sheets preserves split UTF-8 characters and accepts the exact byte limit',async()=>{
 const {readCSVResponse}=await csv;
 const bytes=new TextEncoder().encode('\uFEFFČas,°C\n12:00,0');
 const response=new Response(new ReadableStream({
  start(c){for(const b of bytes)c.enqueue(Uint8Array.of(b));c.close();}
 }));
 assert.equal(await readCSVResponse(response,bytes.length),'Čas,°C\n12:00,0');
 assert.equal(response.body.locked,false);
});

test('Sheets fallback without a stream checks bytes, not just UTF-16 length',async()=>{
 const {readCSVResponse}=await csv;
 const response={text:async()=>'ěšč'};
 await assert.rejects(readCSVResponse(response,5),limitError);
 assert.equal(await readCSVResponse(response,6),'ěšč');
});

test('Sheets cancels a late response from a station that is no longer selected',async()=>{
 const {createMeteoStore}=await import('../meteo-next-data/index.mjs');
 const stations=['0','1'].map(id=>({id,sheetId:id,sheetName:'Tab',source:'sheets',interval:300}));
 let resolveFirst,cancelled=false;
 const first=new Promise(resolve=>{resolveFirst=resolve;});
 const store=createMeteoStore(stations,{fetcher:url=>url.includes('/0/')?first:new Response('17.12.2026,12:00,0,1000,,0,1,,4')});
 const pending=store.select('0');
 await Promise.resolve();
 await store.select('1');
 resolveFirst(new Response(new ReadableStream({cancel(){cancelled=true;}})));
 await pending;
 assert.equal(cancelled,true);
 assert.equal(store.snapshot().station.id,'1');
 assert.equal(store.snapshot().error,null);
});

test('Sheets cancels rejected responses and keeps the previous snapshot on a failed transfer',async()=>{
 const {createMeteoStore}=await import('../meteo-next-data/index.mjs');
 const station={id:'0',sheetId:'sheet',sheetName:'Tab',source:'sheets',interval:300};
 let response=new Response('17.12.2026,12:00,0,1000,,0,1,,4');
 const store=createMeteoStore([station],{fetcher:async()=>response,now:()=>+new Date(2026,11,17,13)});
 await store.select('0');
 const initial=store.snapshot();
 assert.equal(initial.latest.temp,0);
 for(const [options,error] of [[{headers:{'Content-Length':String(64*1024*1024+1)}},limitError],[{status:503},/HTTP 503/]]){
  let cancelled=false;
  response=new Response(new ReadableStream({cancel(){cancelled=true;}}),options);
  await store.loadFull();
  assert.match(store.snapshot().error,error);
  assert.equal(cancelled,true);
  assert.equal(store.snapshot().rows,initial.rows);
 }
 response=new Response(new ReadableStream({
  start(c){c.enqueue(new TextEncoder().encode('17.12.2026,12:05,20,1000,,0,1,,4'));},
  pull(c){c.error(new Error('interrupted'));},
 }));
 await store.loadFull();
 const snapshot=store.snapshot();
 assert.match(snapshot.error,/interrupted/);
 assert.equal(response.body.locked,false);
 assert.equal(snapshot.rows,initial.rows);
 assert.equal(snapshot.validation,initial.validation);
 assert.equal(snapshot.full,false);
 assert.equal(snapshot.loading,false);
});
