const assert = require('node:assert/strict');
const { test } = require('node:test');
const { app } = require('./helpers/app');
const settle = () => new Promise(setImmediate);

async function commit(a, rows) {
  const operation = a.run('parseAndStore(' + JSON.stringify(rows.join('\n')) + ',stationContext(),"full")');
  a.tick(); return operation;
}

test('only complete CSV matches are flagged as ambiguous; equal times, seconds, notes and extra IDs remain distinct', async () => {
  const a = app();
  const first = '31.12.2025,23:59:01,10,1010,0,,,,4,"note,\na",id-a';
  const second = first.replace(',10,', ',20,');
  assert.equal(await commit(a, [
    first, '1.1.2026,0:00,0', second, first, first.replace('id-a', 'id-b'),
    first.replace('note', 'next'), '31.12.2025,23:59:02,30', second
  ]), true);
  assert.equal(a.run('store.rows.map(r => r.temp).join()'), '0,30,10,20,10,10,10,20');
  assert.equal(a.run('dataAggregates().temperature.count'), 8);
  assert.equal(a.run('numericSummary(store.rows,r => r.temp).avg'), 110 / 8);
  assert.equal(a.run('dataStatus.sheets.validation.duplicates'), 2);
  assert.equal(a.run('dataStatus.sheets.validation.accepted'), 8);
  a.run('renderCSVValidation()');
  assert.match(a.nodes.get('dataValidationPanel').innerHTML, /Shodné řádky navíc: 2/);
  assert.doesNotMatch(a.nodes.get('dataValidationPanel').innerHTML, /id-a|id-b/);
});

test('bad numeric suffixes, misplaced voltage units and truncated rows never fabricate values', async () => {
  const a = app();
  assert.equal(await commit(a, [
    '1.1.2026,12:04', '1.1.2026,12:03,33error,1000.2.3,1e2x,99mmx,1 2,12V,4V0',
    '1.1.2026,12:02,,,,,,,', '1.1.2026,12:01,"-2,0 °C","1\u00a0014,0 hPa",0 %,0 mm,0,0,"4,43 V"',
    '1.1.2026,12:00,-1.23e+1,1015.0,60,0,0,,0'
  ]), true);
  assert.equal(a.run('store.rows.length'), 4);
  assert.equal(a.run('store.rows.slice(0,2).every(r=>CSV_SENSOR_FIELDS.every(k=>r[k]===null))'), true);
  assert.equal(a.run('JSON.stringify(CSV_SENSOR_FIELDS.map(k=>store.rows[2][k]))'), '[-2,1014,0,0,0,0,4.43]');
  assert.equal(a.run('store.rows[3].temp'), -12.3);
  assert.equal(a.run('dataStatus.sheets.validation.sensors.every(s=>s.invalid===1)'), true);
  assert.equal(a.run('dataStatus.sheets.validation.reasons.ROW_SHORT'), 1);
});

test('a sensorless response cannot overwrite a valid snapshot or its recovery evidence', async () => {
  const a = app();
  assert.equal(await commit(a, ['1.1.2026,12:00,0']), true);
  a.run('globalThis.previous=store.rows; globalThis.proof=dataStatus.sheets.acceptedValidation');
  assert.equal(await commit(a, ['2.1.2026,12:00,invalid,NaN,,,,,null', '2.1.2026,11:59,,,,,,,']), false);
  assert.equal(a.run('store.rows===previous && dataStatus.sheets.acceptedValidation===proof'), true);
  a.run('renderCSVValidation()');
  assert.match(a.nodes.get('dataValidationPanel').innerHTML, /Export nebyl přijat/);
});

test('overview and active CSV use the same strict numeric rules for bad cells and real zero', async () => {
  const a = app();
  const request = a.run('fetchOvStation(1)');
  a.respond(0, '1.1.2026,12:00,99bad,1000,0,,,,"4,12 V"');
  await request;
  assert.equal(a.run('JSON.stringify([ovStores[1].temp,ovStores[1].hum,ovStores[1].voltage])'), '[null,0,4.12]');
});

test('cooperative parsing reports non-adjacent matches without losing possible independent samples', async () => {
  const a = app();
  a.run(String.raw`const rows=Array.from({length:11000},(_,i)=>'1.1.2026,12:00,'+(i%11)+',1000,55,0,0,0,4,id'+i);
    const text=rows.concat(rows[100], rows[0], rows[10999]).join('\n');`);
  const result = a.run('parseAndStore(text,stationContext(),"full",newSheetsTiming("full"))');
  let done = false;
  result.finally(() => { done = true; });
  a.tick();
  for (let i=0; !done; i++) { assert.ok(i<5000); await settle(); a.tick(0); }
  assert.equal(await result, true);
  assert.equal(a.run('store.rows.length'), 11003);
  assert.equal(a.run('store.rows.slice(0,11000).every((r,i)=>r.note==="id"+i)'), true);
  assert.equal(a.run('dataAggregates().temperature.count'), 11003);
  assert.equal(a.run('dataStatus.sheets.validation.duplicates'), 3);
});
