"""Real Chromium with controlled CSV; no requests leave the local test."""
import argparse, csv, io, json, statistics, time
from datetime import datetime, timedelta
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
p=argparse.ArgumentParser()
p.add_argument('--url',default='http://meteo.test/dev/')
p.add_argument('--root',type=Path,required=True)
p.add_argument('--chromium',required=True)
p.add_argument('--chartjs',type=Path,required=True)
p.add_argument('--out',type=Path,required=True)
a=p.parse_args();a.out.mkdir(parents=True,exist_ok=True)
now='2026-12-17T14:00:00+01:00'
base=datetime(2026,12,17,13,48)
names=['Praha-baterie PCB','Praha za oknem','Mšené lázně']
def csvdata(idx, full=False):
 f=io.StringIO();w=csv.writer(f);w.writerow(['Datum','Čas','T','P','RH','dRain','Rain','Tank','V'])
 for i in range(2200 if full else 400):
  d=base-timedelta(minutes=i*5,days=(4 if idx==2 else 0))
  v=round((2,6,-1)[idx]+(i%31)/12-(i%10)/9,1)
  w.writerow([d.strftime('%d.%m.%Y'),d.strftime('%H:%M'),'' if i in (27,28,29) else v,1009+idx,'' if idx==1 else 68+i%10,0,1.4,'',round(4.09-i%18/100,2)])
 return f.getvalue()
fixtures={(i,j):csvdata(i,j) for i in range(3) for j in (True,False)}
summary={}
with sync_playwright() as pw:
 br=pw.chromium.launch(executable_path=a.chromium,args=['--no-sandbox'])
 def configure(ctx,traffic,ctl):
  def route(r):
   u=r.request.url
   if 'docs.google.com/spreadsheets/d/station' in u:
    i=int(u.split('/d/station')[1][0]);full='&tq=' not in u;traffic.append((i,full))
    if ctl.get('fail'):return r.fulfill(status=503,body='unavailable')
    return r.fulfill(content_type='text/csv',body=fixtures[i,full],headers={'Access-Control-Allow-Origin':'*'})
   if 'chart.umd.min.js' in u:return r.fulfill(content_type='text/javascript',body=a.chartjs.read_bytes(),headers={'Access-Control-Allow-Origin':'*'})
   if 'open-meteo.com' in u:return r.fulfill(json={'hourly':{'time':[],'uv_index':[]}})
   if 'config_praha_' in u or 'config_stanice3.json' in u:
    i=0 if 'baterie' in u else 1 if 'okno' in u else 2
    return r.fulfill(json={'stationIdx':i,'name':names[i],'sheetId':f'station{i}','sheetName':'Tab','interval':300,'source':'sheets'})
   if u.startswith(a.url):
    rel=u[len(a.url):].split('?',1)[0] or 'index.html'
    target=a.root/rel
    if not target.is_file():return r.fulfill(status=404,body='Not found')
    content={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.json':'application/json'}.get(target.suffix,'text/plain')
    return r.fulfill(content_type=content,body=target.read_bytes())
   return r.abort()
  ctx.route('**/*',route)
 def start(width):
  ctx=br.new_context(viewport={'width':width,'height':844 if width<769 else 850},timezone_id='Europe/Prague',locale='cs-CZ',has_touch=width<769)
  traffic=[];ctl={};configure(ctx,traffic,ctl)
  page=ctx.new_page();err=[];page.on('pageerror',lambda e:err.append(str(e)))
  page.clock.set_fixed_time(datetime.fromisoformat(now))
  return ctx,page,traffic,ctl,err
 for width in [320,390,768,1366]:
  ctx,page,traffic,ctl,err=start(width)
  page.goto(a.url,wait_until='domcontentloaded')
  expect(page.locator('#station-name')).to_have_text(names[0]);expect(page.locator('#plot path')).to_have_count(1)
  assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
  if width in (390,1366):
   page.screenshot(path=a.out/f'Meteoweb-{width}.png',full_page=True)
  page.locator('#plot').focus();page.keyboard.press('End');expect(page.locator('#point')).to_contain_text('°C')
  page.locator('#plot').click(position={'x':90,'y':70});expect(page.locator('#point')).to_contain_text('°C')
  page.get_by_role('button',name='Vlhkost').click();expect(page.locator('#plot-title')).to_contain_text('Vlhkost')
  report=len(traffic);page.get_by_role('button',name='Dnes',exact=True).click();assert len(traffic)==report
  page.get_by_role('button',name=names[1],exact=True).click();expect(page.locator('#plot-range')).to_contain_text('Zvolená veličina');expect(page.locator('#plot-title')).to_contain_text('Teplota')
  page.get_by_role('button',name=names[0],exact=True).click();expect(page.locator('#plot-title')).to_contain_text('Vlhkost')
  page.get_by_role('button',name='7 dní',exact=True).click()
  expect(page.locator('#plot-range')).not_to_contain_text('nepotvrzena')
  n=len(traffic);page.get_by_role('button',name='24 h',exact=True).click();assert len(traffic)==n
  page.get_by_role('button',name=names[2],exact=True).click();expect(page.locator('#status')).to_contain_text('Starší měření')
  expect(page.get_by_role('button',name='Zobrazit den posledního měření')).to_be_visible()
  page.get_by_role('button',name='Zobrazit den posledního měření').click();expect(page.locator('#plot path')).to_have_count(1)
  page.get_by_text('Stav dat',exact=True).click();ctl['fail']=True
  page.get_by_role('button',name='Obnovit data').click();expect(page.locator('#status')).to_contain_text('Zdroj neodpovídá')
  assert page.locator('#rows tr').count()>0
  ctl['fail']=False;page.get_by_role('button',name='Obnovit data').click();expect(page.locator('#status')).not_to_contain_text('Zdroj neodpovídá')
  assert not err,err
  summary[str(width)]={'station/metrics/ranges/keyboard/touch/retained on outage':'PASS'}
  ctx.close()
 timing={}
 # Same real browser, fixed clock and CSV fixtures. Three fresh desktop contexts per page.
 for name,path,graph in [('new','', '#plot path'),('old','legacy-dashboard.html','#quickChart')]:
  data=[]
  for _ in range(3):
   ctx,page,traffic,ctl,err=start(1366);start_at=time.perf_counter()
   page.goto(a.url+path,wait_until='domcontentloaded')
   if name=='new':expect(page.locator(graph)).to_have_count(1)
   else:
    page.wait_for_function("""() => {const c=document.querySelector('#quickChart');return c?.getClientRects().length&&c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===3&&v>0)}""",timeout=10000)
   elapsed=round((time.perf_counter()-start_at)*1000)
   initial=len(traffic)
   if name=='new':page.get_by_role('button',name='Dnes',exact=True).click()
   else:
    day=page.locator('#quickPeriods button',has_text='Dnes').first
    if day.count():day.click()
    else: page.get_by_role('button',name='Dnes',exact=True).filter(visible=True).first.click()
   page.wait_for_timeout(200)
   data.append([elapsed,len(traffic)-initial]);ctx.close()
  timing[name]={'ms_trials':[x[0] for x in data],'median_ms':statistics.median(x[0] for x in data),'period_changes_requests':[x[1] for x in data]}
 br.close()
(a.out/'browser-results.json').write_text(json.dumps({'fixture_only':True,'viewports':summary,'timing':timing},ensure_ascii=False,indent=2))
