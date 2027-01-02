"""Offline Chromium: inclusive chart/export boundaries must keep all timestamp ties."""
import argparse
import csv
import io
from datetime import datetime, timedelta
from pathlib import Path
from urllib.parse import parse_qs, urlsplit
from playwright.sync_api import sync_playwright, expect

parser = argparse.ArgumentParser()
parser.add_argument('--root', type=Path, default=Path(__file__).resolve().parents[1])
parser.add_argument('--chromium', required=True)
args = parser.parse_args()
root = args.root.resolve()
url = 'https://meteo.test/dev/'
clock = datetime.fromisoformat('2027-01-02T12:00:00+01:00')
start = clock - timedelta(days=1)
header = 'Datum,Čas,T,P,H,I,R,N,V\n'


def row(when, temp):
    return when.strftime('%d.%m.%Y,%H:%M:%S') + f',{temp},1000,,0,0,,4'


def check(browser, width):
    ctx = browser.new_context(viewport={'width': width, 'height': 844},
                              timezone_id='Europe/Prague', locale='cs-CZ', accept_downloads=True)
    page = ctx.new_page()
    page.set_default_timeout(4000)
    page.clock.set_fixed_time(clock)
    calls, errors = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    # Model the actual LIMIT 400 query: 399 newer records, followed by two
    # distinct valid samples at precisely the inclusive beginning of 24 h.
    newer = [row(clock - timedelta(minutes=i+1), 1) for i in range(399)]
    rows = [newer + [row(start, 0), row(start, 42)],
            newer + [row(start - timedelta(minutes=1), 99), row(start - timedelta(minutes=2), 99)],
            newer + [row(start + timedelta(minutes=1), 2), row(start, 42)]]

    def serve(route):
        u = route.request.url
        if 'docs.google.com/spreadsheets/d/station' in u:
            index = int(u.split('/d/station')[1][0])
            quick = 'tq' in parse_qs(urlsplit(u).query)
            if quick:
                assert 'LIMIT 400' in parse_qs(urlsplit(u).query)['tq'][0]
            calls.append((index, quick))
            records = rows[index][:400] if quick else rows[index]
            return route.fulfill(content_type='text/csv', body=header + '\n'.join(records),
                                 headers={'Access-Control-Allow-Origin': '*'})
        if 'config_praha_' in u or 'config_stanice3.json' in u:
            index = 0 if 'baterie' in u else 1 if 'okno' in u else 2
            return route.fulfill(json={'stationIdx': index, 'name': f'Stanice {index}',
                                       'sheetId': f'station{index}', 'sheetName': 'Tab',
                                       'source': 'sheets', 'interval': 300})
        if u.startswith(url):
            f = root / (u[len(url):].split('?', 1)[0] or 'index.html')
            if f.is_file():
                return route.fulfill(body=f.read_bytes(), content_type={
                    '.html': 'text/html', '.mjs': 'text/javascript',
                    '.css': 'text/css'}.get(f.suffix, 'text/plain'))
        return route.abort()

    def export():
        with page.expect_download() as info:
            page.locator('#download-csv').click()
        return list(csv.DictReader(io.StringIO(info.value.path().read_text())))

    ctx.route('**/*', serve)
    try:
        page.goto(url)
        expect(page.locator('#primary')).to_have_text('1 °C')
        # The full response should be automatic, not a user-driven rescue.
        try:
            expect(page.locator('#stats')).to_contain_text('401 hodnot')
        except AssertionError:
            # Document the actual incomplete export on the original code.
            actual = export()
            print(f"{width}px baseline: {page.locator('#stats').inner_text()}; CSV {len(actual)} rows, boundary {[x['temp [°C]'] for x in actual if x['time'] == '12:00:00']}, calls {calls}")
            raise
        expect(page.locator('#stats')).to_contain_text('Max 42 °C')
        assert page.locator('#full').evaluate('(button) => button.hidden')
        result = export()
        assert len(result) == 401, len(result)
        ties = [x['temp [°C]'] for x in result if x['time'] == '12:00:00']
        assert ties == ['0', '42'], ties
        assert all(x['history'] == 'full' for x in result)
        assert calls == [(0, True), (0, False)], calls
        # When the quick page extends strictly before the period, a full
        # fetch is unnecessary, and the out-of-range values are omitted.
        page.locator('[data-station="1"]').click()
        expect(page.locator('#station-name')).to_have_text('Stanice 1')
        expect(page.locator('#stats')).to_contain_text('399 hodnot')
        expect(page.locator('#status')).not_to_contain_text('Obnovuji…')
        assert not page.locator('#full').evaluate('(button) => button.hidden')
        assert len(export()) == 399
        assert calls == [(0, True), (0, False), (1, True)], calls
        # Existing behavior: quick history ending after start still fetches full.
        page.locator('[data-station="2"]').click()
        expect(page.locator('#station-name')).to_have_text('Stanice 2')
        expect(page.locator('#stats')).to_contain_text('401 hodnot')
        assert calls == [(0, True), (0, False), (1, True), (2, True), (2, False)], calls
        assert not errors, errors
    finally:
        ctx.close()


failures = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=args.chromium,
                                 args=['--no-sandbox', '--disable-dev-shm-usage'])
    for width in [390, 1366]:
        try:
            check(browser, width)
            print(f'{width}px PASS: inclusive boundary includes both zero and 42, stats/CSV agree; strict-before cache avoids full')
        except Exception as e:
            print(f'{width}px FAIL: {e}')
            failures.append(width)
    browser.close()
raise SystemExit(bool(failures))
