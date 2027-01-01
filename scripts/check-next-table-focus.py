"""Offline browser regression: keyboard focus remains in table after final pagination."""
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
            body = header + ''.join(f'30.12.2026,11:{59-i:02}:00,{i},1000,,0,0,,4\n' for i in range(25)) + '29.12.2026,11:50:00,2,1000,,0,0,,4'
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
        expect(page.locator('#primary')).to_have_text('0 °C')
        more=page.locator('#more'); download=page.locator('#download-csv')
        expect(page.locator('#rows tr')).to_have_count(12)
        # Reach the pagination action by keyboard; first page must retain focus.
        page.locator('#plot').focus()
        for _ in range(10):
            page.keyboard.press('Tab')
            if more.evaluate('el=>el===document.activeElement'):
                break
        expect(more).to_be_focused()
        page.keyboard.press('Enter')
        expect(page.locator('#rows tr')).to_have_count(24)
        expect(more).to_be_focused()
        page.keyboard.press('Enter')
        expect(page.locator('#rows tr')).to_have_count(25)
        expect(more).to_be_hidden()
        # The focused button disappears on the last page. Focus must continue
        # on the adjacent usable action instead of resetting into the document.
        expect(download).to_be_focused()
        page.keyboard.press('Tab')
        expect(page.locator('.diagnostics summary')).to_be_focused()
        assert reads == [0], reads
        # If the moving window empties while the control holds focus, CSV
        # is disabled and the table heading is a safe remaining destination.
        page.locator('[data-period="7d"]').click()
        expect(more).to_be_visible();more.focus()
        page.clock.fast_forward(8*86400000)
        expect(more).to_be_hidden();expect(download).to_be_disabled()
        expect(page.locator('#table-title')).to_be_focused()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert not errors,errors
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
            print(f'PASS {width}px: keyboard pagination retains focus through final page', flush=True)
    browser.close()
    if failed:
        raise SystemExit(1)
