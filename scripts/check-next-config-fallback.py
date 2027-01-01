"""Offline browser regression: valid cached station works when config file is unavailable."""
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
            if index != 2:
                return route.fulfill(status=503,body='')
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
    page.add_init_script("""localStorage.setItem('meteoDev:meteoStations', JSON.stringify([
      {stationIdx:0,name:'Uložena 0',source:'sheets',sheetId:'station0',sheetName:'Tab',interval:86400}
    ]))""")
    try:
        page.goto(url)
        expect(page.locator('#primary')).to_have_text('1 °C')
        expect(page.locator('#station-name')).to_have_text('Uložena 0')
        assert reads == [0], reads
        expect(page.locator('#status')).to_contain_text('Uložená konfigurace')
        page.locator('.diagnostics summary').click()
        expect(page.locator('#diagnostics')).to_contain_text('Soubor konfigurace nedostupný')
        page.locator('[data-station="1"]').click()
        expect(page.locator('#status')).to_contain_text('Konfigurace stanice nedostupná')
        expect(page.locator('#primary')).to_have_text('–')
        assert reads == [0], reads
        page.locator('[data-station="2"]').click()
        expect(page.locator('#station-name')).to_have_text('Stanice 2')
        expect(page.locator('#status')).not_to_contain_text('Uložená konfigurace')
        expect(page.locator('#status')).not_to_contain_text('Konfigurace stanice nedostupná')
        assert 2 in reads,reads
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
            print(f'PASS {width}px: saved configuration fallback and warning', flush=True)
    browser.close()
    if failed:
        raise SystemExit(1)
