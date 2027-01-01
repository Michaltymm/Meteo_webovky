"""Chromium regression: partial BME rows must not misdirect a selected metric chart."""
import argparse, csv, io
from datetime import datetime
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
p=argparse.ArgumentParser();p.add_argument('--chromium',required=True);a=p.parse_args()
root=Path(__file__).resolve().parents[1];url='http://meteo.test/dev/'
headers={'Access-Control-Allow-Origin':'*'}
fixture='\n'.join([
 'Datum,Čas,T,P,H,I,R,N,V',
 '02.01.2027,12:00:00,99,999,99,0,1,,4', # future; never a jump target
 '01.01.2027,11:55:00,,,,0.5,1.75,,4.12', # BME blank, actual rain and battery
 '30.12.2026,09:00:00,0,,,,0,,4.1', # valid zero; latest known temperature
 '29.12.2026,08:00:00,,1000,,,,,4', # different day for pressure
 '28.12.2026,10:00:00,,,0,,,,4', # valid zero; humidity
])
failures=[]
with sync_playwright() as pw:
 br=pw.chromium.launch(executable_path=a.chromium,args=['--no-sandbox','--disable-dev-shm-usage'])
 for width in [390,1366]:
  ctx=br.new_context(viewport={'width':width,'height':844},timezone_id='Europe/Prague',locale='cs-CZ',accept_downloads=True)
  page=ctx.new_page();page.clock.set_fixed_time(datetime.fromisoformat('2027-01-01T12:00:00+01:00'))
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if 'docs.google.com/spreadsheets/d/station' in u:return r.fulfill(content_type='text/csv',body=fixture,headers=headers)
   if 'config_praha_' in u or 'config_stanice3.json' in u:
    i=0 if 'baterie' in u else 1 if 'okno' in u else 2
    return r.fulfill(json={'stationIdx':i,'name':f'Stanice {i}','sheetId':f'station{i}','sheetName':'Tab','interval':300,'source':'sheets'})
   if u.startswith(url):
    f=root/(u[len(url):].split('?',1)[0] or 'index.html')
    if f.is_file():return r.fulfill(body=f.read_bytes(),content_type={'.html':'text/html','.mjs':'text/javascript','.css':'text/css'}.get(f.suffix,'text/plain'))
   return r.abort()
  ctx.route('**/*',route);page.goto(url)
  try:
   expect(page.locator('#station-name')).to_have_text('Stanice 0')
   expect(page.locator('#primary')).to_have_text('0,5 mm')
   assert page.locator('[data-metric="temp"] strong').inner_text()=='–'
   assert page.locator('[data-metric="voltage"] strong').inner_text()=='4,12 V'
   expect(page.locator('#plot')).to_have_attribute('aria-disabled','true')
   expect(page.locator('#recent-day')).to_be_visible()
   # Current 24h export keeps genuine rain/battery, and BME columns are blank.
   with page.expect_download() as info:page.locator('#download-csv').click()
   lines=list(csv.DictReader(io.StringIO(info.value.path().read_text())))
   assert len(lines)==1,lines
   assert [lines[0][k] for k in ('temp [°C]','pressure [hPa]','hum [%]','rainInc [mm]','rain [mm]','voltage [V]')]==['','','','0.5','1.75','4.12'],lines
   for metric,day,label in [('temp','2026-12-30','0 °C'),('pressure','2026-12-29','1\u00a0000 hPa'),('hum','2026-12-28','0 %')]:
    page.locator('[data-period="24h"]').click();page.locator(f'[data-metric="{metric}"]').click()
    expect(page.locator('#recent-day')).to_be_visible();page.locator('#recent-day').click()
    selected=page.locator('input[name="start"]').input_value()
    assert selected==day,f'{metric}: expected {day}, got {selected}'
    assert page.locator('input[name="end"]').input_value()==day
    expect(page.locator('#plot')).to_have_attribute('aria-disabled','false')
    expect(page.locator('#rows td').nth(1)).to_have_text(label)
    expect(page.locator('#recent-day')).not_to_be_visible()
   # Rain is truly recent; never show an unnecessary day-jump.
   page.locator('[data-period="24h"]').click();page.locator('[data-metric="rainInc"]').click()
   expect(page.locator('#recent-day')).not_to_be_visible()
   assert not errors,errors
   print(f'{width}px PASS: blanks/zero/future, CSV and per-metric day-jump')
  except Exception as e:
   failures.append(width);print(f'{width}px FAIL: {e}')
  ctx.close()
 br.close()
raise SystemExit(bool(failures))
