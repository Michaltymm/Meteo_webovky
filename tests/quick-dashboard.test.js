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
