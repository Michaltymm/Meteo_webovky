const test=require('node:test');
const assert=require('node:assert/strict');
const valid={stationIdx:0,name:'Saved',source:'sheets',sheetId:'cached0',sheetName:'Tab',interval:300};
test('failed config file uses a valid saved station, not an empty default',async()=>{
 const {loadStations,createMeteoStore}=await import('../meteo-next-data/index.mjs');
 const stations=await loadStations({fetcher:async()=>new Response('',{status:503}),overrides:i=>i===0?valid:null});
 assert.equal(stations[0].configError,true);assert.equal(stations[0].cachedConfig,true);
 assert.equal(stations[0].sheetId,'cached0');assert.equal(stations[0].sheetName,'Tab');
 assert.equal(stations[1].cachedConfig,undefined);assert.equal(stations[1].sheetId,undefined);
 const store=createMeteoStore(stations,{now:()=>+new Date(2026,11,30,12),fetcher:async url=>{
  assert.match(url,/\/cached0\//);return new Response('30.12.2026,11:59,0,1000,,0,1,,4');
 }});
 await store.select('0');assert.equal(store.snapshot().latest.temp,0);
});
test('failed configuration rejects wrong-station and incomplete or invalid saved sources',async()=>{
 const {loadStations}=await import('../meteo-next-data/index.mjs');
 for(const saved of [{...valid,stationIdx:1},{...valid,sheetId:'../wrong'},{...valid,sheetId:12345},{...valid,stationIdx:null},{...valid,sheetName:''},
   {...valid,source:'both',mqttHost:''},{...valid,source:'mqtt',mqttHost:'https://bad'},{...valid,source:'mqtt',mqttHost:'fixture',mqttPort:99999},{...valid,source:'other'}]){
  const stations=await loadStations({fetcher:async()=>new Response('',{status:503}),overrides:()=>saved});
  assert.equal(stations[0].cachedConfig,undefined);assert.equal(stations[0].sheetId,undefined);
 }
});
test('valid remote config remains authoritative over saved config even if the override reader throws',async()=>{
 const {loadStations}=await import('../meteo-next-data/index.mjs');
 const fetcher=async()=>Response.json({name:'Remote',source:'sheets',sheetId:'remote',sheetName:'Tab',interval:540});
 for(const overrides of [()=>valid,()=>{throw Error('storage blocked')}]) {
  const stations=await loadStations({fetcher,overrides});
  assert.equal(stations[0].configError,undefined);assert.equal(stations[0].sheetId,'remote');
  assert.equal(stations[0].name,'Remote');assert.equal(stations[0].interval,540);
 }
});

test('valid saved MQTT-only source remains MQTT-only without Sheets requests',async()=>{
 const {loadStations,createMeteoStore}=await import('../meteo-next-data/index.mjs');
 const stations=await loadStations({fetcher:async()=>new Response('',{status:503}),overrides:i=>i===0?
  {stationIdx:0,source:'mqtt',mqttHost:'fixture.invalid',mqttPort:8884,mqttJson:'test'}:null});
 assert.equal(stations[0].cachedConfig,true);assert.equal(stations[0].source,'mqtt');
 const store=createMeteoStore(stations,{fetcher:()=>assert.fail('Sheets not expected')});
 await store.select('0');assert.equal(store.ingest('0',{temp:0}),true);
 assert.equal(store.snapshot().latest.temp,0);
});
