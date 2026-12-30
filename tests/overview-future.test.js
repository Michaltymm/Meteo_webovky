const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { app } = require('./helpers/app');

// The shared VM helper stubs the overview bar. Exercise its real renderer
// as well as refreshUI and the six-record preview loader in these tests.
const html = fs.readFileSync(path.join(__dirname, '..', 'legacy-dashboard.html'), 'utf8');
const renderer = html.match(/    function updateOvBar\(.*?\n    }/s)[0];
function dashboard() {
  const a = app({ realRefresh: true });
  a.run(renderer);
  a.run('globalThis.clock=+new Date(2026,11,22,10); Date.now=()=>clock;');
  return a;
}
const label = (a, id) => a.nodes.get(id).textContent;

test('active cards, timestamp and both trends use the last eligible sample, retaining the full history', () => {
  const a = dashboard();
  a.run(`store.rows = parseHistoryCSV([
    "22.12.2026,10:00:01,99,1010,1,1,1,1,1",
    "22.12.2026,10:00:00,,,,,,,",
    "22.12.2026,09:59:55,0,,60,0,,0,0",
    "22.12.2026,09:55:00,10,1010,50,0,0,0,4"
  ].join("\\n"));
  invalidateDerivedData();
  globalThis.original=store.rows;
  refreshUI()`);
  assert.equal(label(a,'curTemp'),'0.0');
  assert.equal(label(a,'curHum'),'60.0');
  assert.equal(label(a,'curPressure'),'–');
  assert.equal(label(a,'curTank'),'0.0');
  assert.equal(label(a,'curVoltage'),'0.00');
  assert.equal(label(a,'tempTrend'),'↓');
  assert.equal(label(a,'humTrend'),'↑');
  assert.match(label(a,'curTime'),/09:59:55/);
  assert.equal(label(a,'ovTemp0'),'0.0 °C');
  assert.equal(a.run('store.rows===original && store.rows.length===4 && dataAggregates().temperature.maxRow===original[0]'),true);
  assert.match(label(a,'dataStatusSummary'),/budoucnosti/);
  a.run('clock+=1000; updateVisibleDataStatus()');
  assert.match(label(a,'curTime'),/10:00:01/);
  assert.equal(label(a,'ovTemp0'),'99.0 °C');
  assert.equal(a.requests.length,0);
});

test('a clock change that puts all rows in the future clears old cards and freshness without losing the data', () => {
  const a = dashboard();
  a.run(`store.rows=[0,1].map(i=>({ts:new Date(clock-i*1000),temp:i,hum:50-i*5}));
    invalidateDerivedData(); refreshUI(); clock-=2000; updateVisibleDataStatus()`);
  for (const id of ['curTemp','curHum','curDew','curAbsHum','curVPD','ovTemp0','ovHum0','ovPres0','ovVolt0'])
    assert.equal(label(a,id),'–',id);
  assert.equal(label(a,'tempTrend'),'');
  assert.equal(label(a,'humTrend'),'');
  assert.match(label(a,'ovLast0'),/budoucnosti/);
  assert.equal(a.nodes.get('ovDot0').className,'ov-dot warn');
  assert.equal(a.run('store.rows.length'),2);
  assert.equal(a.nodes.get('stationData').hidden,false);
  a.run('clock+=1000; updateVisibleDataStatus()');
  assert.equal(label(a,'curTemp'),'1.0');
  assert.equal(label(a,'tempTrend'),'');
  assert.equal(a.requests.length,0);
});

test('a six-record station preview skips future or missing times and retains valid zeroes', async () => {
  const a = dashboard();
  const load = a.run('fetchOvStation(1)');
  a.respond(0, '22.12.2026,10:01,99\n22.12.2026,,95\n22.12.2026,09:40,0,1003,0,,,,0');
  await load;
  assert.equal(label(a,'ovTemp1'),'0.0 °C');
  assert.equal(label(a,'ovHum1'),'0 %');
  assert.equal(label(a,'ovVolt1'),'0.00 V');
  assert.equal(label(a,'ovLast1'),'(20 min)');
  assert.equal(a.requests.length,1);
});

test('a future-only preview cannot turn the station green or cause a full export request', async () => {
  const a = dashboard();
  const load = a.run('fetchOvStation(2)');
  a.respond(0, '22.12.2026,10:00:01,99,1001,25,,,,3');
  await load;
  assert.equal(a.nodes.get('ovDot2').className,'ov-dot warn');
  assert.match(label(a,'ovLast2'),/budoucnosti/);
  for (const id of ['ovTemp2','ovHum2','ovPres2','ovVolt2']) assert.equal(label(a,id),'–');
  assert.equal(a.requests.length,1);
});

test('a historical implicit midnight is retained but only an explicit midnight is eligible for current cards', () => {
  const a = dashboard();
  a.run(`store.rows=parseHistoryCSV("22.12.2026,,95\\n22.12.2026,00:00:00,0");
    invalidateDerivedData(); refreshUI()`);
  assert.equal(a.run("store.rows.length===2 && store.rows[0].time==='' && store.rows[0].temp===95"),true);
  assert.equal(label(a,'curTemp'),'0.0');
  assert.match(label(a,'curTime'),/00:00:00/);
  assert.equal(label(a,'ovTemp0'),'0.0 °C');
  a.run(`store.rows=parseHistoryCSV("22.12.2026,,95");
    invalidateDerivedData(); refreshUI()`);
  assert.equal(label(a,'curTime'),'–');
  assert.equal(label(a,'curTemp'),'–');
  assert.equal(label(a,'ovTemp0'),'–');
  assert.equal(label(a,'ovLast0'),'bez měření');
});

test('a future-only preview does not replace an older usable station reading', async () => {
  const a = dashboard();
  for (const csv of ['22.12.2026,08:00,0','22.12.2026,11:00,99']) {
    const load = a.run('fetchOvStation(1)');
    a.respond(a.requests.length-1,csv);
    await load;
  }
  assert.equal(label(a,'ovTemp1'),'0.0 °C');
  assert.equal(label(a,'ovLast1'),'(2 h)');
  assert.equal(a.nodes.get('ovDot1').className,'ov-dot warn');
  assert.equal(a.requests.length,2);
});
