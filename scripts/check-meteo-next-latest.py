"""Synthetic fixture through the real static app. No external traffic."""
from argparse import ArgumentParser
from datetime import datetime
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
p=ArgumentParser();p.add_argument('root',type=Path);p.add_argument('chromium');p.add_argument('--baseline',action='store_true');a=p.parse_args()
origin='http://meteo.test/dev/'
revision=0
def fixture():
 fields=['Datum,Čas,T,P,H,I,R,N,V','17.12.2026,23:55,2,1000,42,,,,4']
 latest=['18.12.2026,00:05,,1001,,,,,','18.12.2026,00:05,,,0,,,,','18.12.2026,00:05,0,1001,45,,,,',None][revision]
 if latest: fields.insert(1,latest)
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
  for revision in range(4):
   ctx=br.new_context(viewport={'width':width,'height':844},timezone_id='Europe/Prague',locale='cs-CZ')
   ctx.route('**/*',respond);page=ctx.new_page();errors=[]
   page.on('pageerror',lambda e: errors.append(str(e)))
   page.clock.set_fixed_time(datetime.fromisoformat('2026-12-18T00:12:00+01:00'))
   page.goto(origin)
   expect(page.locator('#status')).to_contain_text('23:55' if revision==3 else '0:05')
   expected=[('1 001 hPa','Tlak'),('0 %','Vlhkost'),('0 °C','Teplota'),('2 °C','Teplota')][revision]
   failure=a.baseline and revision<2
   if failure: expected=('–','Teplota')
   actual=' '.join(page.locator('#primary').inner_text().split())
   assert actual==expected[0],(revision,actual)
   expect(page.locator('#primary-label')).to_have_text(expected[1])
   expect(page.locator('#plot-title')).to_contain_text('Teplota')
   if revision<2:
    assert page.locator('#metrics [data-metric="temp"] strong').inner_text()=='–'
   assert not errors,errors
   print(f'{width}px fixture={revision}: '+ ('REPRODUCED' if failure else 'PASS'),flush=True)
   ctx.close()
