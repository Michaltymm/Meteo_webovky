const test = require('node:test');
const assert = require('node:assert/strict');
const modules = Promise.all([import('../meteo-next-data/index.mjs'), import('../meteo-next-data/export.mjs')]);
const now = +new Date(2026, 11, 22, 10, 0, 7);

test('CSV uses the selected snapshot and inclusive period, preserving ties, zeros and missing values', async () => {
  const [{createMeteoStore}, {measurementCSV}] = await modules;
  const stations = ['A', 'B'].map(id => ({id, name:'Stanice ' + id, source:'sheets', sheetId:'fixture' + id, sheetName:'Tab'}));
  const csv = [
    'Datum,Čas,T,P,H,I,R,N,V',
    '22.12.2026,10:00:08,99,,,,,,',
    '22.12.2026,10:00:07,-2,1001,51,0,,0,4',
    '22.12.2026,10:00:07,0,1001,51,,0,0,4',
    '22.12.2026,10:00,3,1001,51,1,2,0,4',
    '21.12.2026,23:59:59,88,,,,,,'
  ].join('\n');
  let calls = 0;
  const store = createMeteoStore(stations, {now:()=>now, fetcher:async url => {
    calls++;
    assert.match(url, /\/fixtureB\//);
    return new Response(csv);
  }});
  await store.select('B');
  const snapshot = store.snapshot();
  const range = {from:'2026-12-22', to:'2026-12-22'};
  const [header, ...lines] = [...measurementCSV(snapshot, 'custom', range)].join('').split('\r\n');
  assert.match(header, /temp \[°C\].*rainInc \[mm\],rain \[mm\]/);
  const prefix = 'B,Stanice B,sheets,partial,measured,22.12.2026,';
  const stamp = new Date(now).toISOString();
  assert.deepEqual(lines, [
    prefix + '10:00:07,' + stamp + ',-2,1001,51,0,,0,4,rain,',
    prefix + '10:00:07,' + stamp + ',0,1001,51,,0,0,4,rainInc,',
    prefix + '10:00,' + new Date(now - 7000).toISOString() + ',3,1001,51,1,2,0,4,,',
    ''
  ]);
  assert.equal(calls, 1);
  assert.equal(snapshot.rows.length, 5);
});

test('CSV preserves rain, battery and time when BME columns C–E are empty', async () => {
  const [{createMeteoStore}, {measurementCSV}] = await modules;
  const station = {id:'A', name:'Stanice A', source:'sheets', sheetId:'fixtureA', sheetName:'Tab'};
  const csv = 'Datum,Čas,T,P,H,I,R,N,V\n22.12.2026,10:00:07,,,,"0,50","1,75",,"4,12"';
  const store = createMeteoStore([station], {now:()=>now, fetcher:async () => new Response(csv)});
  await store.select('A');
  const snapshot = store.snapshot();
  const row = snapshot.latest;
  assert.deepEqual([row.temp, row.pressure, row.hum], [null, null, null]);
  assert.deepEqual([row.rainInc, row.rain, row.voltage], [0.5, 1.75, 4.12]);
  assert.deepEqual([row.date, row.time, row.ts], ['22.12.2026', '10:00:07', now]);

  const [, ...lines] = [...measurementCSV(snapshot, '24h')].join('').split('\r\n');
  assert.deepEqual(lines, [
    'A,Stanice A,sheets,partial,measured,22.12.2026,10:00:07,' + new Date(now).toISOString() +
      ',,,,0.5,1.75,,4.12,temp|pressure|hum|tank,',
    ''
  ]);
});

test('CSV escapes text, distinguishes MQTT receipt time and omits station configuration', async () => {
  const [{createMeteoStore}, {measurementCSV}] = await modules;
  const station = {id:'0', name:'\t=SUM(1,2)', source:'mqtt', mqttHost:'private.invalid'};
  const store = createMeteoStore([station], {now:()=>now, fetcher:()=>assert.fail('unexpected request')});
  await store.select('0');
  store.ingest('0', {temp:-3}, now);
  const snapshot = store.snapshot();
  const [, data] = [...measurementCSV(snapshot, '24h')];
  assert.ok(data.startsWith('0,"\'\t=SUM(1,2)",mqtt,session,received,,,' + new Date(now).toISOString() + ',-3,'));
  assert.ok(!data.includes('private.invalid'));
  const empty = measurementCSV(snapshot, 'custom', {from:'2026-12-01', to:'2026-12-02'});
  assert.equal([...empty].length, 1);
});

test('CSV quotes multiline notes and protects formula-like text without changing negative numbers', async () => {
  const [, {measurementCSV}] = await modules;
  const rows = ['A, "B"\r\nC', '  +1', '-1', '@SUM(A1)'].map(note => ({ts:now, source:'sheets', temp:-1, note}));
  const [, data] = [...measurementCSV({station:{id:'1', name:'Test'}, rows, asOf:now, full:true}, 'today')];
  assert.ok(data.includes(',"A, ""B""\r\nC"\r\n'));
  for (const note of ['  +1', '-1', '@SUM(A1)']) assert.ok(data.includes(",'" + note + '\r\n'));
  assert.equal(data.match(/,-1,/g).length, 4);
});
