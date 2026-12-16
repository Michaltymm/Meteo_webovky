// Design Lab concepts share the existing station store. The render samples never
// feed the statistics or the source record table.
import { atlasLayouts, atlasRow, atlasValue, atlasView, makeAtlas } from './lab-atlas.js';

const DAY = 86400000;
const BUCKETS = 72;
const layouts = [
  ['sky', 'Nebeský přehled'],
  ['health', 'Karty kondice'],
  ['workbench', 'Analytická plocha'],
  ['mosaic', 'Meteo mozaika'],
  ['protocol', 'Vědecký protokol'],
  ['folio', 'Klidný přehled'],
  ['timeline', 'Časová stopa'],
  ['dispatch', 'Dispečink stanic'],
  ['signal', 'Významné změny'],
  ['hybrid', 'Srovnání období'],
];
const defaultKeys = ['temp', 'hum', 'pressure', 'dew', 'voltage', 'rainInc'];
const precisionDate = new Intl.DateTimeFormat('cs-CZ', { dateStyle:'short', timeStyle:'short' });
const weekdayDate = new Intl.DateTimeFormat('cs-CZ', { weekday:'long', day:'numeric', month:'long' });
const axisDate = new Intl.DateTimeFormat('cs-CZ', { day:'numeric', month:'numeric' });
const axisTime = new Intl.DateTimeFormat('cs-CZ', { hour:'2-digit', minute:'2-digit' });
const numberFormats = [0, 1, 2, 3].map(digits => new Intl.NumberFormat('cs-CZ', {
  minimumFractionDigits:digits, maximumFractionDigits:digits,
}));
const number = (value, digits = 1) => Number.isFinite(value) ? numberFormats[digits].format(value) : '–';
const dateText = time => Number.isFinite(time) ? precisionDate.format(time) : '–';
const escapeText = value => String(value ?? '').replace(/[&<>"']/g, char =>
  ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[char]);
const readTime = row => row?.ts?.getTime?.();
const timeTag = time => Number.isFinite(time)
  ? `<time datetime="${new Date(time).toISOString()}">${dateText(time)}</time>` : '–';
const signed = (n, digits) => (n > 0 ? '+' : '') + number(n, digits);

function emptyStats() {
  return { count:0, sum:0, min:null, max:null, first:null, last:null };
}

function setPoint(target, key, value, time, row) {
  const point = target[key] ||= {};
  point.value = value;
  point.time = time;
  point.row = row;
}

function addValue(stats, value, time, row) {
  stats.count++;
  stats.sum += value;
  if (!stats.min || value < stats.min.value) setPoint(stats,'min',value,time,row);
  if (!stats.max || value > stats.max.value) setPoint(stats,'max',value,time,row);
  if (!stats.first || time < stats.first.time) setPoint(stats,'first',value,time,row);
  if (!stats.last || time > stats.last.time) setPoint(stats,'last',value,time,row);
}

function pushBucket(buckets, slot, value, time, row) {
  const bucket = buckets[slot] ||= {};
  if (!Number.isFinite(value)) {
    bucket.gap ||= { value:null,time,row };
    return;
  }
  if (!bucket.first || time < bucket.first.time) setPoint(bucket,'first',value,time,row);
  if (!bucket.last || time > bucket.last.time) setPoint(bucket,'last',value,time,row);
  if (!bucket.low || value < bucket.low.value) setPoint(bucket,'low',value,time,row);
  if (!bucket.high || value > bucket.high.value) setPoint(bucket,'high',value,time,row);
}

export function* measureConcepts(rows, fields, days, sorted, withAtlas = false) {
  const endTime = readTime(rows[0]);
  const span = DAY * days;
  const startTime = endTime - span;
  const previousStart = startTime - span;
  const measured = Object.fromEntries(fields.map(({key}) => [key, {
    active:emptyStats(), previous:emptyStats(), buckets:new Array(BUCKETS), points:[],
  }]));
  const model = { startTime, endTime, previousStart, measured, recent:[], recordCount:0, previousCount:0 };
  if (withAtlas) model.atlas = makeAtlas(fields);
  if (!Number.isFinite(endTime)) return model;

  for (let index = 0; index < rows.length; index++) {
    if (index % 768 === 767) yield;
    const row = rows[index], time = readTime(row);
    if (sorted && time < previousStart) break;
    if (!Number.isFinite(time) || time < previousStart || time > endTime) continue;
    const current = time >= startTime;
    if (current) {
      model.recordCount++;
      if (sorted) {
        if (model.recent.length < 16) model.recent.push(row);
      } else if (model.recent.length < 16 || time > readTime(model.recent.at(-1))) {
        const next = model.recent.findIndex(other=>readTime(other)<time);
        model.recent.splice(next<0 ? model.recent.length : next,0,row);
        if (model.recent.length>16) model.recent.pop();
      }
    } else model.previousCount++;
    const slot = Math.min(BUCKETS - 1, Math.floor((time - startTime) / span * BUCKETS));
    const group = withAtlas && current ? atlasRow(model.atlas,row,time,slot) : null;
    for (const field of fields) {
      const value = field.read(row), series = measured[field.key];
      if (Number.isFinite(value)) {
        addValue(current ? series.active : series.previous, value, time, row);
        if (group) atlasValue(group,field.key,value);
      }
      if (current) pushBucket(series.buckets, slot, value, time, row);
    }
  }
  for (const series of Object.values(measured)) {
    let lastSlot = null;
    for (let slot = 0; slot < BUCKETS; slot++) {
      if (!series.buckets[slot]) continue;
      // Do not connect the line across empty intervals wider than one bucket.
      if (lastSlot !== null && slot - lastSlot > 2) {
        series.points.push({ value:null,time:startTime + ((lastSlot + 1) / BUCKETS) * span });
      }
      const points = new Map();
      for (const point of Object.values(series.buckets[slot])) {
        points.set(`${point.time}/${point.value}`, point);
      }
      series.points.push(...[...points.values()].sort((a,b)=>a.time-b.time));
      lastSlot = slot;
    }
    delete series.buckets;
  }
  return model;
}

function metricValue(field, value) {
  return Number.isFinite(value) ? `${number(value,field.precision)} <span class="cx-unit">${field.unit}</span>` : '–';
}
function metricText(field, value) {
  return Number.isFinite(value) ? number(value,field.precision) + ' ' + field.unit : '–';
}
const average = stats => stats.count ? stats.sum / stats.count : null;
const delta = stats => stats.first && stats.last && stats.first.time !== stats.last.time
  ? stats.last.value - stats.first.value : null;

function paintChart(canvas, series, model, selected, mini) {
  const bounds = canvas.getBoundingClientRect();
  if (bounds.width < 2 || bounds.height < 2 || !series.active.count) return null;
  const scale = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(bounds.width * scale);
  canvas.height = Math.round(bounds.height * scale);
  const { width,height } = bounds, ctx = canvas.getContext('2d');
  ctx.scale(scale,scale);
  const palette = getComputedStyle(canvas);
  const color = palette.getPropertyValue('--cx-line').trim();
  const grid = palette.getPropertyValue('--cx-border').trim();
  const text = palette.getPropertyValue('--cx-muted').trim();
  const { min,max } = series.active;
  const low = min.value, high = max.value;
  const pad = high === low ? Math.max(Math.abs(high) * .015, .5) : (high-low)*.12;
  const x0 = mini ? 3 : 53, x1 = width - (mini ? 3 : 15);
  const y0 = mini ? 4 : 13, y1 = height - (mini ? 4 : 28);
  const x = time => x0+(time-model.startTime)/(model.endTime-model.startTime)*(x1-x0);
  const y = value => y1-(value-low+pad)/(high-low+2*pad)*(y1-y0);
  if (!mini) {
    ctx.font = '11px system-ui';
    ctx.strokeStyle = grid;
    ctx.fillStyle = text;
    for (let i=0;i<=3;i++) {
      const t = i/3, yr = y0+(y1-y0)*t;
      ctx.beginPath(); ctx.moveTo(x0,yr); ctx.lineTo(x1,yr); ctx.stroke();
      ctx.textAlign = 'right';
      ctx.fillText(number(high+pad-(high-low+2*pad)*t,1),x0-7,yr+3);
    }
    const format = model.endTime-model.startTime === DAY ? axisTime : axisDate;
    for (let i=0;i<=2;i++) {
      ctx.textAlign = ['left','center','right'][i];
      ctx.fillText(format.format(model.startTime+(model.endTime-model.startTime)*i/2),x0+(x1-x0)*i/2,height-7);
    }
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = mini ? 1.65 : 2.1;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  let drawing = false;
  for (const point of series.points) {
    if (point.value === null) { drawing = false; continue; }
    if (drawing) ctx.lineTo(x(point.time),y(point.value));
    else ctx.moveTo(x(point.time),y(point.value));
    drawing = true;
  }
  ctx.stroke();
  const marker = selected || (series.active.count === 1 ? series.active.last : null);
  if (marker) {
    ctx.fillStyle = color;
    const mx = x(marker.time), my = y(marker.value);
    if (!mini) {
      ctx.strokeStyle = color; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(mx,y0); ctx.lineTo(mx,y1); ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(mx,my,mini?2.5:4,0,Math.PI*2);ctx.fill();
  }
  return x;
}

export function createConceptWorkspace({ root, fields, snapshot, switchStation, fetchHistory }) {
  const byKey = new Map(fields.map(field => [field.key, field]));
  const scene = root.querySelector('[data-cx-scene]');
  const status = root.querySelector('[data-cx-status]');
  const picks = root.querySelector('#cxLayout');
  const metrics = root.querySelector('#cxMetric');
  const period = root.querySelector('#cxPeriod');
  const plots = new Map();
  const atlasIds = new Set(atlasLayouts.map(([id])=>id));
  let layout = atlasLayouts[0][0], key = 'temp', days = 1, selection = '';
  let model = null, pending = null, active = false, source = null, current = null;
  let snapshotKey = '', sourceLength = -1, firstRow = null, frame = 0, loading = false;
  let generation = 0, attemptedHistory = '';

  const group = (title,choices) => {
    const element = document.createElement('optgroup');
    element.label = title;
    element.append(...choices.map(([id,label]) => new Option(label,id)));
    return element;
  };
  picks.replaceChildren(group('Nové · Atlas měření',atlasLayouts),group('První kolekce',layouts));
  metrics.replaceChildren(...fields.map(field => new Option(field.name + (field.compute ? ' · výpočet' : ''),field.key)));

  const getField = target => byKey.get(target);
  const latest = field => current.rows[0] ? field.read(current.rows[0]) : null;
  const stats = target => model.measured[target].active;
  const title = text => `<h3>${text}</h3>`;
  const axes = `<span class="cx-measure-note">Časy v místním pásmu prohlížeče</span>`;
  const box = (body, extra = '') => `<article class="cx-box ${extra}">${body}</article>`;
  const blockValue = (field, value) => `<strong class="cx-value">${metricValue(field,value)}</strong>`;
  const latestTile = field => `<div><dt>${field.name}</dt><dd>${metricValue(field,latest(field))}</dd></div>`;
  const latestGrid = keys => `<dl class="cx-readings">${keys.map(target=>latestTile(getField(target))).join('')}</dl>`;
  const listDetails = () => `<details class="cx-details"><summary>Všechny veličiny posledního záznamu</summary>${latestGrid(fields.map(f=>f.key))}</details>`;
  const timeRange = value => value.count ? `${timeTag(value.first.time)} – ${timeTag(value.last.time)}` : 'Bez platných hodnot';
  function statsStrip(field, v = stats(field.key)) {
    return `<dl class="cx-stats">
      <div><dt>Minimum</dt><dd>${metricValue(field,v.min?.value)}</dd><small>${timeTag(v.min?.time)}</small></div>
      <div><dt>Průměr</dt><dd>${metricValue(field,average(v))}</dd><small>${number(v.count,0)} hodnot</small></div>
      <div><dt>Maximum</dt><dd>${metricValue(field,v.max?.value)}</dd><small>${timeTag(v.max?.time)}</small></div>
    </dl>`;
  }

  function plot(field, mini = false) {
    const series = model.measured[field.key];
    if (!series.active.count) return '<p class="cx-muted cx-empty">V období nejsou platné hodnoty.</p>';
    if (mini) return `<canvas class="cx-spark" data-cx-plot="${field.key}" aria-hidden="true"></canvas>`;
    return `<div class="cx-chart">
      <canvas data-cx-plot="${field.key}" role="img" aria-label="${field.name} v čase"></canvas>
      <div class="cx-chart-pick" data-cx-inspect>
        <label>Odečet bodu <input type="range" min="0" max="0" value="0" aria-label="Odečet bodu pro ${field.name}"></label>
        <output></output>
      </div>
    </div>`;
  }

  function overviewTable(keys) {
    return `<div class="cx-scroll" tabindex="0" role="region" aria-label="Statistiky veličin"><table class="cx-table">
      <thead><tr><th scope="col">Veličina</th><th scope="col">Poslední</th><th scope="col">Minimum</th><th scope="col">Průměr</th><th scope="col">Maximum</th><th scope="col">Počet</th></tr></thead>
      <tbody>${keys.map(target => {
        const f = getField(target), value = stats(target);
        return `<tr><th scope="row"><button type="button" data-cx-metric="${f.key}">${f.name}</button></th>
          <td>${metricValue(f,latest(f))}</td><td>${metricValue(f,value.min?.value)}</td>
          <td>${metricValue(f,average(value))}</td><td>${metricValue(f,value.max?.value)}</td><td>${number(value.count,0)}</td></tr>`;
      }).join('')}</tbody></table></div>`;
  }

  function originalTable() {
    const columns = ['temp','hum','pressure','rainInc','rain','tank','voltage'].map(getField);
    return `<div class="cx-scroll" tabindex="0" role="region" aria-label="Poslední původní záznamy"><table class="cx-table cx-raw">
      <thead><tr><th scope="col">Čas záznamu</th>${columns.map(field=>`<th scope="col">${field.name} [${field.unit}]</th>`).join('')}</tr></thead>
      <tbody>${model.recent.map(row=>`<tr><th scope="row">${timeTag(readTime(row))}</th>${columns.map(f=>`<td>${number(f.read(row),f.precision)}</td>`).join('')}</tr>`).join('')}</tbody>
    </table>${model.recent.length ? '' : '<p class="cx-muted cx-empty">V období nejsou záznamy.</p>'}</div>`;
  }

  function blockChart(field) {
    return box(title(field.name) + plot(field) + `<p class="cx-muted">${timeRange(stats(field.key))}</p>`, 'cx-plot-box');
  }

  function sky() {
    const field = getField(key);
    const currentStats = stats(key);
    const ts = readTime(current.rows[0]);
    return `<section class="cx-sky-hero">
      <div><p>${escapeText(current.name)} · ${field.name}</p><h3>${Number.isFinite(ts) ? weekdayDate.format(ts) : 'Aktuální měření'}</h3>
        <div class="cx-hero-value">${metricValue(field,latest(field))}</div><p>${timeTag(ts)}</p></div>
      <div class="cx-sky-side">${latestGrid(['hum','pressure','dew'])}</div>
      ${statsStrip(field,currentStats)}
    </section><div class="cx-sky-trend">${blockChart(field)}</div>${listDetails()}`;
  }

  function health() {
    return `<section class="cx-health-grid" aria-label="Karty veličin">${defaultKeys.map(target => {
      const f = getField(target), s = stats(target);
      return box(`<button class="cx-card-title" type="button" data-cx-metric="${target}" aria-pressed="${key===target}">${f.name}</button>
        ${blockValue(f,latest(f))}${plot(f,true)}<p class="cx-muted">Průměr ${metricText(f,average(s))} · ${number(s.count,0)} hodnot</p>`,
        'cx-health-card');
    }).join('')}</section>${box(title('Detail veličiny') + statsStrip(getField(key)) + plot(getField(key)), 'cx-health-detail')}${listDetails()}`;
  }

  function workbench() {
    const f = getField(key), s = stats(key);
    return `<div class="cx-workbench">
      ${box(title(f.name)+plot(f), 'cx-work-plot')}
      ${box(title('Souhrn výřezu') + statsStrip(f) + `<p>${timeRange(s)}</p>` + axes, 'cx-work-summary')}
      <div class="cx-work-table">${box(title('Statistiky veličin') + overviewTable(fields.map(i=>i.key)))}</div>
    </div>`;
  }

  function mosaic() {
    const f = getField(key);
    const module = target => {
      const field = getField(target);
      return box(`<button class="cx-card-title" type="button" data-cx-metric="${target}" aria-pressed="${key===target}">${field.name}</button>
        ${blockValue(field,latest(field))}${plot(field,true)}`, `cx-mosaic-${target}`);
    };
    return `<section class="cx-mosaic-grid" aria-label="Moduly počasí">
      ${module('temp')}${module('hum')}${box(title(f.name)+plot(f), 'cx-mosaic-plot')}
      ${module('voltage')}${module('rainInc')}
      ${box(title('Záznamy v období')+`<strong class="cx-value">${number(model.recordCount,0)}</strong><p class="cx-muted">${timeTag(readTime(current.rows[0]))}</p>`, 'cx-mosaic-data')}
    </section>${listDetails()}`;
  }

  function protocol() {
    return `<div class="cx-protocol-head">${box(title('Původní záznamy')+`<p>${number(model.recordCount,0)} v intervalu · ${escapeText(current.sourceLabel)}</p>${axes}`)}</div>
      <div class="cx-protocol-traces">${[...new Set(['temp',key,'pressure'])].map(target=>{
        const f=getField(target);
        return box(title(f.name)+plot(f), 'cx-trace');
      }).join('')}</div>
      ${box(title('Posledních až 16 původních vzorků')+originalTable())}${listDetails()}`;
  }

  function folio() {
    const f = getField(key), s = stats(key);
    return `<section class="cx-folio-grid">
      <div class="cx-folio-reading"><p>${escapeText(current.name)}</p><h3>${f.name}</h3>
        <div class="cx-hero-value">${metricValue(f,latest(f))}</div><p>${timeTag(readTime(current.rows[0]))}</p></div>
      <div class="cx-folio-index">${latestGrid(['temp','hum','pressure','voltage','dew'])}</div>
      <div class="cx-folio-trend">${title('Průběh v období')}${plot(f)}<p>${timeRange(s)}</p></div>
    </section>${listDetails()}`;
  }

  function timeline() {
    const f = getField(key), s = stats(key);
    const events = [
      ['První platný záznam',s.first],['Minimum',s.min],['Maximum',s.max],['Poslední platný záznam',s.last],
    ].filter(([,point])=>point).sort((a,b)=>a[1].time-b[1].time);
    return `<div class="cx-timeline-grid"><div class="cx-timeline-plot">${blockChart(f)}</div>
      <section class="cx-timeline-events" aria-label="Významné záznamy">${events.length ? events.map(([label,p])=>
        `<details><summary><span>${timeTag(p.time)}</span><strong>${label} · ${metricText(f,p.value)}</strong></summary>
        <p>Teplota ${metricText(getField('temp'),p.row.temp)} · vlhkost ${metricText(getField('hum'),p.row.hum)} · tlak ${metricText(getField('pressure'),p.row.pressure)}</p></details>`
      ).join('') : '<p>V období nejsou platné hodnoty.</p>'}</section></div>${listDetails()}`;
  }

  function dispatch() {
    const fields = ['temp','hum','pressure','voltage'].map(getField);
    return `<section class="cx-dispatch-grid" aria-label="Stanice">${current.stations.map((station,index) =>
      box(`<button class="cx-card-title" type="button" data-cx-station="${index}" aria-pressed="${index===current.active}">${escapeText(station.name)}</button>
        ${blockValue(fields[0],station.row?.temp)}<p class="cx-muted">${station.row ? timeTag(readTime(station.row)) : 'Bez záznamu'}</p>
        <dl class="cx-readings">${fields.slice(1).map(f=>`<div><dt>${f.name}</dt><dd>${metricValue(f,station.row?.[f.key])}</dd></div>`).join('')}</dl>`, 'cx-station')
    ).join('')}</section><div class="cx-dispatch-bottom">
      ${box(title('Přenos a stáří dat')+`<p>${escapeText(current.status)}</p><p class="cx-muted">${escapeText(current.sourceLabel)}</p>`)}
      ${blockChart(getField(key))}
    </div>${listDetails()}`;
  }

  function signal() {
    const f = getField(key), s = stats(key), change = delta(s);
    return `<div class="cx-signal-hero">${box(title('Změna mezi krajními záznamy')+
      `<strong class="cx-value">${change === null ? '–' : signed(change,f.precision)+' '+f.unit}</strong>
      <p>${f.name} · ${timeRange(s)}</p>`, 'cx-signal-lead')}
      ${box(title('Rozpětí v období')+blockValue(f,s.count ? s.max.value-s.min.value : null)+`<p>${number(s.count,0)} platných hodnot</p>`)}
    </div><div class="cx-signal-list">${defaultKeys.map(target=>{
      const field=getField(target), value=stats(target), shift=delta(value);
      return `<button class="cx-signal-row" type="button" data-cx-metric="${target}" aria-pressed="${key===target}">
        <span>${field.name}<small>${number(value.count,0)} platných hodnot</small></span>
        <strong>${shift===null?'–':signed(shift,field.precision)+' '+field.unit}</strong></button>`;
    }).join('')}</div>${blockChart(f)}${listDetails()}`;
  }

  function hybrid() {
    const f = getField(key), { active:now, previous } = model.measured[key];
    const comparison = (caption, summary) => `<section><h4>${caption}</h4>
      ${blockValue(f,average(summary))}
      <p>${timeRange(summary)}</p><p class="cx-muted">${number(summary.count,0)} platných hodnot</p>
      ${statsStrip(f,summary)}</section>`;
    return `<div class="cx-hybrid"><div class="cx-hybrid-plot">${blockChart(f)}</div>
      ${box(title('Průměr ve dvou obdobích') + comparison('Vybrané období',now) +
        comparison('Předchozí stejně dlouhé období',previous) +
        (current.canLoad ? `<button type="button" data-cx-full>${current.full ? 'Obnovit plný export' : 'Načíst historii pro srovnání'}</button>` : ''), 'cx-hybrid-compare')}
      <div class="cx-hybrid-values">${box(title('Poslední měření')+latestGrid(defaultKeys))}</div>
    </div>${listDetails()}`;
  }

  const renderers = { sky,health,workbench,mosaic,protocol,folio,timeline,dispatch,signal,hybrid };

  function layoutCharts() {
    for (const canvas of scene.querySelectorAll('[data-cx-plot]')) {
      const field = getField(canvas.dataset.cxPlot);
      const series = model.measured[field.key], mini = canvas.classList.contains('cx-spark');
      const inspect = mini ? null : canvas.nextElementSibling;
      const input = inspect?.querySelector('input'), output = inspect?.querySelector('output');
      const points = series.points.filter(p=>Number.isFinite(p.value));
      let index = points.length-1, marker = mini ? null : points.at(-1);
      const redraw = () => {
        draw.x = paintChart(canvas,series,model,marker,mini);
        if (output && points[index]) {
          const p = points[index];
          output.textContent = dateText(p.time)+' · '+metricText(field,p.value);
        }
      };
      const draw = { redraw, x:null };
      plots.set(canvas,draw);
      if (input) {
        input.max = points.length-1;
        input.value = index;
        input.disabled = points.length < 2;
        if (marker) input.setAttribute('aria-valuetext',dateText(marker.time)+' · '+metricText(field,marker.value));
        const inspectPoint = i => {
          index = i;
          marker = points[index];
          input.value = index;
          input.setAttribute('aria-valuetext',dateText(marker.time)+' · '+metricText(field,marker.value));
          redraw();
        };
        input.addEventListener('input',()=>inspectPoint(Number(input.value)));
        canvas.addEventListener('pointerup',ev=>{
          if (!draw.x || !points.length) return;
          const click = ev.clientX-canvas.getBoundingClientRect().left;
          const closest = points.reduce((best,p,i)=>Math.abs(draw.x(p.time)-click)<Math.abs(draw.x(points[best].time)-click)?i:best,0);
          inspectPoint(closest);
        });
      }
      redraw();
      observer.observe(canvas);
    }
  }

  const observer = new ResizeObserver(entries => {
    for (const entry of entries) plots.get(entry.target)?.redraw();
  });
  function clearPlots() {
    observer.disconnect();
    plots.clear();
  }
  function renderScene() {
    if (!active || !model) return;
    const previousFocus = scene.contains(document.activeElement) ? document.activeElement.dataset : null;
    clearPlots();
    scene.dataset.layout = layout;
    root.querySelector('#cxMetricLabel').textContent = ['pairs','rainlog','condensation'].includes(layout) ? 'Veličina v historii' : 'Veličina';
    const openDetails = Array.from(scene.querySelectorAll(':scope > details'),d=>d.open);
    const isAtlas = atlasIds.has(layout);
    scene.innerHTML = isAtlas ? atlasView(layout,{ model,current,fields,field:getField(key),getField,latest,stats,
      metricText,metricValue,number,timeTag,dateText,escapeText,plot,statsStrip,listDetails,selection }) : renderers[layout]();
    if (isAtlas) scene.querySelectorAll(':scope > details').forEach((d,i)=>{ d.open = !!openDetails[i]; });
    layoutCharts();
    if (previousFocus?.cxStation) scene.querySelector(`[data-cx-station="${previousFocus.cxStation}"]`)?.focus({preventScroll:true});
    if (previousFocus?.cxMetric && byKey.has(previousFocus.cxMetric)) {
      scene.querySelector(`[data-cx-metric="${previousFocus.cxMetric}"]`)?.focus({preventScroll:true});
    }
    if (previousFocus && 'atSelect' in previousFocus) scene.querySelector('[data-at-select]')?.focus({preventScroll:true});
    if (previousFocus?.atChoice) scene.querySelector(`[data-at-choice="${previousFocus.atChoice}"]`)?.focus({preventScroll:true});
    const scope = current.full ? 'Celý dostupný export' : current.canLoad ? 'Dostupná část historie' : 'Záznamy této relace';
    const rainNote = key === 'rain' || key === 'rainInc' ? ' · Úhrn vyžaduje ověření srážkoměru' : '';
    const stamp = Number.isFinite(model.endTime)
      ? ' · Období do posledního měření: '+dateText(model.startTime)+' – '+dateText(model.endTime) : '';
    status.textContent = `${number(model.recordCount,0)} záznamů ve výřezu · ${scope}${stamp}${rainNote}`;
    const button = scene.querySelector('[data-cx-full]');
    if (button) button.disabled = loading || !current.canLoad;
  }

  function pump() {
    frame = 0;
    if (!active || !pending) return;
    const start = performance.now();
    let step;
    do { step = pending.next(); } while (!step.done && performance.now()-start < 6);
    if (step.done) {
      pending = null;
      model = step.value;
      renderScene();
    } else frame = requestAnimationFrame(pump);
  }

  function update() {
    if (!active) return;
    const fresh = snapshot();
    const previousFull = current?.full;
    if (current && current.active !== fresh.active) { generation++; loading = false; }
    const signature = JSON.stringify([fresh.active,fresh.full,fresh.status,fresh.sourceLabel,
      fresh.stations.map(s=>[s.name,readTime(s.row),s.row?.temp,s.row?.hum,s.row?.pressure,s.row?.voltage])]);
    const sameSource = source === fresh.rows && sourceLength === fresh.rows.length && firstRow === fresh.rows[0];
    current = fresh;
    if (sameSource && model) {
      if (signature !== snapshotKey && (layout === 'dispatch' || layout === 'transect' || fresh.full !== previousFull)) renderScene();
    } else if (!sameSource || !pending) {
      if (frame) cancelAnimationFrame(frame);
      source = fresh.rows;
      sourceLength = fresh.rows.length;
      firstRow = fresh.rows[0];
      model = null;
      clearPlots();
      scene.textContent = '';
      status.textContent = 'Připravuji měření…';
      pending = measureConcepts(source,fields,days,fresh.sorted,atlasIds.has(layout));
      pump();
    }
    snapshotKey = signature;

    // Recheck after a station's quick rows arrive, not just on a period change.
    if (days > 1 && !fresh.full && fresh.canLoad && !loading && attemptedHistory !== `${fresh.active}:${days}`) {
      const newest = readTime(fresh.rows[0]), oldest = readTime(fresh.rows.at(-1));
      if (Number.isFinite(newest) && (!Number.isFinite(oldest) || newest-oldest < days*DAY)) requestHistory();
    }
  }

  async function requestHistory() {
    if (!active || loading || !current?.canLoad) return;
    loading = true;
    attemptedHistory = `${current.active}:${days}`;
    const id = generation, selected = current.active;
    const button = scene.querySelector('[data-cx-full]');
    if (button) button.disabled = true;
    try { await fetchHistory(); }
    finally {
      if (generation === id) {
        loading = false;
        if (active && current.active === selected) {
          update();
          const nextButton = scene.querySelector('[data-cx-full]');
          if (nextButton) nextButton.disabled = !current.canLoad;
        }
      }
    }
  }

  picks.addEventListener('change',()=>{
    if (!atlasIds.has(picks.value) && !Object.hasOwn(renderers,picks.value)) return;
    layout = picks.value;
    selection = '';
    if (atlasIds.has(layout) && !model?.atlas) { source = null; update(); }
    else renderScene();
  });
  metrics.addEventListener('change',()=>{
    if (!byKey.has(metrics.value)) return;
    key = metrics.value;
    renderScene();
  });
  period.addEventListener('change',()=>{
    const next = Number(period.value);
    if (![1,7,30].includes(next)) return;
    if (days !== next) attemptedHistory = '';
    days = next;
    source = null;
    update();
  });
  scene.addEventListener('change',event=>{
    if (!event.target.matches('[data-at-select]')) return;
    selection = event.target.value;
    renderScene();
  });
  scene.addEventListener('click',event=>{
    const dial = event.target.closest('[data-at-clock]');
    const scatter = event.target.closest('[data-at-scatter]');
    if (dial || scatter) {
      const rect = (dial || scatter).getBoundingClientRect();
      const x = event.clientX-rect.left, y = event.clientY-rect.top;
      if (dial) {
        const angle = Math.atan2(x-rect.width/2,rect.height/2-y);
        selection = String(Math.floor((angle+2*Math.PI)%(2*Math.PI)*24/(2*Math.PI)));
      } else {
        const points = Array.from(scatter.children);
        const distance = node=>Math.hypot(x-parseFloat(node.style.left)*rect.width/100,
          y-(100-parseFloat(node.style.bottom))*rect.height/100);
        const closest = points.reduce((a,b)=>distance(a)<=distance(b)?a:b);
        selection = String(points.indexOf(closest));
      }
      renderScene();
      return;
    }
    const control = event.target.closest('button');
    if (!control) return;
    if (control.hasAttribute('data-at-choice')) {
      selection = control.dataset.atChoice;
      renderScene();
      return;
    }
    const next = control.dataset.cxMetric;
    if (byKey.has(next)) {
      key = next;
      metrics.value = next;
      renderScene();
    }
    if (control.hasAttribute('data-cx-station')) {
      const station = Number(control.dataset.cxStation);
      if (station !== current.active && current.stations[station]) {
        switchStation(station);
      }
    }
    if (control.hasAttribute('data-cx-full')) requestHistory();
  });

  return {
    show() { active = true; update(); },
    update,
    repaint() { for (const { redraw } of plots.values()) redraw(); },
    hide() {
      active = false;
      generation++;
      loading = false;
      if (frame) cancelAnimationFrame(frame);
      pending = null; frame = 0; model = null; source = null; current = null; firstRow = null;
      clearPlots();
      scene.replaceChildren();
    },
  };
}
