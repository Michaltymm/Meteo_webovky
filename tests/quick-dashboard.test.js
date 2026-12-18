const assert=require('node:assert/strict');
const {test}=require('node:test');
const {app}=require('./helpers/app');
test('Meteo web opens the concise overview while explicit original links remain valid',()=>{
 const a=app();
 assert.equal(a.run('appPageFromHash()'),'modern2');
 assert.equal(a.run('location.hash="#prehled";appPageFromHash()'),'main');
 assert.equal(a.run('location.hash="#moderni";appPageFromHash()'),'modern');
 assert.equal(a.run('location.hash="#design-lab";appPageFromHash()'),'lab');
});
test('today and custom ranges use inclusive local calendar bounds; rolling intervals do not',()=>{
 const a=app();
 const d=a.run(`{
 const now=new Date(2026,0,1,16).getTime(), newest=now-3600000;
 const today=quickBounds("today",newest,"","",now), rolling=quickBounds("day",newest,"","",now),
 custom=quickBounds("custom",newest,"2025-12-31","2026-01-01",now);
 JSON.stringify({today:today.from===new Date(2026,0,1).getTime(),todayEnd:today.to===new Date(2026,0,2).getTime()-1,
  rolling:rolling.to===newest&&rolling.to-rolling.from===86400000,
  custom:custom.from===new Date(2025,11,31).getTime()&&custom.to===today.to,
  invalid:quickBounds("custom",newest,"2026-01-02","2026-01-01",now)===null,
  future:quickBounds("day",now+86400000,"","",now).to===now})
 }`);
 assert.deepEqual(JSON.parse(d),{today:true,todayEnd:true,rolling:true,custom:true,invalid:true,future:true});
});
test('summary uses all values, preserves zero and distinct equal times, and breaks drawn gaps',()=>{
 const a=app();
 const data=JSON.parse(a.run(`{
 const start=new Date(2026,11,10,12).getTime();
 const rows=[[700,12],[25,4],[25,-3],[20,null],[10,0],[5,20],[0,2]]
   .map(([m,temp])=>({ts:new Date(start+m*60000),temp}));
 const one=quickSeries(rows,"temp",{from:start,to:start+700*60000},1);
 const many=quickSeries(rows,"temp",{from:start,to:start+700*60000},180);
 const skipDay=quickMissingCalendarDay(new Date(2026,11,10,23,55).getTime(),new Date(2026,11,12,0,5).getTime());
 JSON.stringify({one:one.points,many:many.points,stats:one.stats,skipDay})
 }`));
 assert.deepEqual(data.stats,{count:6,sum:35,min:-3,max:20});
 assert.ok(data.one.includes(null)&&data.many.includes(null));
 assert.ok(data.many.some(p=>p?.value===0));
 assert.ok(data.skipDay);
 assert.ok(data.many.some(p=>p?.value===12));
});
test('gaps survive min/max presentation at high occupancy without changing the source',()=>{
 const a=app();
 const data=JSON.parse(a.run(`{
 const t=new Date(2026,11,10,12).getTime();
 const rows=Array.from({length:20000},(_,i)=>({ts:new Date(t-i*1000),temp:i===10000?null:i%9}));
 const out=quickSeries(rows,"temp",{from:t-20000000,to:t});
 JSON.stringify({count:out.stats.count,size:out.points.length,gap:out.points.includes(null),rows:rows.length})
 }`));
 assert.equal(data.count,19999);
 assert.ok(data.size<=1080&&data.gap);
 assert.equal(data.rows,20000);
});
test('a future timestamp cannot move rolling history away from the latest eligible record',()=>{
 const a=app();
 const values=JSON.parse(a.run(`{
 const now=new Date(2026,11,17,12).getTime(), hour=3600000;
 Date.now=()=>now;
 store.rows=[[now+360*hour,99],[now-48*hour,8],[now-49*hour,0],[now-73*hour,13]]
   .map(([ts,temp])=>({ts:new Date(ts),temp}));
 currentPage="modern2";
 store.fullLoaded=true;
 renderSimpleOverview();
 JSON.stringify({range:quickState.series.range,count:quickState.series.stats.count,
   min:quickState.series.stats.min,warning:el("quickCoverage").textContent,original:store.rows[0].temp,
   card:el("simpleTemp").textContent,
   expectedEnd:now-48*hour})
 }`));
 assert.equal(values.range.to,values.expectedEnd);
 assert.equal(values.range.to-values.range.from,86400000);
 assert.equal(values.count,2);
 assert.equal(values.min,0);
 assert.equal(values.original,99);
 assert.equal(values.card,'8.0');
 assert.match(values.warning,/budoucnosti/);
});
test('calendar chart, summary and table exclude future rows without shortening the selected day',()=>{
 const a=app();
 const values=JSON.parse(a.run(`{
 let now=new Date(2026,11,17,12).getTime(); const hour=3600000;
 Date.now=()=>now;
 store.rows=[[now+hour,99],[now,0],[now-hour,3]].map(([ts,temp])=>({ts:new Date(ts),temp}));
 currentPage="modern2";
 store.fullLoaded=true;
 quickState.period="today"; renderSimpleOverview();
 const capture=()=>({count:quickState.series.stats.count,max:quickState.series.stats.max,
   rows:el("quickRows").innerHTML,range:quickState.series.range,warning:el("quickCoverage").textContent});
 const today=capture(), endOfDay=localDayBounds(localDateKey(new Date(now))).to;
 quickState.period="custom";quickState.from=quickState.to=localDateKey(new Date(now));renderSimpleOverview();
 const custom=capture();
 // The clock can cross a previously future timestamp without a CSV refresh or mutation.
 now+=hour;renderDataStatus(now);const after=capture();
 JSON.stringify({today,custom,after,endOfDay,originalsRetained:store.rows.length===3})
 }`));
 for(const state of [values.today,values.custom]){
   assert.equal(state.count,2);
   assert.equal(state.max,3);
   assert.doesNotMatch(state.rows,/99[,.]0/);
   assert.equal(state.range.to,values.endOfDay);
   assert.match(state.warning,/budoucnosti/);
 }
 assert.equal(values.after.count,3);
 assert.equal(values.after.max,99);
 assert.match(values.after.rows,/99[,.]0/);
 assert.equal(values.after.range.to,values.endOfDay);
 assert.doesNotMatch(values.after.warning,/budoucnosti/);
 assert.ok(values.originalsRetained);
 assert.equal(a.requests.length,0);
});
test('an all-future Sheets snapshot stays visible as a source issue, not chart data',()=>{
 const a=app();
 const values=JSON.parse(a.run(`{
 const now=new Date(2026,11,17,12).getTime();
 Date.now=()=>now;
 store.rows=[{ts:new Date(now+3600000),temp:18}];
 currentPage="modern2";
 quickState.period="today"; renderDataStatus(now);
 JSON.stringify({count:quickState.series.stats.count,chartHidden:el("quickChartWrap").hidden,
   status:el("simpleStatus").textContent,coverage:el("quickCoverage").textContent,data:store.rows[0].temp,
   time:el("simpleTime").textContent,card:el("simpleTemp").textContent})
 }`));
 assert.equal(values.count,0);
 assert.equal(values.chartHidden,true);
 assert.match(values.status,/budoucnosti/);
 assert.match(values.coverage,/budoucnosti/);
 assert.equal(values.data,18);
 assert.equal(values.time,'Zatím bez dat');
 assert.equal(values.card,'–');
});
