// Run with Node 24, Playwright and Chromium: node scripts/check-next-station-delay.cjs
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { readFile } = require('node:fs/promises');
const { chromium } = require('playwright');
const { createServer } = require('../server.js');

const configs = ['config_praha_baterie.json', 'config_praha_okno.json', 'config_stanice3.json'];
const sheets = 'https://docs.google.com/spreadsheets/d/fixture';
const oldStation = sheets + '0/';
const csv = id => [
  'Datum,Čas,T,P,H,I,R,N,V',
  '30.12.2026,11:59:41,' + (id === 0 ? 97 : 0) + ',1001,,0,0,,4',
  '26.12.2026,08:00:00,' + (id === 0 ? 87 : 7) + ',1001,,2,7,,4',
  '20.12.2026,09:00:01,-2,1003,,0,3,,4'
].join('\n');

async function check(browser, base, width) {
  const ctx = await browser.newContext({ viewport: { width, height: 844 }, hasTouch: width < 768,
    timezoneId: 'Europe/Prague', locale: 'cs-CZ', serviceWorkers: 'block' });
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  const release = Promise.withResolvers(), errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.clock.setFixedTime(new Date('2026-12-30T12:00:00+01:00'));

  // Model a transport that finishes despite cancellation. Await the actual
  // body before handing it to the app, so an aborted request cannot pass.
  await page.addInitScript(prefix => {
    const fetch = window.fetch.bind(window);
    window.fetch = async (url, options) => {
      if (!String(url).startsWith(prefix)) return fetch(url, options);
      const response = await fetch(url, { ...options, signal: undefined });
      const body = await response.text();
      window.lateCSVReceived = body.includes(',97,');
      return new Response(body, { status: response.status });
    };
  }, oldStation);
  await ctx.route('**/*', async route => {
    const request = route.request(), url = new URL(request.url());
    if (request.method() !== 'GET') return route.abort();
    if (url.origin === base) {
      const i = configs.indexOf(url.pathname.slice(1));
      if (i < 0) return route.continue();
      return route.fulfill({ json: { stationIdx: i, name: 'Stanice ' + i, source: 'sheets',
        sheetId: 'fixture' + i, sheetName: 'Tab', interval: 300 } });
    }
    if (url.href.startsWith(oldStation)) await release.promise;
    else if (!url.href.startsWith(sheets + '1/')) return route.abort();
    return route.fulfill({ contentType: 'text/csv', body: csv(url.href.startsWith(oldStation) ? 0 : 1),
      headers: { 'Access-Control-Allow-Origin': '*' } });
  });

  const selection = () => page.evaluate(() => ({
    station: document.querySelector('#station-name').textContent,
    selected: document.querySelector('#stations [aria-pressed=true]').dataset.station,
    value: document.querySelector('#primary').textContent,
    period: document.querySelector('#periods [aria-pressed=true]').dataset.period,
    values: [...document.querySelectorAll('#rows td:last-child')].map(cell => cell.textContent)
  }));
  try {
    const pending = page.waitForRequest(req => req.url().startsWith(oldStation));
    await page.goto(base + '/', { waitUntil: 'domcontentloaded' });
    await pending;
    await page.locator('[data-period="7d"]').click();
    await page.locator('[data-station="1"]').click();
    await page.waitForFunction(() => document.querySelector('#primary').textContent === '0 °C');
    const before = await selection();
    assert.deepEqual(before, { station: 'Stanice 1', selected: '1', value: '0 °C',
      period: '7d', values: ['0 °C', '7 °C'] });

    release.resolve();
    await page.waitForFunction(() => window.lateCSVReceived === true);
    await page.waitForLoadState('networkidle');
    assert.deepEqual(await selection(), before);

    const pendingDownload = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Stáhnout CSV', exact: true }).click();
    const download = await pendingDownload;
    assert.equal(download.suggestedFilename(), 'meteo-1-7d.csv');
    const file = await readFile(await download.path(), 'utf8');
    // The synthetic station names and values contain no quoted delimiters.
    const [header, ...rows] = file.trimEnd().split(/\r?\n/).map(line => line.split(','));
    const columns = ['station_id', 'station', 'date', 'time', 'temp [°C]'].map(key => header.indexOf(key));
    assert.deepEqual(rows.map(row => columns.map(i => row[i])), [
      ['1', 'Stanice 1', '30.12.2026', '11:59:41', '0'],
      ['1', 'Stanice 1', '26.12.2026', '08:00:00', '7']
    ]);
    assert.deepEqual(errors, []);
    console.log('PASS', width, 'px: late 97 °C received, Stanice 1, 7d, table and CSV 0/7 °C');
  } finally {
    release.resolve();
    await ctx.close();
  }
}

(async () => {
  const server = createServer(process.argv[2]).listen(0, '127.0.0.1');
  await once(server, 'listening');
  let browser;
  try {
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' });
    for (const width of [390, 1366]) await check(browser, 'http://127.0.0.1:' + server.address().port, width);
  } finally {
    await browser?.close();
    server.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
