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
p.add_argument('--baseline', action='store_true')
a=p.parse_args()
now='2026-12-17T14:00:00+01:00'
base=datetime(2026,12,17,13,48)
names=['Praha-baterie PCB','Praha za oknem','Mšené lázně']
def csvdata(idx, full=False):
 f=io.StringIO();w=csv.writer(f);w.writerow(['Datum','Čas','T','P','RH','dRain','Rain','Tank','V'])
 for i in offsets:
  d=base-timedelta(minutes=i*5,days=(4 if idx==2 else 0))
  v=round((2,6,-1)[idx]+(i%31)/12-(i%10)/9,1)
  w.writerow([d.strftime('%d.%m.%Y'),d.strftime('%H:%M'),'' if i in nulls else v,1009+idx,'' if idx==1 else 68+i%10,0,1.4,'',round(4.09-i%18/100,2)])
 return f.getvalue()

cases={
 'výpadek 115 min':((0,23,24),set(),(1,1,1)),
 'pouze dva vzdálené údaje':((0,23),set(),(0,0,2)),
 'pravidelná hodinová historie':(tuple(range(0,85,12)),set(),(1,7,0)),
 'běžná pětiminutová série':((0,1,2,3),set(),(1,3,0)),
 'chybějící hodnota':((0,1,2,3,4),{2},(2,2,0)),
}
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


 for name,(offsets,nulls,target) in cases.items():
  if a.baseline and name!='výpadek 115 min':continue
  fixtures={(i,j):csvdata(i,j) for i in range(3) for j in (True,False)}
  ctx,page,traffic,ctl,err=start(390)
  page.goto(a.url,wait_until='domcontentloaded')
  expect(page.locator('#plot circle[visibility]')).to_have_count(1)
  d=page.locator('#plot path').get_attribute('d') if page.locator('#plot path').count() else ''
  actual=(d.count('M'),d.count('L'),page.locator('#plot circle:not([visibility])').count())
  print(name, actual)
  assert actual==((1,2,0) if a.baseline else target) and not err
  ctx.close()
