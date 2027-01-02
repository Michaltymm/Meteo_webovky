const test=require('node:test');
const assert=require('node:assert/strict');
const data=import('../meteo-next-data/index.mjs');
const station={id:'0',sheetId:'fixture',sheetName:'Tab',source:'sheets',interval:300};
const clock=+new Date(2026,11,18,0,0,30);
const history=[
 'Datum,Čas,T,P,H,I,R,N,V',
 '18.12.2026,00:00:31,99,,80,,,,',
 '18.12.2026,00:00:30,,,,,,,',
 '18.12.2026,00:00:29,,0,,,,,',
 '17.12.2026,00:00:31,0,,,,,,'
].join('\n');

test('only observed sensors through the current second are offered, even across a clock correction',async()=>{
 const {createMeteoStore,selectRows}=await data;
 let now=clock,requests=0;
 const store=createMeteoStore([station],{now:()=>now,fetcher:async()=>{requests++;return new Response(history);}});
 await store.select('0');
 const first=store.snapshot();
 assert.equal(first.latest.ts,clock-1000);
 assert.equal(first.latest.pressure,0);
 assert.equal(first.latest.temp,null);
 assert.deepEqual(first.available,['temp','pressure']);
 assert.equal(first.futureCount,1);
 assert.deepEqual(selectRows(first.rows,'24h',{now}).map(x=>x.temp),[null,null,0]);
 now+=1000;
 const second=store.snapshot();
 assert.equal(second.latest.temp,99);
 assert.equal(second.futureCount,0);
 assert.deepEqual(second.available,['temp','pressure','hum']);
 now+=1000;
 assert.deepEqual(selectRows(second.rows,'24h',{now}).map(x=>x.temp),[99,null,null]);
 now=clock;
 assert.deepEqual(store.snapshot().available,first.available);
 assert.equal(requests,1);
});

test('selection on descending history visits only bounds and matching rows, including ties',async()=>{
 const {selectRows}=await data;
 const items=Array.from({length:60000},(_,i)=>({ts:clock+86400000-Math.floor(i/2)*3600000,index:i}));
 let visits=0;
 const counted=new Proxy(items,{get(t,k){if(/^\d+$/.test(String(k)))visits++;return t[k];}});
 const result=selectRows(counted,'24h',{now:clock});
 assert.deepEqual(result,items.filter(r=>r.ts>=clock-86400000&&r.ts<=clock));
 assert.ok(visits<110,'visits: '+visits);
 assert.deepEqual(selectRows(items,'custom',{now:clock,from:'bad',to:'2026-12-18'}),[]);
 assert.deepEqual(selectRows(items,'custom',{now:clock,from:'2026-12-18',to:'2026-12-17'}),[]);
 assert.deepEqual(selectRows([],'today',{now:clock}),[]);
});

test('MQTT retained receipts are distinct from measurements and never refresh a silent station',async()=>{
 const {createMeteoStore}=await data;
 let now=clock;
 const store=createMeteoStore([{...station,source:'mqtt'}],{now:()=>now,fetcher:()=>assert.fail('Sheets')});
 await store.select('0');
 assert.equal(store.ingest('0',{temp:0},now,{retained:true}),true);
 assert.equal(store.snapshot().latest,null);
 assert.equal(store.snapshot().retained.temp,0);
 assert.equal(store.snapshot().retained.retained,true);
 assert.equal(store.snapshot().retained.hum,null);
 assert.equal(store.snapshot().rows.length,0);
 store.ingest('0',{hum:0});
 assert.equal(store.snapshot().stale,false);
 now+=900001;
 store.ingest('0',{temp:99},now,{retained:true});
 const s=store.snapshot();
 assert.equal(s.stale,true);
 assert.equal(s.latest.ts,clock);
 assert.equal(s.latest.hum,0);
 assert.equal(s.latest.timeKind,'received');
 assert.deepEqual(s.available,['hum']);
 assert.equal(s.rows.length,1);
});

test('retained MQTT cannot displace a valid Sheets value or leak between stations',async()=>{
 const {createMeteoStore}=await data;
 const store=createMeteoStore([{...station,source:'both'},{id:'1',source:'mqtt'}],{now:()=>clock,fetcher:async()=>new Response(history)});
 await store.select('0');
 store.ingest('0',{temp:99},clock,{retained:true});
 await store.loadFull();
 assert.equal(store.snapshot().latest.pressure,0);
 assert.equal(store.snapshot().retained.ts,clock);
 assert.equal(store.snapshot().rows.length,4);
 await store.select('1');
 assert.equal(store.snapshot().retained,null);
 assert.equal(store.ingest('0',{temp:99},clock,{retained:true}),false);
 assert.equal(store.snapshot().latest,null);
});

test('Paho forwards retained metadata only from the active topic and session',async t=>{
 const {mqttSession}=await import('../meteo-next-data/optional.mjs');
 let client;
 const messages=[];
 t.after(()=>{delete globalThis.Paho; delete globalThis.location;});
 globalThis.location={protocol:'https:'};
 globalThis.Paho={Client:class {
  constructor(){client=this;}
  connect(opts){opts.onSuccess();}
  subscribe(topic,options){assert.equal(topic,'test');options.onSuccess();}
  disconnect(){}
 }};
 const stop=mqttSession({...station,source:'mqtt',mqttHost:'fixture',mqttJson:'test'},(...args)=>messages.push(args),()=>{});
 await Promise.resolve();
 const msg={destinationName:'test',payloadString:'{"temp":0}',retained:true};
 client.onMessageArrived({...msg,destinationName:'other'});
 client.onMessageArrived(msg);
 client.onMessageArrived({...msg,retained:false});
 stop();client.onMessageArrived(msg);
 assert.deepEqual(messages.map(([id,v,,meta])=>[id,v.temp,meta?.retained]),[['0',0,true],['0',0,false]]);
});

test('inclusive from also works on raw parser rows with Date timestamps',async()=>{
 const {selectRows}=await data;
 const {parseHistoryCSV}=await import('../meteo-next-data/csv.mjs');
 const rows=parseHistoryCSV(history);
 assert.equal(selectRows(rows,'24h',{now:clock+1000}).length,4);
});

test('newest reading for each metric avoids jumping a partial BME row to the wrong day',async()=>{
 const {createMeteoStore}=await import('../meteo-next-data/index.mjs');
 const clock=+new Date(2027,0,1,12),rows=[
  'Datum,Čas,T,P,H,I,R,N,V',
  '02.01.2027,12:00:00,99,999,99,0,1,,4',
  '01.01.2027,11:55:00,,,,0.5,1.75,,4.12',
  '30.12.2026,09:00:00,0,,,,0,,4.1',
  '29.12.2026,08:00:00,,1000,,,,,4',
  '28.12.2026,10:00:00,,,0,,,,4',
 ].join('\n');
 const station={id:'a',source:'sheets',sheetId:'only-fixture',sheetName:'Tab',interval:300};
 const store=createMeteoStore([station],{now:()=>clock,fetcher:async()=>new Response(rows)});
 await store.select('a');const s=store.snapshot();
 assert.equal(s.latest.temp,null);
 assert.equal(s.latest.rainInc,0.5);
 assert.equal(s.futureCount,1);
 assert.equal(s.latestByMetric.temp.temp,0);
 assert.equal(s.latestByMetric.temp.date,'30.12.2026');
 assert.equal(s.latestByMetric.pressure.date,'29.12.2026');
 assert.equal(s.latestByMetric.hum.hum,0);
 assert.equal(s.latestByMetric.hum.date,'28.12.2026');
 assert.equal(s.latestByMetric.rainInc,s.latest);
 assert.equal(s.latestByMetric.voltage,s.latest);
 assert.equal(s.latestByMetric.tank,undefined);
});

test('MQTT reports pending, rejected and acknowledged subscription separately and ignores obsolete callbacks',async t=>{
 const {mqttSession}=await import('../meteo-next-data/optional.mjs');
 let client;const reports=[];
 t.after(()=>{delete globalThis.Paho;delete globalThis.location;});
 globalThis.location={protocol:'https:'};
 globalThis.Paho={Client:class {
  constructor(){client=this;}
  connect(o){o.onSuccess();}
  subscribe(topic,o){this.options=o;}
  disconnect(){this.disconnected=true;}
 }};
 const start=()=>mqttSession({...station,source:'mqtt',mqttHost:'fixture',mqttJson:'test'},()=>{},s=>reports.push(s));
 let stop=start();await Promise.resolve();
 assert.match(reports.at(-1),/odběr/);
 assert.doesNotMatch(reports.at(-1),/připojeno\./);
 assert.equal(client.options.timeout,10);
 client.options.onFailure();
 assert.match(reports.at(-1),/odběr tématu selhal/);
 const failedCount=reports.length;client.options.onSuccess();assert.equal(reports.length,failedCount);
 assert.equal(client.disconnected,true);
 stop();stop=start();await Promise.resolve();
 client.options.onSuccess();
 assert.match(reports.at(-1),/MQTT připojeno/);
 client.onConnectionLost();assert.match(reports.at(-1),/odpojeno/);
 const lostCount=reports.length;client.options.onSuccess();assert.equal(reports.length,lostCount);
 stop();const count=reports.length;client.options.onFailure();client.options.onSuccess();
 assert.equal(reports.length,count);
});
