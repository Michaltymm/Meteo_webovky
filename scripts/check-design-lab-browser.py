"""Exercise all Design Lab views with original station configs and fixture data."""
import argparse
import asyncio
from datetime import datetime, timedelta
import json
from pathlib import Path
from urllib.parse import parse_qs, urlparse

from playwright.async_api import async_playwright

async def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--chartjs', required=True, type=Path)
    parser.add_argument('--output', required=True, type=Path)
    parser.add_argument('--concepts', action='store_true')
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    html = Path('index.html').read_bytes()
    chart = args.chartjs.read_bytes()
    config_names = ['config_praha_baterie.json', 'config_praha_okno.json', 'config_stanice3.json']
    configs = {name: json.loads(Path(name).read_text(encoding='utf-8-sig')) for name in config_names}
    sheets = {config['sheetId']: index for index, config in enumerate(configs.values())}
    now = datetime.fromisoformat('2026-11-28T12:00:00+01:00')
    requests, errors, concept_assets = [], [], []
    csv = []
    for station in range(3):
        lines = ['Datum,Cas,Teplota,Tlak,Vlhkost,Prirustek,Dest,Nadrz,Napeti']
        for i in range(672):
            dt = now - timedelta(minutes=30*i + 5*station)
            temp = 19.4 + station * 3 - (i % 48) / 8
            hum = 63 + i % 19
            voltage = f'{4.12 - (i % 18) * .009:.3f}' if station == 0 else '0' if station == 1 else ''
            lines.append(f'{dt:%d.%m.%Y},{dt:%H:%M:%S},{temp:.2f},1015.3,{hum},{0.4 if i % 11 == 3 else 0},0,,{voltage}')
        csv.append(lines)

    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(executable_path='/usr/bin/chromium')
        page = await browser.new_page(viewport={'width':1440,'height':1000}, timezone_id='Europe/Prague', has_touch=True)
        await page.clock.set_fixed_time(now)
        page.on('pageerror', lambda e: errors.append(str(e)))

        async def serve(route):
            url = urlparse(route.request.url)
            if url.hostname == 'meteo.test' and url.path == '/dev/':
                return await route.fulfill(body=html, content_type='text/html')
            if url.hostname == 'meteo.test' and url.path in ('/dev/lab-concepts.js', '/dev/lab-concepts.css', '/dev/lab-atlas.js'):
                file = Path(url.path).name
                concept_assets.append(file)
                kind = 'application/javascript' if file.endswith('.js') else 'text/css'
                return await route.fulfill(path=file, content_type=kind)
            if 'chart.js' in url.path:
                return await route.fulfill(body=chart, content_type='application/javascript',
                                           headers={'Access-Control-Allow-Origin':'*'})
            name = url.path.rsplit('/',1)[-1]
            if name in configs:
                return await route.fulfill(json=configs[name])
            if url.hostname == 'docs.google.com':
                station = next(index for sheet,index in sheets.items() if sheet in url.path)
                query = parse_qs(url.query).get('tq',[''])[0].upper()
                size = 400 if 'LIMIT 400' in query else 6 if 'LIMIT 6' in query else 672
                requests.append([station,size])
                return await route.fulfill(body='\n'.join(csv[station][:size+1]),content_type='text/csv')
            if url.hostname == 'api.open-meteo.com':
                return await route.fulfill(json={'hourly':{'uv_index':[0]*24}})
            await route.abort()

        await page.route('**/*',serve)
        await page.goto('https://meteo.test/dev/#design-lab')
        await page.wait_for_function('store.rows.length===400 && currentPage==="lab"')
        await page.wait_for_load_state('networkidle')
        lab = page.locator('#page-lab')
        assert await lab.is_visible() and await page.locator('#page-main').is_hidden()
        assert await lab.get_attribute('data-theme') == 'light'
        assert await page.locator('#headerStationName').evaluate('node=>getComputedStyle(node).color') == 'rgb(23, 41, 67)'
        sidebar, content = await page.locator('.lab-sidebar').bounding_box(), await page.locator('.lab-content').bounding_box()
        assert sidebar['x'] + sidebar['width'] <= content['x']
        assert await page.locator('#labNavToggle').is_hidden()
        page_menu = page.locator('#pageNavigationToggle')
        page_links = page.locator('.page-link')
        assert await page_menu.is_hidden() and len(await page_links.all()) == 5
        assert all([await link.is_visible() for link in await page_links.all()])

        menu = page.locator('#labNavToggle')

        async def show_menu():
            if await menu.is_visible() and await menu.get_attribute('aria-expanded') == 'false':
                await menu.tap()

        async def choose_variant(variant):
            await show_menu()
            choice = page.locator(f'[data-lab-choice="{variant}"]')
            title = await choice.inner_text()
            await choice.click()
            assert await choice.get_attribute('aria-pressed') == 'true'
            assert await page.locator('#labTitle').inner_text() == title.strip()
            assert await menu.get_attribute('aria-expanded') == 'false'

        assert await page.locator('#labHeroTemp').inner_text() == '19,4'
        assert await page.locator('#labHeroHum').inner_text() == '63,0 %'
        assert '1 015,3 hPa' in await page.locator('#labHeroPressure').inner_text()
        assert await page.locator('#labHeroDew').inner_text() == '12,2 °C'
        assert await page.locator('#labWeatherMetrics').is_hidden()
        await page.locator('#labVariantA summary').tap()
        assert await page.locator('#labWeatherMetrics').is_visible()
        assert await page.locator('#labWeatherMetrics dd').count() == 7
        await page.locator('#labVariantA summary').tap()
        before = len(requests)
        await choose_variant('c')
        assert await page.locator('#labBentoTemp').inner_text() == '19,4'
        assert await page.locator('#labStationCards button').count() == 3
        assert (await page.locator('#labStationCards .lab-station-meta').nth(1).inner_text()).endswith('11:55')
        await choose_variant('b')
        await page.locator('#labPlot').wait_for(state='visible')
        assert '49 platných' in await page.locator('#labSeriesStatus').inner_text()
        assert 'částečná historie' in await page.locator('#labSeriesStatus').inner_text()
        assert '19,4 °C' in await page.locator('#labSeriesMax').inner_text()
        assert (await page.locator('#labSeriesMaxTime').inner_text()).endswith('12:00')
        assert (await page.locator('#labSeriesMinTime').inner_text()).endswith('12:30')
        assert '27. 11. 2026 12:00' in await page.locator('#labSeriesRange').inner_text()
        assert len(requests) == before
        await page.locator('[data-lab-days="30"]').click()
        await page.wait_for_function('store.fullLoaded && el("labSeriesStatus").textContent.includes("672 platných")')
        assert 'celý dostupný export' in await page.locator('#labSeriesStatus').inner_text()
        assert requests[before:] == [[0,672]], requests[before:]
        await page.locator('#labMetric').select_option('voltage')
        assert await page.locator('#labSeriesMax').inner_text() == '4,12 V'
        await page.locator('[data-lab-days="1"]').click()

        await choose_variant('c')
        for station, expected in [(1,'22,4'),(2,'25,4'),(0,'19,4')]:
            await page.locator('#labStationCards button').nth(station).tap()
            await page.wait_for_function('(i)=>activeIdx===i && store.rows.length===400', arg=station)
            assert await page.locator('#labBentoTemp').inner_text() == expected
            assert await page.locator('#labStationCards button').nth(station).get_attribute('aria-current') == 'true'
            voltage_tile = page.locator('#labBentoMetrics > div').filter(has_text='Napětí baterie')
            assert (await voltage_tile.locator('dd').inner_text()).startswith(['4,12','0,00','–'][station])
            if station == 2:
                await choose_variant('b')
                await page.locator('#labMetric').select_option('voltage')
                await page.wait_for_function('el("labSeriesStatus").textContent.startsWith("Pro vybrané období")')
                assert 'částečná historie' in await page.locator('#labSeriesStatus').inner_text()
                assert await page.locator('#labPlot').is_hidden()
                assert await page.locator('#labSeriesRange').is_hidden()
                await page.locator('#labMetric').select_option('temp')
                await page.wait_for_function('!el("labPlot").hidden && el("labSeriesStatus").textContent.includes("částečná historie")')
                await choose_variant('c')
        await choose_variant('b')
        await page.locator('#labMetric').select_option('temp')
        await page.locator('[data-lab-days="7"]').click()
        await page.wait_for_function('!el("labPlot").hidden && el("labSeriesStatus").textContent.includes("337 platných")')

        shots = []
        await page.locator('#labTheme').click()
        assert await lab.get_attribute('data-theme') == 'dark'
        await page.locator('#labTheme').click()
        assert await lab.get_attribute('data-theme') == 'light'
        for width,height,theme in [(1440,1000,'light'), (390,840,'light')]:
            await page.set_viewport_size({'width':width,'height':height})
            if await lab.get_attribute('data-theme') != theme:
                await show_menu()
                await page.locator('#labTheme').click()
            for variant in 'abc':
                await choose_variant(variant)
                assert await lab.get_attribute('data-variant') == variant
                for other in 'abc':
                    assert (await page.locator('#labVariant'+other.upper()).is_visible()) == (variant == other)
                await page.wait_for_timeout(180)
                assert await page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'), (variant,width)
                await page.evaluate('scrollTo(0,0)')
                shot = f'design-lab-{variant}-{width}-{theme}.png'
                await page.screenshot(path=str(args.output / shot), full_page=True, animations='disabled')
                shots.append(shot)

        await menu.press('Enter')
        assert await menu.get_attribute('aria-expanded') == 'true'
        assert await page.locator('#labSidebarPanel').is_visible()
        await page.screenshot(path=str(args.output / 'design-lab-menu-390-light.png'), full_page=False)
        shots.append('design-lab-menu-390-light.png')
        await page.locator('[data-lab-choice="a"]').press('Escape')
        assert await page.locator('#labSidebarPanel').is_hidden()
        assert await menu.evaluate('node=>document.activeElement===node')

        assert await page_menu.inner_text() == 'Design Lab'
        assert await page_links.first.is_hidden()
        assert (await page.locator('#pageNavigation').bounding_box())['height'] == 52
        await page_menu.press('Enter')
        assert await page_menu.get_attribute('aria-expanded') == 'true'
        assert all([await link.is_visible() for link in await page_links.all()])
        assert (await page.locator('#pageNavigation').bounding_box())['height'] == 52
        await page.screenshot(path=str(args.output / 'main-navigation-open-390.png'))
        await page_links.first.press('Escape')
        assert await page_links.first.is_hidden()
        assert await page_menu.evaluate('node=>document.activeElement===node')
        await page_menu.tap()
        await page.locator('.site-title').tap(position={'x':8,'y':5})
        assert await page_links.first.is_hidden()
        await page.screenshot(path=str(args.output / 'main-navigation-closed-390.png'))

        for width in (320,768):
            await page.set_viewport_size({'width':width,'height':844})
            assert await page_menu.is_visible() == (width < 768)
            assert await page_links.first.is_visible() == (width >= 768)
            for variant in 'abc':
                await choose_variant(variant)
                await page.wait_for_timeout(180)
                outside = await page.evaluate('''()=>[...document.querySelectorAll("#page-lab *")].filter(e=>e.getBoundingClientRect().right>innerWidth+1).map(e=>e.id||e.className).slice(0,10)''')
                assert await page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'), (variant,width,outside)
        await choose_variant('b')
        assert await page.evaluate('!!Chart.getChart(el("labCanvas"))')
        await page.set_viewport_size({'width':390,'height':844})
        await page_menu.tap()
        await page.locator('.page-link[data-page="modern2"]').press('Enter')
        assert await page.locator('#page-modern2').is_visible()
        assert await page_menu.inner_text() == 'Moderní přehled 2'
        assert await page_links.first.is_hidden()
        assert await page_menu.evaluate('node=>document.activeElement===node')
        assert await page.evaluate('!Chart.getChart(el("labCanvas"))')
        await page.go_back()
        assert await lab.is_visible()
        assert await page_menu.inner_text() == 'Design Lab'
        await page.go_forward()
        assert await page_menu.inner_text() == 'Moderní přehled 2'
        await page.go_back()
        assert concept_assets == []
        concept_data = None
        if args.concepts:
            await page.set_viewport_size({'width':1440,'height':1000})
            await page.wait_for_load_state('networkidle')
            before_concepts = len(requests)
            await choose_variant('x')
            pick = page.locator('#cxLayout')
            scene = page.locator('[data-cx-scene]')
            await pick.wait_for(state='visible')
            await scene.locator('.at-almanac').wait_for(state='visible')
            await pick.select_option('sky')
            await scene.locator('canvas').first.wait_for(state='visible')
            assert '#design-lab-koncepty' in page.url
            layouts = await pick.locator('option').evaluate_all('nodes=>nodes.map(n=>n.value)')
            atlas = ['almanac','clock','instruments','condensation','pairs','rainlog','coverage','bands','loupe','transect']
            assert layouts == atlas + ['sky','health','workbench','mosaic','protocol','folio','timeline','dispatch','signal','hybrid']
            assert sorted(concept_assets) == ['lab-atlas.js','lab-concepts.css','lab-concepts.js']
            assert len(requests) == before_concepts
            assert '49 záznamů' in await page.locator('#labConceptStatus').inner_text()
            assert '19,4' in await scene.locator('.cx-hero-value').inner_text()
            inspector = scene.locator('input[type="range"]').first
            before_inspect = await scene.locator('output').first.inner_text()
            await inspector.press('Home')
            assert await scene.locator('output').first.inner_text() != before_inspect
            await pick.select_option('health')
            await scene.locator('[data-cx-metric="voltage"]').click()
            assert await page.locator('#cxMetric').input_value() == 'voltage'
            await page.locator('#cxMetric').select_option('temp')
            await pick.select_option('protocol')
            assert await scene.locator('.cx-raw tbody tr').count() == 16
            await pick.select_option('timeline')
            await scene.locator('.cx-timeline-events summary').first.click()
            assert await scene.locator('.cx-timeline-events details[open] p').is_visible()
            assert len(requests) == before_concepts

            await pick.select_option('dispatch')
            for station, expected in [(1,'0,00'),(2,'–'),(0,'4,12')]:
                await scene.locator(f'[data-cx-station="{station}"]').click()
                await page.wait_for_function('(i)=>activeIdx===i && store.rows.length===400',arg=station)
                assert await scene.locator(f'[data-cx-station="{station}"]').get_attribute('aria-pressed') == 'true'
                tile = scene.locator('.cx-station').nth(station)
                assert expected in await tile.locator('dd').last.inner_text()
            await page.wait_for_load_state('networkidle')
            await pick.select_option('hybrid')
            assert '48 platných' in await scene.locator('.cx-hybrid-compare section').last.inner_text()
            before_full = len(requests)
            await page.locator('#cxPeriod').select_option('30')
            await page.wait_for_function('store.fullLoaded && el("labConceptStatus").textContent.includes("672 záznamů")')
            assert requests[before_full:] == [[0,672]], requests[before_full:]
            assert '0 platných' in await scene.locator('.cx-hybrid-compare section').last.inner_text()
            await page.locator('#cxPeriod').select_option('7')
            assert '337 záznamů' in await page.locator('#labConceptStatus').inner_text()
            range_caption = await page.evaluate("""end=>{
                const fmt = new Intl.DateTimeFormat('cs-CZ',{dateStyle:'short',timeStyle:'short'});
                return 'Období do posledního měření: '+fmt.format(end-7*86400000)+' – '+fmt.format(end);
            }""", now.timestamp()*1000)
            assert range_caption in await page.locator('#labConceptStatus').inner_text()

            await pick.select_option('almanac')
            day = scene.locator('.at-day-index button').nth(1)
            await day.click()
            assert await day.get_attribute('aria-pressed') == 'true'
            assert await scene.locator('.at-day-page .at-facts dd').last.inner_text() == '48'
            await pick.select_option('clock')
            await scene.locator('[data-at-select]').select_option('12')
            assert '12' in await scene.locator('.at-clockface b').inner_text()
            rect = await scene.locator('.at-clockface').bounding_box()
            await page.touchscreen.tap(rect['x']+rect['width']*.9,rect['y']+rect['height']*.54)
            assert await scene.locator('[data-at-select]').input_value() == '6'
            await pick.select_option('instruments')
            await scene.get_by_role('button',name='Tlak',exact=True).click()
            assert await page.locator('#cxMetric').input_value() == 'pressure'
            assert '1 015,3' in await scene.locator('.at-gauge strong').first.inner_text()
            await page.locator('#cxMetric').select_option('temp')
            await pick.select_option('condensation')
            assert '7,2' in await scene.locator('.at-figure').inner_text()
            await pick.select_option('pairs')
            await scene.locator('[data-at-select]').select_option('0')
            dot = await scene.locator('.at-scatter i').nth(3).bounding_box()
            await page.touchscreen.tap(dot['x']+dot['width']/2,dot['y']+dot['height']/2)
            assert await scene.locator('[data-at-select]').input_value() != '0'
            assert await scene.locator('.at-scatter i.selected').count() == 1
            assert '337 párů' in await scene.locator('.at-note').first.inner_text()
            await pick.select_option('rainlog')
            assert await scene.locator('.at-figure').inner_text() == '31'
            await pick.select_option('coverage')
            assert await scene.locator('.at-valid-row').count() == 7
            await scene.get_by_role('button', name='Hladina nádrže').click()
            assert await scene.locator('.at-facts dd').last.inner_text() == '337'
            await page.locator('#cxMetric').select_option('temp')
            await pick.select_option('bands')
            assert sum(int(n) for n in await scene.locator('.at-bin b').all_text_contents()) == 337
            await pick.select_option('loupe')
            await scene.locator('.at-filmstrip button').nth(1).click()
            assert '11:30' in await scene.locator('.at-receipt h4').inner_text()
            await pick.select_option('transect')
            await scene.locator('[data-cx-station="2"]').click()
            await page.wait_for_function('activeIdx===2 && store.rows.length===400')
            await pick.select_option('pairs')
            assert 'Chybí vzorek' in await scene.locator('.at-empty').inner_text()
            await page.locator('#labStation').select_option('0')
            await page.wait_for_function('activeIdx===0 && store.rows.length>0')
            await scene.locator('.at-scatter').wait_for()
            await page.wait_for_load_state('networkidle')

            concept_shots, costs = [], {name:[] for name in layouts}
            before_shots = len(requests)
            for width, height, theme in [(1440,1000,'light'), (768,960,'light'), (390,840,'dark'), (320,800,'light')]:
                await page.set_viewport_size({'width':width,'height':height})
                if width in (320,390):
                    period_width = await page.locator('#cxPeriod').evaluate('''select=>{
                        const measure = select.cloneNode(false);
                        measure.removeAttribute('id');
                        measure.append(...Array.from(select.options, option=>option.cloneNode(true)));
                        Object.assign(measure.style,{position:'absolute', visibility:'hidden',
                            width:'max-content', maxWidth:'none'});
                        select.after(measure);
                        const result = [select.getBoundingClientRect().width, measure.getBoundingClientRect().width];
                        measure.remove();
                        return result;
                    }''')
                    assert period_width[0] + 1 >= period_width[1], (width,period_width)
                if await lab.get_attribute('data-theme') != theme:
                    await show_menu()
                    await page.locator('#labTheme').click()
                    if await menu.is_visible():
                        await menu.tap()
                for name in layouts:
                    elapsed = await pick.evaluate('''(select,id)=>{
                        const start=performance.now(); select.value=id;
                        select.dispatchEvent(new Event('change',{bubbles:true}));
                        return performance.now()-start;
                    }''',name)
                    costs[name].append(round(elapsed,2))
                    assert await scene.get_attribute('data-layout') == name
                    if name in atlas:
                        assert await scene.locator('.at-surface').is_visible(), (name,width)
                        history = scene.locator('.at-history')
                        await history.locator('summary').click()
                        assert await history.locator('canvas').is_visible()
                        await history.locator('summary').click()
                    else:
                        assert await scene.locator('canvas').first.is_visible()
                    await page.evaluate('scrollTo(0,0)')
                    assert await page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'), (name,width)
                    if width in (1440,390):
                        shot = f'concept-{name}-{width}-{theme}.png'
                        await page.screenshot(path=str(args.output / shot), full_page=True, animations='disabled')
                        concept_shots.append(shot)
            assert len(requests) == before_shots
            assert len(concept_assets) == 3
            await choose_variant('a')
            assert await scene.locator('canvas').count() == 0
            await page.go_back()
            await pick.wait_for(state='visible')
            assert await scene.locator('canvas').first.is_visible()
            await page.reload()
            await page.wait_for_function('store.rows.length===400 && document.querySelector(".at-almanac")')
            assert await lab.get_attribute('data-variant') == 'x'
            assert await page_menu.inner_text() == 'Design Lab'
            await page.evaluate('resetStationStore()')
            assert '0 záznamů' in await page.locator('#labConceptStatus').inner_text()
            for name in layouts:
                await pick.select_option(name)
                assert await scene.is_visible()
                assert await scene.locator('canvas').count() == 0
            concept_data = {'screenshots':concept_shots,'layoutSwitchMs':costs,'widths':[320,390,768,1440]}
        # A fresh user session must retain 30 days when changing station
        # and upgrade only after the new station's quick rows arrive.
        retained = await browser.new_page(viewport={'width':1440,'height':1000}, timezone_id='Europe/Prague')
        await retained.clock.set_fixed_time(now)
        retained.on('pageerror', lambda e: errors.append(str(e)))
        await retained.route('**/*', serve)
        await retained.goto('https://meteo.test/dev/#design-lab')
        await retained.wait_for_function('activeIdx===0 && store.rows.length===400')
        await retained.locator('[data-lab-choice="b"]').click()
        await retained.locator('[data-lab-days="30"]').click()
        await retained.wait_for_function('store.fullLoaded && el("labSeriesStatus").textContent.includes("672 platných")')
        before_switch = len(requests)
        await retained.locator('#labStation').select_option('2')
        await retained.wait_for_function('activeIdx===2 && store.fullLoaded && el("labSeriesStatus").textContent.includes("672 platných")', timeout=8000)
        assert await retained.locator('[data-lab-days="30"]').get_attribute('aria-pressed') == 'true'
        assert [request for request in requests[before_switch:] if request[0] == 2 and request[1] > 6] == [[2,400],[2,672]]
        assert '25,4 °C' in await retained.locator('#labSeriesMax').inner_text()
        await retained.close()
        assert not errors, errors
        (args.output / 'browser.json').write_text(json.dumps({'screenshots':shots,'concepts':concept_data,'requests':requests,'pageErrors':errors},indent=2)+'\n')
        await browser.close()

if __name__ == '__main__':
    asyncio.run(main())
