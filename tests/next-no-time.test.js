const test=require('node:test');
const assert=require('node:assert/strict');
const parsers=import('../meteo-next-data/csv.mjs');
const input=[
 'Datum,Čas,T,P,H,I,R,N,V',
 '18.12.2026,,99,1000,50,0,1,,4',
 '18.12.2026,"   ",98,1000,50,0,1,,4',
 '18.12.2026,00:00:00,0,1000,,0,1,,4',
 '17.12.2026,23:55,2,1000,42,0,1,,4',
].join('\n');
for(const [kind,name] of [['sync','parseHistoryCSV'],['cooperative','parseHistoryCSVCooperative']]){
 test(`new dashboard ${kind}: missing time is invalid but real midnight survives`,async()=>{
   const m=await parsers,v=m.newCSVValidation();
   const rows=await m[name](input,v);
   assert.equal(v.reasons.DATETIME_INVALID,2);
   assert.equal(v.accepted,2);
   assert.deepEqual(rows.map(r=>[r.time,r.temp,r.hum]),[['00:00:00',0,null],['23:55',2,42]]);
   assert.equal(rows[0].ts.getHours(),0);
 });
}
test('new dashboard store: absence of timestamp cannot invent current measurement',async()=>{
 const {createMeteoStore}=await import('../meteo-next-data/index.mjs');
 const station={id:'a',source:'sheets',sheetId:'only-fixture',sheetName:'Tab',interval:300};
 const now=+new Date(2026,11,18,0,12);
 const store=createMeteoStore([station],{now:()=>now,fetcher:async()=>new Response(input)});
 await store.select('a');
 assert.equal(store.snapshot().latest.temp,0);
 assert.equal(store.snapshot().validation.rejected,2);
 const noMidnight=input.replace(/^18.12.2026,00:00:00.*\n/m,'');
 const older=createMeteoStore([station],{now:()=>now,fetcher:async()=>new Response(noMidnight)});
 await older.select('a');
 assert.equal(older.snapshot().latest.temp,2);
 assert.equal(older.snapshot().latest.ts,+new Date(2026,11,17,23,55));
});
