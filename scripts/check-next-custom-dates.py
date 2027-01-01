"""Offline browser regression: confirmed custom dates agree with CSV after returning from another period."""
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
        start=page.locator('#dates input[name=start]')
        end=page.locator('#dates input[name=end]')
        apply=page.locator('#dates button')
        custom=page.locator('[data-period=custom]')
        weekly=page.locator('[data-period="7d"]')
        custom.click()
        start.fill('2026-12-29');end.fill('2026-12-29');apply.click()
        expect(page.locator('#csv-scope')).to_contain_text('2026-12-29 – 2026-12-29')
        expect(page.locator('#rows tr')).to_have_count(1)
        # Edit a draft but switch range before applying. Returning to custom
        # must show the period actually used by the chart and CSV.
        start.fill('2026-12-30');end.fill('2026-12-30')
        weekly.click();custom.click()
        expect(page.locator('#csv-scope')).to_contain_text('2026-12-29 – 2026-12-29')
        expect(start).to_have_value('2026-12-29')
        expect(end).to_have_value('2026-12-29')
        with page.expect_download() as downloaded:
            page.locator('#download-csv').click()
        text=Path(downloaded.value.path()).read_text()
        assert '29.12.2026' in text and '30.12.2026' not in text,text
        # An invalid discarded draft must not poison submission on return.
        start.fill('2026-12-30');end.fill('2026-12-29');apply.click()
        assert not end.evaluate('e=>e.validity.valid')
        weekly.click();custom.click()
        expect(start).to_have_value('2026-12-29')
        assert end.evaluate('e=>e.validity.valid')
        # A newly confirmed selection controls both data and actual CSV.
        start.fill('2026-12-30');end.fill('2026-12-30');apply.click()
        expect(page.locator('#csv-scope')).to_contain_text('2026-12-30 – 2026-12-30')
        with page.expect_download() as downloaded:
            page.locator('#download-csv').click()
        text=Path(downloaded.value.path()).read_text()
        assert '30.12.2026' in text and '29.12.2026' not in text,text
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
            print(f'PASS {width}px: custom date selection and downloaded CSV agree', flush=True)
    browser.close()
    if failed:
        raise SystemExit(1)
