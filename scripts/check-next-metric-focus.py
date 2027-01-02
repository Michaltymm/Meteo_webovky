"""Offline regression: changing available sensors must not strand keyboard focus."""
import argparse
from datetime import datetime
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
p=argparse.ArgumentParser()
p.add_argument('--chromium',required=True)
p.add_argument('--root',type=Path,default=Path(__file__).resolve().parents[1])
a=p.parse_args()
root=a.root.resolve()
url='http://meteo.test/dev/'
headers={'Access-Control-Allow-Origin':'*'}
header='Datum,Čas,T,P,H,I,R,N,V\n'
initial=header+'02.01.2027,12:00:10,,1010,,,,,\n02.01.2027,11:59:00,1,,,,,,4\n31.12.2026,09:00:00,0,,,,,,4'
temp_only=header+'02.01.2027,12:04:00,9,,,,,,4\n31.12.2026,09:00:00,0,,,,,,4'
temp_and_hum=header+'02.01.2027,12:09:00,9,,60,,,,4\n31.12.2026,09:00:00,0,,,,,,4'
future_only=header+'03.01.2027,12:00:00,99,,,,,,4\n31.12.2026,09:00:00,,,,,,,'

def check(browser,width):
    context=browser.new_context(viewport={'width':width,'height':844},timezone_id='Europe/Prague',locale='cs-CZ')
    page=context.new_page();page.set_default_timeout(4000)
    page.clock.install(time=datetime.fromisoformat('2027-01-02T12:00:00+01:00'))
    errors=[];reads=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    fixture=initial
    def route(r):
        u=r.request.url
        if 'docs.google.com/spreadsheets/d/station' in u:
            reads.append(u)
            return r.fulfill(content_type='text/csv',body=fixture,headers=headers)
        if 'config_praha_' in u or 'config_stanice3.json' in u:
            i=0 if 'baterie' in u else 1 if 'okno' in u else 2
            return r.fulfill(json={'stationIdx':i,'name':f'Stanice {i}','sheetId':f'station{i}','sheetName':'Tab','interval':300,'source':'sheets'})
        if u.startswith(url):
            f=root/(u[len(url):].split('?',1)[0] or 'index.html')
            if f.is_file():return r.fulfill(body=f.read_bytes(),content_type={'.html':'text/html','.mjs':'text/javascript','.css':'text/css'}.get(f.suffix,'text/plain'))
        return r.abort()
    context.route('**/*',route)
    try:
        page.goto(url)
        temp=page.locator('[data-metric="temp"]')
        pressure=page.locator('[data-metric="pressure"]')
        hum=page.locator('[data-metric="hum"]')
        period=page.locator('[data-period="24h"]')
        expect(page.locator('#primary')).to_have_text('1 °C')
        expect(pressure).to_have_count(0)
        temp.focus();page.keyboard.press('Enter')
        expect(temp).to_be_focused()
        # A future value becomes eligible without any new source request.
        page.clock.fast_forward(15000)
        expect(pressure).to_be_visible()
        expect(temp).to_be_focused()
        expect(temp).to_have_attribute('aria-pressed','true')
        assert len(reads)==1,reads
        # The next Tab reaches the new metric. Its selected position later
        # disappears in an automatic refresh: keep focus on the fallback.
        page.keyboard.press('Tab');expect(pressure).to_be_focused()
        page.keyboard.press('Enter')
        expect(pressure).to_have_attribute('aria-pressed','true')
        fixture=temp_only
        page.clock.fast_forward(285000)
        expect(page.locator('#primary')).to_have_text('9 °C')
        expect(pressure).to_have_count(0)
        expect(temp).to_be_focused()
        expect(temp).to_have_attribute('aria-pressed','true')
        expect(page.locator('#plot-title')).to_have_text('Teplota · °C')
        assert len(reads)==2,reads
        # A different control's focus is never stolen when sensors change.
        period.focus();fixture=temp_and_hum
        page.clock.fast_forward(300000)
        expect(hum).to_be_visible()
        expect(period).to_be_focused()
        assert len(reads)==3,reads
        # With only future rows, no metric exists. Move to the following
        # selected period instead of leaving keyboard navigation at body.
        hum.focus();fixture=future_only
        page.clock.fast_forward(300000)
        expect(page.locator('#metrics button')).to_have_count(0)
        expect(period).to_be_focused()
        assert len(reads)==4,reads
        assert not errors,errors
        print(f'{width}px PASS: focus survives metric addition/removal, no focus steal and empty group fallback')
    finally:
        context.close()

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=a.chromium,args=['--no-sandbox','--disable-dev-shm-usage'])
    failed=False
    for width in [390,1366]:
        try:check(browser,width)
        except Exception as err:
            print(f'{width}px FAIL: {err}');failed=True
    browser.close()
    raise SystemExit(failed)
