"""Browser fixtures for the public entry point and the original drill-down."""
import argparse
import asyncio
from datetime import datetime, timedelta
import json
from pathlib import Path
from statistics import median
from time import perf_counter
from urllib.parse import parse_qs, urlparse
from playwright.async_api import async_playwright

FILES = ['config_praha_baterie.json','config_praha_okno.json','config_stanice3.json']
NOW = datetime.fromisoformat('2026-12-16T12:52:00+01:00')
BASE = 'https://meteo.test/dev/'

def fixture(station, count):
    lines=['Datum,Cas,Teplota,Tlak,Vlhkost,Prirustek,Dest,Nadrz,Napeti']
    for i in range(count):
        dt=NOW-timedelta(minutes=2+5*i+2*station+(1500 if i>50 else 0))
        voltage='' if station==1 else '0' if station==2 else '4.12'
        t='' if i==40 else '0' if i==0 and station==0 else f'{20+station-(i%31)/10:.2f}'
        lines.append(f'{dt:%d.%m.%Y},{dt:%H:%M:%S},{t},1014.3,61,0,0,,{voltage}')
    return lines

async def main():
    arg=argparse.ArgumentParser()
    arg.add_argument('--chromium',required=True,type=Path)
    arg.add_argument('--chartjs',required=True,type=Path)
    arg.add_argument('--output',required=True,type=Path)
    arg.add_argument('--baseline',type=Path)
    args=arg.parse_args();args.output.mkdir(parents=True,exist_ok=True)
    candidates=Path('index.html').read_bytes()
    configs={name:json.loads(Path(name).read_text(encoding='utf-8-sig')) for name in FILES}
    sheets={v['sheetId']:i for i,v in enumerate(configs.values())}
    fixtures=[fixture(i,2500 if i else 30000) for i in range(3)]
    payloads={(i,n):'\n'.join(f[:n+1]) for i,f in enumerate(fixtures) for n in (6,400,30000)}
    results={}
    async with async_playwright() as pw:
        browser=await pw.chromium.launch(executable_path=str(args.chromium),args=['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader'])
        async def open_page(width, html=candidates, path='', delay=False, future=False):
            context=await browser.new_context(viewport={'width':width,'height':920},timezone_id='Europe/Prague',has_touch=width<600)
            page=await context.new_page();await page.clock.set_fixed_time(NOW)
            errors=[];requests=[];marks={};faults={'enabled':False}
            page.on('pageerror',lambda e: errors.append(str(e)))
            async def route_request(route):
                url=urlparse(route.request.url);name=url.path.rsplit('/',1)[-1]
                if url.hostname=='meteo.test' and url.path=='/dev/':
                    return await route.fulfill(body=html,content_type='text/html')
                if name in configs:return await route.fulfill(json=configs[name])
                if name=='chart.umd.min.js':return await route.fulfill(path=args.chartjs,content_type='text/javascript',headers={'Access-Control-Allow-Origin':'*'})
                if url.hostname=='docs.google.com':
                    station=next((v for k,v in sheets.items() if k in url.path),None)
                    if station is None:return await route.abort()
                    tq=parse_qs(url.query).get('tq',[''])[0].upper()
                    size=400 if 'LIMIT 400' in tq else 6 if 'LIMIT 6' in tq else 30000
                    requests.append((station,size))
                    if faults['enabled']:return await route.fulfill(status=503,body='Unavailable',headers={'Access-Control-Allow-Origin':'*'})
                    if delay and station==1 and size==400:await asyncio.sleep(.65)
                    if station==0 and size in (400,30000):marks[size]=perf_counter()
                    body=payloads[station,size]
                    if future:
                        header,rows=body.split('\n',1)
                        later=NOW+timedelta(hours=1)
                        body=header+f'\n{later:%d.%m.%Y},{later:%H:%M:%S},99,1014.3,61,0,0,,4.12\n'+rows
                    try:return await route.fulfill(body=body,content_type='text/csv',headers={'Access-Control-Allow-Origin':'*'})
                    except Exception:
                        if not delay:raise
                if url.hostname=='api.open-meteo.com':return await route.fulfill(json={'hourly':{'uv_index':[0]*24}})
                await route.abort()
            await page.route('**/*',route_request)
            await page.goto(BASE+path)
            return context,page,errors,requests,marks,faults
        for width in [320,390,768,1366]:
            context,page,errors,requests,marks,faults=await open_page(width,delay=True)
            await page.wait_for_function('currentPage==="modern2" && store.rows.length===400 && quickState.series?.stats.count>2')
            await page.wait_for_function('document.querySelector("#quickChart").width!==300')
            visible=page.locator('#page-modern2')
            assert await visible.is_visible()
            assert await page.locator('#simpleTemp').inner_text()=='0.0'
            assert await page.locator('#simpleTime').inner_text()=='16. 12. 2026 12:50'
            assert await page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
            await page.locator('#quickChart').press('End')
            assert '0.0 °C' in await page.locator('#quickReading').inner_text()
            await page.locator('#quickChart').press('Escape')
            assert not await page.locator('#quickReading').inner_text()
            await page.locator('[data-quick-metric=voltage]').click()
            await page.locator('[data-quick-period=week]').click()
            assert await page.locator('#quickFull').is_visible()
            assert 'nepokrývá' in await page.locator('#quickCoverage').inner_text()
            io_before=len(requests)
            await page.locator('[data-quick-period=month]').press('Enter')
            await page.locator('[data-quick-period=week]').click()
            assert len(requests)==io_before
            await page.locator('#simpleStation').select_option('1')
            await page.locator('#simpleStation').select_option('2')
            await page.wait_for_function('activeIdx===2 && store.rows.length===400 && document.querySelector("#simpleVoltage").textContent==="0.00"')
            await asyncio.sleep(.75)
            assert await page.locator('#simpleStation').input_value()=='2'
            assert await page.locator('#simpleVoltage').inner_text()=='0.00'
            assert await page.locator('[data-quick-period=week]').get_attribute('aria-pressed')=='true'
            await page.locator('#simpleStation').select_option('1')
            await page.wait_for_function('activeIdx===1 && store.rows.length===400')
            assert await page.locator('[data-quick-metric=voltage]').is_hidden()
            assert 'Zobrazuji: Teplota' in await page.locator('#quickMetricNotice').inner_text()
            await page.locator('[data-quick-period=custom]').click()
            await page.locator('#quickFrom').fill('2026-12-01')
            await page.locator('#quickTo').fill('2026-12-01')
            await page.locator('#quickDates button').click()
            assert 'nejsou načtené' in await page.locator('#quickEmpty').inner_text()
            assert '23:59' in await page.locator('#quickRange').inner_text()
            await page.locator('[data-quick-period=day]').click()
            faults['enabled']=True
            await page.locator('#quickRefresh').click()
            await page.wait_for_function('dataStatus.sheets.phase==="error"')
            assert 'Chyba přenosu' in await page.locator('#simpleStatus').inner_text()
            assert await page.locator('#simpleTime').inner_text()=='16. 12. 2026 12:48'
            faults['enabled']=False
            await page.locator('#quickRefresh').click()
            await page.wait_for_function('dataStatus.sheets.phase==="ok"')
            assert await page.locator('#quickChart').is_visible()
            await page.locator('#simpleStation').select_option('0')
            await page.wait_for_function('activeIdx===0 && store.rows.length===400')
            await page.locator('[data-quick-metric=temp]').click()
            if width in (390,1366):await page.screenshot(path=args.output/f'Meteoweb-{width}.png',full_page=True)
            faults['enabled']=True
            await page.locator('#quickAllRows').click()
            await page.wait_for_function('currentPage==="main" && document.querySelector("#dashboardTab-hist").classList.contains("active")')
            await page.wait_for_function('dataStatus.sheets.phase==="error"')
            assert '12:50' in await page.locator('#histTableBody').inner_text()
            assert not errors,errors
            results[str(width)]={'all_stations':True,'fast_switch':True,'partial_and_empty':True,'refresh_error_retains_data':True,'requests':len(requests)}
            print(width,'px OK',flush=True)
            await context.close()
        context,page,errors,requests,_,_=await open_page(390,future=True)
        await page.wait_for_function('dataStatus.sheets.phase==="ok" && quickState.series?.stats.count>2')
        assert 'budoucnosti' in await page.locator('#simpleStatus').inner_text()
        assert await page.locator('#simpleTime').inner_text()=='16. 12. 2026 12:50'
        assert await page.locator('#simpleTemp').inner_text()=='0.0'
        assert await page.evaluate('quickState.series.range.to')==int((NOW-timedelta(minutes=2)).timestamp()*1000)
        requests_before=len(requests)
        for period in ('today','custom'):
            await page.locator(f'[data-quick-period={period}]').click()
            assert '23:59' in await page.locator('#quickRange').inner_text()
            assert 'budoucnosti' in await page.locator('#quickCoverage').inner_text()
            assert await page.evaluate('quickState.series.stats.max') < 99
            assert '99.0' not in await page.locator('#quickRows').inner_text()
            await page.locator('#quickChart').press('End')
            assert '99.0' not in await page.locator('#quickReading').inner_text()
        assert await page.evaluate('store.rows[0].temp')==99
        assert len(requests)==requests_before and not errors,(requests,errors)
        results['future_timestamp']={'excluded_from_chart_summary_table':True,'original_retained':True,'no_new_requests':True}
        await page.evaluate('window.scrollTo(0,0)')
        await page.screenshot(path=args.output/'Meteoweb-budouci-cas-390.png',full_page=True)
        await context.close()
        print('Future timestamp 390 px OK',flush=True)
        if args.baseline:
            performance={}
            for name,html,route in [('before',args.baseline.read_bytes(),'#prehled'),('after',candidates,'')]:
                samples=[]
                for _ in range(3):
                    context,page,errors,requests,marks,_=await open_page(1366,html,path=route)
                    await page.wait_for_function('store.rows.length===400')
                    if name=='before':
                        await page.locator('#chart24h').scroll_into_view_if_needed()
                        await page.wait_for_function('chart24!==null')
                    else:await page.wait_for_function('quickState.series?.stats.count>0 && document.querySelector("#quickChart").width!==300')
                    first=(perf_counter()-marks[400])*1000
                    await page.evaluate('fetchSheets(true)')
                    await page.wait_for_function('store.fullLoaded && store.rows.length===30000')
                    full=(perf_counter()-marks[30000])*1000
                    if name=='before':
                        await page.evaluate('selectDashboardTab("explorer");setExpRange("24h")')
                        await page.wait_for_function('chartExplorer!==null')
                    durations=[];before=len(requests)
                    for i in range(5):
                        start=perf_counter()
                        if name=='before':
                            await page.evaluate('(i)=>setExpRange(i%2?"24h":"30d")',i)
                        else:
                            await page.evaluate("""(i)=>document.querySelector(i%2?'[data-quick-period="day"]':'[data-quick-period="month"]').click()""",i)
                        await page.evaluate('()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
                        durations.append((perf_counter()-start)*1000)
                    samples.append({'first_chart_ms':first,'processing_30000_ms':full,'filter_to_paint_ms':median(durations),'sheets_requests':len(requests),'filter_requests':len(requests)-before})
                    assert not errors,errors
                    await context.close()
                performance[name]={k:round(median([s[k] for s in samples]),2) for k in samples[0]}
            results['performance']=performance
            print(performance,flush=True)
        await browser.close()
    (args.output/'checks.json').write_text(json.dumps(results,indent=2))
if __name__=='__main__':asyncio.run(main())
