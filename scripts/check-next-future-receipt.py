"""Offline browser regression: unchanged future Sheets rows cannot renew receipt time."""
import argparse
from datetime import datetime
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

parser = argparse.ArgumentParser()
parser.add_argument('--root', type=Path, default=Path(__file__).resolve().parents[1])
parser.add_argument('--chromium', default='/usr/bin/chromium')
args = parser.parse_args()
root = args.root.resolve()
url = 'https://meteo.test/dev/'
clock = datetime.fromisoformat('2026-12-30T12:00:00+01:00')
header = 'Datum,Čas,T,P,H,I,R,N,V\n'


def check(browser, width):
    context = browser.new_context(viewport={'width': width, 'height': 844},
                                  timezone_id='Europe/Prague', locale='cs-CZ')
    page = context.new_page()
    page.set_default_timeout(4000)
    page.clock.install(time=clock)
    reads, errors = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))

    def serve(route):
        u = route.request.url
        if 'docs.google.com/spreadsheets/d/station' in u:
            index = int(u.split('/d/station')[1][0])
            reads.append(index)
            if index == 0:
                body = header + '30.12.2026,12:05:00,9,1000,,0,0,,4\n30.12.2026,11:58:00,1,1000,,0,0,,4\n29.12.2026,11:50:00,2,1000,,0,0,,4'
            else:
                body = header + '30.12.2026,12:10:00,7,1000,,0,0,,4'
            return route.fulfill(content_type='text/csv', body=body,
                                 headers={'Access-Control-Allow-Origin': '*'})
        if 'config_praha_' in u or 'config_stanice3.json' in u:
            index = 0 if 'baterie' in u else 1 if 'okno' in u else 2
            return route.fulfill(json={'stationIdx': index, 'name': f'Stanice {index}',
                                       'sheetId': f'station{index}', 'sheetName': 'Tab',
                                       'source': 'sheets', 'interval': 86400})
        if 'open-meteo.com' in u:
            return route.fulfill(json={'hourly': {'time': [], 'uv_index': []}})
        if u.startswith(url):
            f = root / (u[len(url):].split('?', 1)[0] or 'index.html')
            if f.is_file():
                return route.fulfill(body=f.read_bytes(), content_type={
                    '.html': 'text/html', '.mjs': 'text/javascript',
                    '.css': 'text/css'}.get(f.suffix, 'text/plain'))
        route.abort()

    context.route('**/*', serve)
    try:
        page.goto(url)
        expect(page.locator('#primary')).to_have_text('1 °C')
        expect(page.locator('#receipt-source')).to_contain_text('První načtení')
        first = page.locator('#receipt-at').get_attribute('datetime')
        # No network request is required for a timestamp to become eligible.
        page.clock.fast_forward(360000)
        expect(page.locator('#primary')).to_have_text('9 °C')
        expect(page.locator('#receipt-age')).to_have_text('před 6 min')
        assert reads == [0], reads
        page.locator('.diagnostics summary').click()
        page.locator('#refresh').click()
        expect(page.locator('#status')).not_to_contain_text('Obnovuji')
        assert reads == [0, 0], reads
        assert page.locator('#receipt-at').get_attribute('datetime') == first, 'identical CSV renewed receipt time'
        expect(page.locator('#receipt-age')).to_have_text('před 6 min')
        # A future-only station is still excluded until its own sample time.
        selected_at = page.evaluate('Date.now()')
        page.locator('[data-station="1"]').click()
        expect(page.locator('#status')).to_contain_text('Zatím bez měření')
        expect(page.locator('#receipt-age')).to_have_text('–')
        expect(page.locator('#full')).to_be_hidden()
        assert reads == [0, 0, 1, 1], reads
        page.clock.fast_forward(300000)
        expect(page.locator('#primary')).to_have_text('7 °C')
        expect(page.locator('#receipt-age')).to_have_text('před 5 min')
        second = page.locator('#receipt-at').get_attribute('datetime')
        assert abs(datetime.fromisoformat(second).timestamp()*1000 - selected_at) < 2000, second
        assert reads == [0, 0, 1, 1], reads
        page.locator('#refresh').click()
        expect(page.locator('#status')).not_to_contain_text('Obnovuji')
        assert page.locator('#receipt-at').get_attribute('datetime') == second
        assert reads == [0, 0, 1, 1, 1], reads
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert not errors, errors
    finally:
        context.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=args.chromium, args=['--no-sandbox'])
    failed = False
    for width in [390, 1366]:
        try:
            check(browser, width)
        except AssertionError as error:
            print(f'FAIL {width}px: {error}', flush=True)
            failed = True
        else:
            print(f'PASS {width}px: clock-only promotion and repeat fetch preserve actual receipt', flush=True)
    browser.close()
    if failed:
        raise SystemExit(1)
