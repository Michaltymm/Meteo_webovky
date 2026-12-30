// Node 24, Playwright and Chromium: node scripts/check-next-delays.cjs [site-root]
// Set CHROMIUM to override the system or Playwright browser.
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { existsSync } = require('node:fs');
const { chromium } = require('playwright');
const { createServer } = require('../server.js');

const configs = ['config_praha_baterie.json', 'config_praha_okno.json', 'config_stanice3.json'];
const sheet = 'https://docs.google.com/spreadsheets/d/fixture0/gviz/tq';
const quick = [
  'Datum,Čas,T,P,H,I,R,N,V',
  '30.12.2026,12:05:00,99,,,4,9,,',
  '30.12.2026,11:59:41,3,1001,,0,0,,4',
  '30.12.2026,11:55:12,6,1002,,,,,4',
  '29.12.2026,08:00:00,7,1001,,2,7,,4'
].join('\n');
const full = quick + '\n24.12.2026,09:00:01,-2,1003,,0,3,,4';
// A valid prefix with a changed reading must not leak into the previous snapshot.
const truncated = full.replace('11:59:41,3,1001,,0', '11:59:41,42,1001,,8') + '\n"unfinished';

async function check(browser, base, width) {
  const ctx = await browser.newContext({ viewport: { width, height: 844 }, hasTouch: width < 768,
    timezoneId: 'Europe/Prague', locale: 'cs-CZ', serviceWorkers: 'block' });
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  const release = Promise.withResolvers(), errors = [], traffic = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.clock.setFixedTime(new Date('2026-12-30T12:00:00+01:00'));
  const headers = { 'Access-Control-Allow-Origin': '*' };
  const isFull = request => request.url().startsWith(sheet + '?') && !new URL(request.url()).searchParams.has('tq');
  let mode = 'delay';
  await ctx.route('**/*', async route => {
    const request = route.request(), url = new URL(request.url());
    if (request.method() !== 'GET') return route.abort();
    if (url.origin === base) {
      const i = configs.indexOf(url.pathname.slice(1));
      if (i < 0) return route.continue();
      return route.fulfill({ json: { stationIdx: i, name: 'Stanice ' + i, source: 'sheets',
        sheetId: 'fixture' + i, sheetName: 'Tab', interval: 300 } });
    }
    if (url.origin === 'https://api.open-meteo.com') {
      return route.fulfill({ headers, json: { hourly: { time: [], uv_index: [] } } });
    }
    if (!url.href.startsWith(sheet + '?')) return route.abort();
    const history = isFull(request);
    traffic.push(history ? 'full' : 'quick');
    if (mode === 'offline') return route.fulfill({ status: 503, body: '', headers });
    let body = history ? full : quick;
    if (mode === 'delay' && history) {
      await release.promise;
      body = truncated;
    }
    return route.fulfill({ body, contentType: 'text/csv; charset=utf-8', headers });
  });

  const click = selector => page.locator(selector).click();
  const text = selector => page.locator(selector).textContent();
  const cells = () => page.locator('#rows td:last-child').allTextContents();
  const expectPrevious = async () => {
    await page.waitForFunction(() => document.querySelector('#status').textContent.includes('Zdroj neodpovídá'));
    assert.equal(await text('#primary'), '3 °C');
    assert.match(await text('#status'), /11:59:41/);
    assert.match(await text('#plot-range'), /nepotvrzena/);
    assert.deepEqual(await cells(), ['0 mm', '–', '2 mm']);
  };
  try {
    await page.goto(base + '/');
    await page.waitForFunction(() => document.querySelector('#primary').textContent === '3 °C');
    assert.match(await text('#diagnostics'), /Budoucí značky mimo přehled: 1/);
    await click('[data-metric="rainInc"]');
    assert.deepEqual(await cells(), ['0 mm', '–']);
    await click('.diagnostics summary');

    // Hold the actual export until all three subsequent actions have run.
    await Promise.all([page.waitForRequest(isFull), click('[data-period="7d"]')]);
    await click('[data-period="30d"]');
    await click('[data-period="7d"]');
    await click('#full');
    assert.match(await text('#status'), /Obnovuji/);
    assert.deepEqual(await cells(), ['0 mm', '–', '2 mm']);
    const delayed = page.waitForResponse(response => isFull(response.request()));
    release.resolve();
    const response = await delayed;
    assert.equal(response.status(), 200);
    assert.equal(await response.text(), truncated);
    await expectPrevious();
    assert.deepEqual(traffic, ['quick', 'full']);

    mode = 'offline';
    await Promise.all([
      page.waitForResponse(response => isFull(response.request()) && response.status() === 503),
      click('#refresh')
    ]);
    await expectPrevious();
    assert.deepEqual(traffic, ['quick', 'full', 'quick', 'full']);

    mode = 'recovered';
    await click('#full');
    await page.locator('#full').waitFor({ state: 'hidden' });
    assert.deepEqual(traffic, ['quick', 'full', 'quick', 'full', 'full']);
    assert.doesNotMatch(await text('#status'), /Zdroj neodpovídá|Obnovuji/);
    assert.equal(await page.locator('[data-period="7d"]').getAttribute('aria-pressed'), 'true');
    assert.deepEqual(await cells(), ['0 mm', '–', '2 mm', '0 mm']);
    assert.match(await text('#stats'), /3 hodnot/);
    await click('[data-metric="rain"]');
    assert.deepEqual(await cells(), ['0 mm', '–', '7 mm', '3 mm']);
    await click('[data-metric="temp"]');
    assert.match(await text('#stats'), /Min -2 °C/);
    assert.deepEqual(errors, []);
    console.log('PASS', width, 'px: shared export, truncated CSV, 503, explicit full recovery', traffic);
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
    const executablePath = process.env.CHROMIUM || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
    browser = await chromium.launch({ executablePath });
    for (const width of [390, 1366]) await check(browser, 'http://127.0.0.1:' + server.address().port, width);
  } finally {
    await browser?.close();
    server.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
