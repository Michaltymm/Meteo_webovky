const { test } = require('node:test');
const assert = require('node:assert/strict');

class Element {
  dataset = {};
  listeners = {};
  querySelector() { return null; }
  querySelectorAll() { return []; }
  contains() { return false; }
  append() {}
  replaceChildren() {}
  addEventListener(name, callback) { this.listeners[name] = callback; }
  change(value) { this.value = value; this.listeners.change(); }
}
global.document = { createElement: () => new Element() };
global.Option = class {};
global.ResizeObserver = class { disconnect() {} };
global.cancelAnimationFrame = () => {};
Object.defineProperty(global, 'performance', {value:{now:() => 0}, configurable:true});

const DAY = 86400000;
const fields = ['temp','hum','pressure','dew','voltage','rainInc','rain','tank'].map(
  key => ({key, name:key, unit:'', read:row => row[key]})
);
const rows = (count, interval = 300000) => Array.from({length:count}, (_, index) =>
  ({ts:new Date(Date.UTC(2026, 5, 28, 12, 45) - index*interval), temp:20})
);
async function setup(fetchHistory) {
  const elements = new Map();
  const root = { querySelector(selector) {
    if (!elements.has(selector)) elements.set(selector, new Element());
    return elements.get(selector);
  } };
  let state = { active:0, rows:[], sorted:true, full:false, canLoad:true,
    name:'Stanice', stations:[], sourceLabel:'Google Sheets', status:'' };
  const requests = [];
  const {createConceptWorkspace} = await import('../lab-concepts.js');
  const lab = createConceptWorkspace({root, fields, snapshot:() => state, switchStation() {},
    fetchHistory:async () => { requests.push(state.active); await fetchHistory?.(state.active); }});
  lab.show();
  return { requests, update(values) { state = {...state, ...values}; lab.update(); },
    period(days) { root.querySelector('#cxPeriod').change(String(days)); },
    concept(id) { root.querySelector('#cxLayout').change(id); },
    status() { return root.querySelector('[data-cx-status]').textContent; } };
}

test('7 days request full history once for the newly selected station after quick rows arrive', async () => {
  let finish;
  const rig = await setup(() => new Promise(resolve => { finish = resolve; }));
  rig.update({rows:rows(400, DAY / 30)});
  rig.period(7);
  assert.deepEqual(rig.requests, []);
  rig.update({active:1, rows:[]});
  assert.deepEqual(rig.requests, []);
  rig.update({rows:rows(400)});
  assert.deepEqual(rig.requests, [1]);
  assert.match(rig.status(), /400 záznamů.*Dostupná část historie/);
  rig.update({status:'Načítání'});
  rig.concept('workbench');
  assert.deepEqual(rig.requests, [1]);
  rig.update({rows:rows(2010), full:true});
  finish();
  assert.match(rig.status(), /2[\s\u00a0]010 záznamů.*Celý dostupný export/);
  assert.deepEqual(rig.requests, [1]);
});

test('24 hours and concept changes do not request full history', async () => {
  const rig = await setup();
  rig.update({rows:rows(400)});
  rig.concept('workbench');
  rig.concept('mosaic');
  rig.update({active:1, rows:rows(100)});
  assert.deepEqual(rig.requests, []);
});

test('period selected before quick rows load rechecks coverage when they arrive', async () => {
  const rig = await setup();
  rig.period(7);
  assert.deepEqual(rig.requests, []);
  rig.update({rows:rows(400)});
  assert.deepEqual(rig.requests, [0]);
});

test('partial result does not cause a retry loop after an automatic request', async () => {
  let finish;
  const rig = await setup(() => new Promise(resolve => { finish = resolve; }));
  rig.update({rows:rows(400)});
  rig.period(7);
  finish();
  await new Promise(resolve => setImmediate(resolve));
  rig.update({rows:rows(400), status:'Chyba obnovy'});
  rig.concept('workbench');
  assert.deepEqual(rig.requests, [0]);
});

test('stale measurements show the calendar bounds of the selected period across concepts', async () => {
  const rig = await setup();
  assert.doesNotMatch(rig.status(), /Období do posledního měření/);
  const history = rows(400);
  const end = history[0].ts.getTime();
  const format = new Intl.DateTimeFormat('cs-CZ', { dateStyle:'short', timeStyle:'short' });
  rig.update({rows:history,full:true});
  rig.period(7);
  const expected = 'Období do posledního měření: ' + format.format(end - 7*DAY) + ' – ' + format.format(end);
  assert.ok(rig.status().includes(expected), rig.status());
  rig.concept('mosaic');
  assert.ok(rig.status().includes(expected), rig.status());
  assert.deepEqual(rig.requests, []);
});
