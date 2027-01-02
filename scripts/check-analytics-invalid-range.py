"""Offline Chromium: invalid analytics dates must not restore stale statistics or enable PNG."""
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
  before=model();assert before['values']==[8,0],before
  page.locator('#anaRange').select_option('custom')
  page.locator('#anaFrom').fill('2027-01-02')
  page.locator('#anaTo').fill('2027-01-02')
  page.locator('#anaApply').click()
  valid=model();assert valid['values']==[0,42],valid
  page.locator('#anaCard0 details').last.locator('summary').click()
  with page.expect_download() as downloaded:page.locator('#anaExport0').click()
  assert downloaded.value.suggested_filename=='meteo-graf-1.png' and downloaded.value.path().read_bytes().startswith(b'\x89PNG\r\n\x1a\n')
  page.locator('#anaFrom').fill('2027-01-03');page.locator('#anaApply').click()
  expect(page.locator('#anaStatus')).to_contain_text('Neplatné vlastní období')
  invalid=page.evaluate("""()=>({base:analyticsState.base,domain:analyticsState.domain,notes:Array.from({length:9},(_,i)=>el('anaNote'+i).textContent),disabled:Array.from({length:9},(_,i)=>el('anaExport'+i).disabled),visible:Array.from({length:9},(_,i)=>el('anaCanvas'+i).style.visibility)})""")
  # Global reset and sync checkbox must not revive the previous valid range.
  page.locator('#anaReset').click()
  afterReset=page.evaluate("()=>({domain:analyticsState.domain,values:analyticsCharts.get(0)?.data.datasets[0]?.data.map(x=>x.y),note:el('anaNote0').textContent,status:el('anaStatus').textContent})")
  page.locator('#anaSync').uncheck()
  page.locator('#anaSync').check()
  afterSync=page.evaluate("()=>({domain:analyticsState.domain,note:el('anaNote0').textContent})")
  print(f'{width}px invalid={invalid}; reset={afterReset}; sync={afterSync}')
  assert invalid['base'] is None and invalid['domain'] is None and all(invalid['disabled']) and all(v=='hidden' for v in invalid['visible']),invalid
  assert all('Neplatné období' in n for n in invalid['notes']),invalid
  assert afterReset['domain'] is None and not afterReset.get('values'),afterReset
  assert afterSync['domain'] is None,afterSync
  expect(page.locator('#anaStatus')).to_contain_text('Neplatné vlastní období')
  page.locator('#anaFrom').fill('2027-01-01');page.locator('#anaTo').fill('2027-01-01');page.locator('#anaApply').click()
  page.wait_for_function('analyticsState.domain && analyticsCharts.get(0)?.data.datasets[0]?.data.some(x=>x.y===8)')
  recovered=model();assert recovered['values']==[8],recovered
  assert not page.locator('#anaExport0').is_disabled()
  with page.expect_download() as downloaded:page.locator('#anaExport0').click()
  assert downloaded.value.suggested_filename=='meteo-graf-1.png' and downloaded.value.path().read_bytes().startswith(b'\x89PNG\r\n\x1a\n')
  assert recovered['raw']==[42,0,8,7] and not errors,(recovered,errors)
  print(f'{width}px PASS: valid PNG, invalid range, reset/sync cannot restore stale values, corrected date recovers PNG')
 finally:ctx.close()

fails=[]
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=args.chromium,args=['--no-sandbox','--disable-dev-shm-usage'])
 for width in [390,1366]:
  try:check(browser,width)
  except Exception as e:fails.append(width);print(f'{width}px FAIL: {e}')
 browser.close()
raise SystemExit(bool(fails))
