"""Synthetic fixture through the real static app. No external traffic."""
from argparse import ArgumentParser
from datetime import datetime
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
p=ArgumentParser();p.add_argument('root',type=Path);p.add_argument('chromium');a=p.parse_args()
origin='http://meteo.test/dev/'
start='Datum,Čas,T,P,H,I,R,N,V\n18.12.2026,,99,1000,50,0,1,,4\n18.12.2026,"   ",98,1000,50,0,1,,4\n'
midnight='18.12.2026,00:00:00,0,1000,,0,1,,4\n'
previous='17.12.2026,23:55,2,1000,42,0,1,,4\n'
configs=['config_praha_baterie.json','config_praha_okno.json','config_stanice3.json']
def respond(r):
 u=r.request.url
 if 'docs.google.com/spreadsheets/d/fixture' in u:
  data=start+(midnight if '/d/fixture0/' in u else '')+previous
  return r.fulfill(body=data,content_type='text/csv',headers={'Access-Control-Allow-Origin':'*'})
 if not u.startswith(origin):return r.abort()
 rel=u[len(origin):].split('?',1)[0] or 'index.html'
 if rel in configs:
  i=configs.index(rel);return r.fulfill(json={'stationIdx':i,'name':f'Stanice {i}','source':'sheets','sheetId':f'fixture{i}','sheetName':'Tab'})
 file=a.root/rel
 if not file.is_file():return r.fulfill(status=404,body='Not found')
 content={'.html':'text/html','.mjs':'text/javascript','.css':'text/css'}.get(file.suffix,'text/plain')
 return r.fulfill(body=file.read_bytes(),content_type=content)
with sync_playwright() as pw:
 br=pw.chromium.launch(executable_path=a.chromium,args=['--no-sandbox'])
 for width in (390,1366):
  ctx=br.new_context(viewport={'width':width,'height':844},timezone_id='Europe/Prague',locale='cs-CZ')
  ctx.route('**/*',respond);page=ctx.new_page();errors=[]
  page.on('pageerror',lambda e: errors.append(str(e)))
  page.clock.set_fixed_time(datetime.fromisoformat('2026-12-18T00:12:00+01:00'))
  page.goto(origin)
  expect(page.locator('#primary')).to_have_text('0 °C')
  expect(page.locator('#status')).to_contain_text('0:00')
  expect(page.locator('#rows tr')).to_have_count(2)
  expect(page.locator('#stats')).not_to_contain_text('99')
  page.get_by_text('Stav dat',exact=True).click()
  expect(page.locator('#diagnostics')).to_contain_text('Odmítnuté řádky: 2')
  page.get_by_role('button',name='Stanice 1').click()
  expect(page.locator('#primary')).to_have_text('2 °C')
  expect(page.locator('#status')).to_contain_text('23:55')
  expect(page.locator('#rows tr')).to_have_count(1)
  # A short preview automatically expands for the default 24h range.
  if page.locator('#full').is_visible(): page.locator('#full').click()
  expect(page.locator('#full')).to_be_hidden()
  expect(page.locator('#primary')).to_have_text('2 °C')
  expect(page.locator('#rows tr')).to_have_count(1)
  expect(page.locator('#diagnostics')).to_contain_text('Odmítnuté řádky: 2')
  assert not errors,errors
  print(f'PASS {width}px: midnight, previous day, diagnostics, complete history; no invented values')
  ctx.close()
