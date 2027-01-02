"""Chromium receipt UI regression using synthetic, intercepted Sheets data."""
import argparse
from datetime import datetime
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
p=argparse.ArgumentParser()
p.add_argument('--chromium',default='/usr/bin/chromium')
p.add_argument('--out',type=Path,required=True)
p.add_argument('--dev',action='store_true')
a=p.parse_args();a.out.mkdir(parents=True,exist_ok=True)
root=Path(__file__).resolve().parents[1]
url='http://meteo.test/'+('dev/' if a.dev else '')
now=datetime.fromisoformat('2026-12-30T12:00:00+01:00')
with sync_playwright() as pw:
 br=pw.chromium.launch(executable_path=a.chromium,args=['--no-sandbox'])
 for width in [320,390,1366]:
  ctx=br.new_context(viewport={'width':width,'height':844},timezone_id='Europe/Prague',locale='cs-CZ')
  page=ctx.new_page();page.clock.install(time=now)
  state={'new':False,'failure':False};errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if 'docs.google.com/spreadsheets/d/station' in u:
    if state['failure']:return r.fulfill(status=503,body='',headers={'Access-Control-Allow-Origin':'*'})
    i=int(u.split('/d/station')[1][0])
    time='11:59:07' if state['new'] else '11:58:00'
    return r.fulfill(content_type='text/csv',body=f'Datum,Čas,T,P,H,I,R,N,V\n30.12.2026,{time},{i},1000,,0,0,,4',headers={'Access-Control-Allow-Origin':'*'})
   if 'config_praha_' in u or 'config_stanice3.json' in u:
    i=0 if 'baterie' in u else 1 if 'okno' in u else 2
    return r.fulfill(json={'stationIdx':i,'name':f'Stanice {i}','sheetId':f'station{i}','sheetName':'Tab','interval':86400,'source':'sheets'})
   if 'open-meteo.com' in u:return r.fulfill(json={'hourly':{'time':[],'uv_index':[]}})
   if u.startswith(url):
    f=root/(u[len(url):].split('?',1)[0] or 'index.html')
    if f.is_file():return r.fulfill(body=f.read_bytes(),content_type={'.html':'text/html','.mjs':'text/javascript','.css':'text/css'}.get(f.suffix,'text/plain'))
   return r.abort()
  ctx.route('**/*',route)
  page.goto(url)
  expect(page.locator('header #appVersion')).to_have_text('Verze 0.34.13')
  assert page.locator('footer #appVersion').count()==0
  assert page.locator('#development').is_visible()==a.dev
  expect(page.locator('#receipt-source')).to_contain_text('První načtení')
  expect(page.locator('#receipt-at')).to_contain_text('12:00:00')
  initial=page.locator('#receipt-at').get_attribute('datetime')
  assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
  rect=page.locator('.receipt').bounding_box();nav=page.locator('#stations').bounding_box()
  if width==1366:assert rect['x']>=nav['x']+nav['width'] and abs(rect['y']-nav['y'])<40
  else:assert rect['y']>=nav['y']+nav['height']
  page.locator('.diagnostics summary').click()
  page.clock.fast_forward(120000)
  expect(page.locator('#receipt-age')).to_have_text('před 2 min')
  page.locator('#refresh').click()
  expect(page.locator('#status')).not_to_contain_text('Obnovuji')
  assert page.locator('#receipt-at').get_attribute('datetime')==initial
  state['new']=True
  page.locator('#refresh').click()
  expect(page.locator('#receipt-source')).to_contain_text('Nové měření')
  expect(page.locator('#receipt-age')).to_have_text('před chvílí')
  received=page.locator('#receipt-at').get_attribute('datetime')
  assert received!=initial
  page.clock.fast_forward(60000)
  expect(page.locator('#receipt-age')).to_have_text('před 1 min')
  state['failure']=True
  page.locator('#refresh').click()
  expect(page.locator('#status')).to_contain_text('Zdroj neodpovídá')
  assert page.locator('#receipt-at').get_attribute('datetime')==received
  page.locator('[data-station="1"]').click()
  expect(page.locator('#receipt-age')).to_have_text('–')
  page.locator('[data-station="0"]').click()
  expect(page.locator('#receipt-at')).not_to_be_empty()
  assert page.locator('#receipt-at').get_attribute('datetime')==received
  page.locator('.diagnostics summary').click()
  if width in (390,1366):page.screenshot(path=a.out/f'receipt-{width}.png',full_page=True)
  assert not errors,errors
  print(f'{width}px PASS: layout, clock, retry, new data, outage, station switching')
  ctx.close()
 br.close()
