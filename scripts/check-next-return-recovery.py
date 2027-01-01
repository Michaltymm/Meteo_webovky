"""Offline browser regression: station return retries failed cache."""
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
    state={"failed":False,"new":False}
    page.on('pageerror', lambda e: errors.append(str(e)))

    def serve(route):
        u = route.request.url
        if 'docs.google.com/spreadsheets/d/station' in u:
            index = int(u.split('/d/station')[1][0])
            reads.append(index)
            if index == 0 and state["failed"]:
                return route.fulfill(status=503,body='',headers={'Access-Control-Allow-Origin': '*'})
            value=9 if index==0 and state["new"] else index+1
            minute=59 if index==0 and state["new"] else 58
            body=header+f'30.12.2026,11:{minute}:00,{value},1000,,0,0,,4\n29.12.2026,11:50:00,2,1000,,0,0,,4'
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
        first=page.locator('#receipt-at').get_attribute('datetime')
        page.locator('.diagnostics summary').click()
        page.clock.fast_forward(60000)
        state['failed']=True
        page.locator('#refresh').click()
        expect(page.locator('#status')).to_contain_text('Zdroj neodpovídá')
        expect(page.locator('#primary')).to_have_text('1 °C')
        assert reads==[0,0,0],reads
        page.locator('[data-station="1"]').click()
        expect(page.locator('#primary')).to_have_text('2 °C')
        assert reads==[0,0,0,1],reads
        # The source recovered while away; cache is still <2 min old but
        # explicitly failed the last refresh. Returning must retry once.
        state.update(failed=False,new=True);page.clock.fast_forward(15000)
        page.locator('[data-station="0"]').click()
        expect(page.locator('#primary')).to_have_text('9 °C')
        expect(page.locator('#status')).not_to_contain_text('Zdroj neodpovídá')
        assert page.locator('#receipt-at').get_attribute('datetime')!=first
        assert reads==[0,0,0,1,0],reads
        # Healthy caches remain fast and do not generate redundant reads.
        page.locator('[data-station="1"]').click()
        expect(page.locator('#primary')).to_have_text('2 °C')
        page.locator('[data-station="0"]').click()
        expect(page.locator('#primary')).to_have_text('9 °C')
        assert reads==[0,0,0,1,0],reads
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
            print(f'PASS {width}px: station return retries failed cache; healthy cache retained', flush=True)
    browser.close()
    if failed:
        raise SystemExit(1)
