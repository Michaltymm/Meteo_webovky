"""Offline Chromium: preset analytics windows must not start from future source timestamps."""
import argparse
import json
from datetime import datetime
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright, expect

p=argparse.ArgumentParser(); p.add_argument('--root',type=Path,default=Path(__file__).resolve().parents[1]); p.add_argument('--chromium',required=True); p.add_argument('--chartjs',required=True); args=p.parse_args()
root=args.root.resolve(); url='https://meteo.test/dev/'
clock=datetime.fromisoformat('2027-01-02T02:00:00+01:00')
header='Datum,Čas,T,P,H,I,R,N,V\n'
rows=[['02.01.2027,23:55:00,42,1000,50,0,0,,4','02.01.2027,01:55:00,0,1000,50,0,0,,4','01.01.2027,02:01:00,8,1000,50,0,0,,4','31.12.2026,01:00:00,7,1000,50,0,0,,4'],['02.01.2027,23:55:00,77,1000,50,0,0,,4'],['31.12.2026,02:00:00,3,1000,50,0,0,,4','30.12.2026,02:00:00,4,1000,50,0,0,,4']]
headers={'Access-Control-Allow-Origin':'*'}
configs=['config_praha_baterie.json','config_praha_okno.json','config_stanice3.json']
ids={f'station{i}':i for i in range(3)}
ids.update({json.loads((root/name).read_text(encoding='utf-8-sig'))['sheetId']:i for i,name in enumerate(configs)})

def check(browser,width):
 ctx=browser.new_context(viewport={'width':width,'height':844},timezone_id='Europe/Prague',locale='cs-CZ',service_workers='block')
 page=ctx.new_page(); page.clock.set_fixed_time(clock); page.set_default_timeout(5000); errors=[]; page.on('pageerror',lambda e:errors.append(str(e)))
 def serve(r):
  u=r.request.url; host=urlparse(u).hostname; name=urlparse(u).path.split('/')[-1]
  if host=='docs.google.com':
   sheet=urlparse(u).path.split('/d/')[1].split('/')[0] if '/d/' in u else None
   if sheet not in ids:return r.abort()
   i=ids[sheet];return r.fulfill(content_type='text/csv',body=header+'\n'.join(rows[i]),headers=headers)
  if host=='cdn.jsdelivr.net' and 'chart.umd.min.js' in u:return r.fulfill(path=args.chartjs,content_type='text/javascript',headers=headers)
  if host=='api.open-meteo.com':return r.fulfill(json={'hourly':{'uv_index':[],'time':[]}})
  if u.startswith(url):
   if name in configs:
    i=configs.index(name);return r.fulfill(json={'stationIdx':i,'name':f'Stanice {i}','sheetId':f'station{i}','sheetName':'Tab','interval':300,'source':'sheets'})
   # fragments are not sent in browser requests
   f=root/(urlparse(u).path[len('/dev/'):] or 'index.html')
   if f.is_file():return r.fulfill(body=f.read_bytes(),content_type={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css'}.get(f.suffix,'text/plain'))
  return r.abort()
 ctx.route('**/*',serve)
 try:
  page.goto(url);expect(page.locator('#primary')).to_have_text('0 °C')
  page.locator('a[href="./legacy-dashboard.html"]').click()
  page.wait_for_function('store.rows.length===4')
  if page.locator('#pageNavigationToggle').is_visible():page.locator('#pageNavigationToggle').click()
  page.locator('.page-link[data-page="analytics"]').click()
  page.locator('#anaRange').select_option('24h')
  page.wait_for_function('store.fullLoaded && analyticsCharts.has(0) && !analyticsState.job')
  model=lambda:page.evaluate('()=>({domain:analyticsState.domain,values:analyticsCharts.get(0).data.datasets[0].data.map(x=>x.y).filter(Number.isFinite),note:el("anaNote0").textContent,raw:store.rows.map(x=>x.temp)})')
  before=model();print(f'{width}px 24h: {before}')
  assert before['values']==[8,0] and before['raw']==[42,0,8,7],before
  assert before['domain']['to']==int(datetime.fromisoformat('2027-01-02T01:55:00+01:00').timestamp()*1000),before
  expect(page.locator('#anaStatus')).to_contain_text('Záznamy s budoucím časem: 1')
  page.locator('#anaRange').select_option('all');page.wait_for_function('analyticsState.range==="all"')
  entire=model();assert entire['values']==[7,8,0] and len(entire['raw'])==4,entire
  # Explicit own future range remains source evidence, with warning; no rewriting or removal.
  page.locator('#anaRange').select_option('custom');page.locator('#anaFrom').fill('2027-01-02');page.locator('#anaTo').fill('2027-01-02');page.locator('#anaApply').click()
  explicit=model();assert explicit['values']==[0,42],explicit
  expect(page.locator('#anaStatus')).to_contain_text('Vlastní období může zobrazit budoucí značky')
  page.locator('#anaStation').select_option('1');page.wait_for_function('activeIdx===1 && store.fullLoaded && store.rows.length===1 && analyticsCharts.has(0)')
  page.locator('#anaRange').select_option('24h');empty=model()
  assert empty['values']==[] and empty['domain']['to']==int(clock.timestamp()*1000),empty
  expect(page.locator('#anaStatus')).to_contain_text('Poslední měření do aktuálního času: –')
  page.locator('#anaStation').select_option('2');page.wait_for_function('activeIdx===2 && store.fullLoaded && store.rows.length===2 && analyticsCharts.has(0)')
  stale=model();assert stale['values']==[4,3] and stale['domain']['to']==int(datetime.fromisoformat('2026-12-31T02:00:00+01:00').timestamp()*1000),stale
  assert not errors,errors
  print(f'{width}px PASS: eligible anchor, all, explicit source evidence, future-only/stale station')
 finally:ctx.close()

fails=[]
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=args.chromium,args=['--no-sandbox','--disable-dev-shm-usage'])
 for width in [390,1366]:
  try:check(browser,width)
  except Exception as e:fails.append(width);print(f'{width}px FAIL: {e}')
 browser.close()
raise SystemExit(bool(fails))
