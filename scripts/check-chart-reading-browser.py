"""Synthetic fixture through the real static app. No external traffic."""
from argparse import ArgumentParser
from datetime import datetime
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
p=ArgumentParser();p.add_argument('root',type=Path);p.add_argument('chromium');a=p.parse_args()
origin='http://meteo.test/dev/'
revision=0
def fixture():
 fields=['Datum,Čas,T,P,H,I,R,N,V','17.12.2026,23:55,2,1000,42,0,1,,4','17.12.2026,22:55,3,1000,42,0,1,,4']
 if revision==1: fields.insert(1,'18.12.2026,00:05,4,1001,45,0,1,,4')
 if revision==2: fields.pop(1)
 return '\n'.join(fields)+'\n'
configs=['config_praha_baterie.json','config_praha_okno.json','config_stanice3.json']
def respond(r):
 u=r.request.url
 if 'docs.google.com/spreadsheets/d/fixture' in u:
  data=fixture()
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
  revision=0
  page.reload()
  expect(page.locator('#primary')).to_have_text('2 °C')
  page.locator('#plot').focus()
  page.keyboard.press('End')
  expect(page.locator('#point')).to_contain_text('23:55')
  selected=page.locator('#point').inner_text()
  page.get_by_text('Stav dat',exact=True).click()
  revision=1
  page.get_by_role('button',name='Obnovit data').click()
  expect(page.locator('#primary')).to_have_text('4 °C')
  expect(page.locator('#point')).to_have_text(selected,timeout=1600)
  expect(page.locator('#plot circle[r="5"]')).to_have_css('visibility','visible')
  page.set_viewport_size({'width':width+22,'height':860})
  expect(page.locator('#point')).to_have_text(selected)
  page.locator('#plot').focus()
  page.keyboard.press('ArrowRight')
  expect(page.locator('#point')).to_contain_text('0:05')
  page.keyboard.press('ArrowLeft')
  expect(page.locator('#point')).to_have_text(selected)
  revision=2
  page.get_by_role('button',name='Obnovit data').click()
  expect(page.locator('#primary')).to_have_text('3 °C')
  expect(page.locator('#point')).to_contain_text('Klepni do grafu')
  page.locator('#plot').focus()
  page.keyboard.press('End');expect(page.locator('#point')).to_contain_text('22:55')
  page.get_by_role('button',name='Stanice 1').click()
  expect(page.locator('#station-name')).to_have_text('Stanice 1')
  expect(page.locator('#point')).to_contain_text('Klepni do grafu')
  page.locator('#plot').focus()
  page.keyboard.press('End');expect(page.locator('#point')).to_contain_text('°C')
  page.get_by_role('button',name='Tlak').click()
  expect(page.locator('#point')).to_contain_text('Klepni do grafu')
  assert not errors,errors
  print(f'PASS {width}px: same reading after refresh and resize; keyboard, delete, station, metric')
  ctx.close()
