/* Read-only diagnostics. Prints counts/times, never Sheets identifiers or CSV records. */
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { app } = require('../tests/helpers/app');

const ORIGIN = 'https://michaltymm.github.io';
const STATIONS = ['config_praha_baterie.json', 'config_praha_okno.json', 'config_stanice3.json'];
const args = process.argv.slice(2);
if (args.length > 1 || (args.length && args[0] !== '--full')) {
  console.error('Použití: TZ=Europe/Prague node scripts/check-live-sheets.cjs [--full]');
  process.exit(2);
}
const compareFull = args.includes('--full');
const a = app();
const now = Date.now();

function check(config, scope) {
  // Use the effective checked-in source and the actual dashboard URL and parser.
  if (config.source !== 'sheets' || !/^[\w-]+$/.test(config.sheetId) || typeof config.sheetName !== 'string')
    throw new Error('CONFIG');
  const url = a.run('sheetsURL(' + JSON.stringify(config.sheetId) + ',' + JSON.stringify(config.sheetName) + ')');
  const query = scope === 'partial' ? '&tq=' + encodeURIComponent('SELECT * ORDER BY A DESC, B DESC LIMIT 400') : '';
  let response;
  try {
    response = execFileSync('curl', [
      '-sSL', '--proto', '=https', '--proto-redir', '=https', '--max-time', '30',
      '--max-filesize', String(64 * 1024 * 1024), '-H', 'Origin: ' + ORIGIN,
      '-w', '\n%{http_code}\t%header{content-type}\t%header{access-control-allow-origin}',
      url + query + '&_=' + Date.now(),
    ], { maxBuffer: 65 * 1024 * 1024, timeout: 31000, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  } catch { throw new Error('DOWNLOAD'); }
  const last = response.lastIndexOf('\n');
  const [http, type, cors] = response.slice(last + 1).split('\t');
  const csv = response.slice(0, last);
  if (http !== '200') throw new Error(/^\d{3}$/.test(http) ? 'HTTP_' + http : 'HTTP');
  if (!/^text\/csv(?:;|$)/i.test(type)) throw new Error('NOT_CSV');
  if (cors !== ORIGIN && cors !== '*') throw new Error('CORS_HEADER');
  try {
    // Transfer only a small, transient top-three signature for comparison.
    // It is never printed. Raw CSV and individual values stay in RAM.
    a.run('globalThis.liveCSV=' + JSON.stringify(csv));
    return JSON.parse(a.run(`{
      const validation = newCSVValidation(${JSON.stringify(scope)}), rows = parseHistoryCSV(liveCSV, validation);
      const measured = rows.find(row=>row.ts.getTime() <= ${now});
      JSON.stringify({
        rows: rows.length, rejected: validation.rejected,
        newest: rows[0]?.ts?.toISOString?.(), newestNotFuture: measured?.ts?.toISOString?.(),
        futureRows: rows.reduce((count,row)=>count+Number(row.ts.getTime() > ${now}),0),
        head: rows.slice(0,3).map(row=>[row.ts.getTime(),...CSV_SENSOR_FIELDS.map(key=>row[key])])
      })
    }`));
  } catch { throw new Error('PARSE'); }
  finally { a.run('delete globalThis.liveCSV'); }
}

const result = { referenceTime: new Date(now).toISOString(), parsingZone: Intl.DateTimeFormat().resolvedOptions().timeZone, stations: [] };
for (const file of STATIONS) {
  try {
    const config = JSON.parse(fs.readFileSync(path.join(__dirname, '..', file), 'utf8').replace(/^\uFEFF/, ''));
    const { head, ...partial } = check(config, 'partial');
    const station = { config: file, partial };
    if (!partial.rows) process.exitCode = 1;
    if (compareFull) {
      const { head: fullHead, ...full } = check(config, 'full');
      Object.assign(station, { full, latestThreeAgree: !!full.rows && JSON.stringify(head) === JSON.stringify(fullHead) });
      if (!station.latestThreeAgree) process.exitCode = 1;
    }
    result.stations.push(station);
  } catch (error) {
    const code = error.message;
    result.stations.push({ config: file, failed: /^(CONFIG|DOWNLOAD|HTTP(_\d{3})?|NOT_CSV|CORS_HEADER|PARSE)$/.test(code) ? code : 'CONFIG' });
    process.exitCode = 1;
  }
}
console.log(JSON.stringify(result, null, 2));
