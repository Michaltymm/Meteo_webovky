const { test } = require('node:test');
const assert = require('node:assert/strict');
const { app } = require('./helpers/app');

function startSeries(source, value, full = false) {
  const ui = app();
  ui.run(`
    CFG.source = ${JSON.stringify(source)};
    store.fullLoaded = ${full};
    store.rows = [{ ts: new Date("2026-11-28T12:00:00+01:00"), temp: ${value} }];
    globalThis.getComputedStyle = () => ({ getPropertyValue: () => "" });
    designLab.chartChoice();
  `);
  return { ...ui, status: () => ui.nodes.get('labSeriesStatus').textContent };
}

test('Design Lab status refreshes from partial to full export with unchanged rows', () => {
  const ui = startSeries('sheets', 20);
  assert.match(ui.status(), /1 platných.*částečná historie/);
  ui.run('store.fullLoaded = true; designLab.chartChoice();');
  assert.match(ui.status(), /1 platných.*celý dostupný export/);
});

test('missing Sheets metric retains the archive scope', () => {
  assert.match(startSeries('sheets', null).status(), /nejsou dostupné hodnoty.*částečná historie/);
  assert.match(startSeries('sheets', null, true).status(), /nejsou dostupné hodnoty.*celý dostupný export/);
});

test('MQTT series labels session data instead of an archive, including a missing metric', () => {
  for (const [value, expected] of [[20, /1 platných.*zprávy této relace/], [null, /nejsou dostupné hodnoty.*zprávy této relace/]]) {
    const ui = startSeries('mqtt', value);
    assert.match(ui.status(), expected);
    assert.equal(ui.requests.length, 0);
  }
});
