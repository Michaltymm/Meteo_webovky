const assert = require('node:assert/strict');
const { test } = require('node:test');

const DAY = 86400000;
const now = Date.UTC(2026,10,29,12);
const fields = [
  { key:'temp',read:row=>row.temp },
  { key:'voltage',read:row=>row.voltage },
];
const row = (offset,temp,voltage) => ({ts:new Date(now-offset),temp,voltage});

async function model(rows, days = 1, sorted = true) {
  const { measureConcepts } = await import('../lab-concepts.js');
  const work = measureConcepts(rows,fields,days,sorted);
  let step;
  do { step = work.next(); } while (!step.done);
  return step.value;
}

test('the current and preceding windows share a boundary without counting a record twice', async () => {
  const rows = [row(0,8,0),row(1000,null,null),row(DAY,2,3),row(DAY+1,5,4),
    row(DAY*2,-1,5),row(DAY*2+1,60,6)];
  const snapshot = await model(rows);
  assert.equal(snapshot.recordCount,3);
  assert.equal(snapshot.previousCount,2);
  const temperature = snapshot.measured.temp;
  assert.equal(temperature.active.count,2);
  assert.equal(temperature.active.sum,10);
  assert.equal(temperature.active.first.row,rows[2]);
  assert.equal(temperature.active.last.row,rows[0]);
  assert.equal(temperature.previous.sum,4);
  assert.equal(snapshot.measured.voltage.active.min.value,0);
  assert.ok(temperature.points.some(p=>p.value===null));
  assert.equal(snapshot.recent[0],rows[0]);
});

test('250k original rows feed full statistics while plots remain bounded and keep extrema', async () => {
  const rows = Array.from({length:250000},(_,i)=>row(i*200,i===1 ? 22 : i===17 ? -7 : 4,i%11 ? 4.2 : null));
  const snapshot = await model(rows);
  const series = snapshot.measured.temp;
  assert.equal(snapshot.recordCount,250000);
  assert.equal(series.active.count,250000);
  assert.equal(series.active.sum,rows.reduce((sum,sample)=>sum+sample.temp,0));
  assert.equal(series.active.min.row,rows[17]);
  assert.equal(series.active.max.row,rows[1]);
  assert.ok(series.points.length <= 72*5);
  assert.ok(series.points.some(p=>p.row===rows[17]));
  assert.ok(series.points.some(p=>p.row===rows[1]));
  assert.equal(snapshot.recent.length,16);
});

test('mixed transport continues past out-of-order rows and empty sensors stay empty', async () => {
  const rows = [row(0,0),row(3*DAY,33),row(DAY/2,2),row(1000,1)];
  const snapshot = await model(rows,1,false);
  assert.equal(snapshot.recordCount,3);
  assert.equal(snapshot.measured.temp.active.first.value,2);
  assert.equal(snapshot.measured.temp.active.last.value,0);
  assert.equal(snapshot.measured.voltage.active.count,0);
  assert.deepEqual((await model([])).recent,[]);
});

test('atlas groups original samples by local day/hour, excludes prior window and preserves zero and missing sensors', async () => {
  const {measureConcepts} = await import('../lab-concepts.js');
  const metrics = ['temp','voltage','rainInc'].map(key=>({key,read:r=>r[key]}));
  const rows = [[0,10,0,0],[60000,0,4,0.3],[120000,-5,null,null],[DAY,30,4.1,1],[DAY+1,0,3,5]]
    .map(([offset,temp,voltage,rainInc])=>({...row(offset,temp,voltage),rainInc}));
  const work=measureConcepts(rows,metrics,1,true,true);
  let step;
  do { step=work.next(); } while (!step.done);
  const {atlas}=step.value;
  assert.deepEqual(atlas.bands.temp,[0,1,1,1,0,1]);
  assert.equal(atlas.pairCount,3);
  assert.equal(atlas.pairs.filter(Boolean).length,2);
  assert.equal(atlas.pairs.at(-1).y,0);
  assert.equal(Array.from(atlas.days.values()).reduce((n,d)=>n+d.wet,0),2);
  assert.equal(atlas.slots.reduce((n,s)=>n+(s.valid.voltage||0),0),3);
  const atHour=atlas.hours[rows[0].ts.getHours()].temp;
  const originals=rows.slice(0,4).filter(r=>r.ts.getHours()===rows[0].ts.getHours());
  assert.equal(atHour.sum,originals.reduce((n,r)=>n+r.temp,0));
  assert.equal(atHour.count,originals.length);
  assert.equal(atlas.slots[0].rows,1);
});

test('the measuring loupe takes the most recent originals from a mixed source', async () => {
  const rows=Array.from({length:25},(_,i)=>row(i*1000,i,4));
  const snapshot=await model([rows[0],...rows.slice(1).reverse()],1,false);
  assert.deepEqual(snapshot.recent,rows.slice(0,16));
});
