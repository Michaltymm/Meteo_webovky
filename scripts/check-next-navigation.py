"""Offline browser regression for the real dashboard entry point and the advanced link."""
import argparse
import csv
from datetime import datetime, timedelta
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import expect, sync_playwright

BASE = 'https://meteo.test/Meteo_webovky/dev/'
NOW = datetime.fromisoformat('2026-12-22T10:00:00+01:00')
CONFIGS = ['config_praha_baterie.json', 'config_praha_okno.json', 'config_stanice3.json']
CSV = """Datum,Čas,T,P,H,I,R,N,V
22.12.2026,10:00:10,99,,80,,,,
22.12.2026,09:59:59,,,,,,,
22.12.2026,09:59:43,0,1001,,0,,,
21.12.2026,10:00:08,9,1011,,,,,
20.12.2026,10:00:00,8,1010,,,,,
10.12.2026,09:55:00,2,1010,,,,,
"""


def start(browser, args, width, mode='sheets', csv_body=lambda: CSV):
    context = browser.new_context(viewport={'width': width, 'height': 844}, has_touch=width < 768,
                                  timezone_id='Europe/Prague', locale='cs-CZ', service_workers='block')
    errors, reads = [], []

    def serve(route):
        url = route.request.url
        host = urlparse(url).hostname
        if route.request.method != 'GET':
            errors.append('Unexpected method ' + route.request.method)
            return route.abort()
        if host == 'docs.google.com':
            reads.append('partial' if '&tq=' in url else 'full')
            return route.fulfill(content_type='text/csv', body=csv_body(), headers={'Access-Control-Allow-Origin': '*'})
        if host == 'api.open-meteo.com':
            return route.fulfill(json={'hourly': {'uv_index': [0] * 24, 'time': []}})
        if host == 'cdn.jsdelivr.net' and url.endswith('/chart.umd.min.js'):
            return route.fulfill(path=args.chartjs, content_type='text/javascript',
                                 headers={'Access-Control-Allow-Origin': '*'})
        if url.startswith(BASE):
            name = url[len(BASE):].split('?')[0] or 'index.html'
            if name in CONFIGS:
                i = CONFIGS.index(name)
                return route.fulfill(json={'stationIdx': i, 'name': f'Stanice {i}', 'interval': 300,
                                           'source': 'mqtt' if mode == 'mqtt' else 'sheets',
                                           'sheetId': f'fixture{i}', 'sheetName': 'Tab',
                                           'mqttHost': 'fixture.invalid', 'mqttJson': 'test'})
            if (args.root / name).is_file():
                return route.fulfill(path=args.root / name)
        return route.abort()

    context.route('**/*', serve)
    page = context.new_page()
    page.set_default_timeout(5000)
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    if mode == 'blocked':
        page.add_init_script("""for (const key of ['localStorage','sessionStorage'])
            Object.defineProperty(window,key,{get(){throw new DOMException('blocked','SecurityError')}})""")
    elif mode == 'mqtt':
        page.add_init_script("""window.Paho={Client:class {
            constructor(){window.client=this;}
            connect(options){options.onSuccess();}
            subscribe(topic,options){this.topic=topic;options.onSuccess();}
            disconnect(){}
        }};
        window.message=(temp,retained)=>client.onMessageArrived({
            destinationName:client.topic, payloadString:JSON.stringify({temp}),retained
        });""")
    else:
        page.add_init_script("""if (!sessionStorage.fixtureReady) {
            localStorage.setItem('meteoActiveIdx','1');
            sessionStorage.setItem('meteoPeriod','{"period":"30d"}');
            sessionStorage.setItem('meteoDev:meteoPeriod','{"period":"custom","from":"2026-02-31","to":"2026-03-01"}');
            sessionStorage.fixtureReady='yes';
        }""")
    page.clock.install(time=NOW)
    page.goto(BASE)
    expect(page.locator('#station-name')).to_have_text('Stanice 0')
    return page, reads, errors


def selected(page, station, period):
    expect(page.locator('#stations [aria-pressed=true]')).to_have_attribute('data-station', str(station))
    expect(page.locator('#periods [aria-pressed=true]')).to_have_attribute('data-period', period)
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')


def plot_keyboard(browser, args, width):
    csv = """Datum,Čas,T,P,H,I,R,N,V
22.12.2026,09:59:45,10,,86,,,,
22.12.2026,09:54:37,0,,68,,,,
22.12.2026,09:49:32,,,49,,,,
22.12.2026,09:44:11,2,,50,,,,
17.12.2026,10:24:48,4,,76,,,,
10.12.2026,09:55:00,9,,56,,,,
"""
    p, reads, errors = start(browser, args, width, csv_body=lambda: csv)
    expect(p.locator('#primary')).to_have_text('10 °C')
    point = p.locator('#point')

    def tab_to(selector, key='Tab'):
        for _ in range(20):
            p.keyboard.press(key)
            if p.locator(selector + ':focus-visible').count():
                return
        raise AssertionError(f'{key} did not reach {selector}')

    def read(key, label):
        p.keyboard.press(key)
        expect(point).to_contain_text(label)
        # A visible DOM node can still be below the fold after tabbing to the SVG.
        expect(point).to_be_in_viewport(ratio=1, timeout=1000)
        assert p.locator('#plot').evaluate("""plot => {
            const style = getComputedStyle(plot), rect = plot.getBoundingClientRect();
            const border = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);
            return plot.matches(':focus-visible') && style.outlineStyle !== 'none' &&
                parseFloat(style.outlineWidth) > 0 && rect.top >= border && rect.bottom + border <= innerHeight;
        }""")

    tab_to('[data-period="7d"]')
    p.keyboard.press('Enter')
    tab_to('#plot')
    read('End', '9:59:45 · 10 °C')
    read('ArrowLeft', '9:54:37 · 0 °C')
    read('ArrowLeft', '9:44:11 · 2 °C')
    read('ArrowRight', '9:54:37 · 0 °C')
    tab_to('[data-metric=hum]', 'Shift+Tab')
    p.keyboard.press('Enter')
    selected(p, 0, '7d')
    expect(p.locator('[data-metric=hum]')).to_have_attribute('aria-pressed', 'true')
    expect(point).not_to_contain_text('°C')
    tab_to('#plot')
    read('Home', '10:24:48 · 76 %')
    read('End', '9:59:45 · 86 %')
    read('ArrowLeft', '9:54:37 · 68 %')
    assert reads == ['partial'] and not errors, (reads, errors)
    p.context.close()
    print(f'PASS {width}px: visible keyboard focus and readings, 7d temperature to humidity', flush=True)


def navigation(browser, args, width):
    p, reads, errors = start(browser, args, width)
    selected(p, 0, '24h')
    expect(p.locator('#development')).to_be_visible()
    expect(p.locator('#primary')).to_have_text('0 °C')
    expect(p.locator('#status')).to_contain_text('9:59:43')
    expect(p.locator('#metrics [data-metric=hum]')).to_have_count(0)
    expect(p.locator('#diagnostics')).to_contain_text('Budoucí značky mimo přehled: 1')
    expect(p.locator('#rows tr')).to_have_count(3)
    expect(p.locator('#stats')).to_contain_text('Max 9 °C')
    p.locator('#plot').press('End')
    expect(p.locator('#point')).to_contain_text('9:59:43')
    p.locator('[data-metric=rainInc]').click()
    expect(p.locator('#stats')).to_contain_text('nesčítám')
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'), 'Rain note overflows'
    p.locator('[data-metric=temp]').click()
    initial = len(reads)
    p.clock.fast_forward(16000)
    expect(p.locator('#status')).to_contain_text('10:00:10')
    expect(p.locator('#primary')).to_have_text('99 °C')
    expect(p.locator('#metrics [data-metric=hum]')).to_have_count(1)
    expect(p.locator('#stats')).to_contain_text('2 hodnot')
    expect(p.locator('#rows')).not_to_contain_text('10:00:08')
    assert len(reads) == initial
    p.locator('[data-period="7d"]').click()
    p.locator('[data-station="2"]').click()
    selected(p, 2, '7d')
    p.reload()
    selected(p, 2, '7d')
    p.locator('[data-period=custom]').click()
    p.locator('[name=start]').fill('2026-12-21')
    p.locator('[name=end]').fill('2026-12-20')
    p.locator('#dates button').click()
    assert p.locator('[name=end]').evaluate('el=>el.validity.customError')
    p.locator('[name=end]').fill('2026-12-21')
    p.locator('#dates button').click()
    expect(p.locator('#rows tr')).to_have_count(1)
    p.locator('[data-station="1"]').click()
    p.locator('[data-station="2"]').click()
    selected(p, 2, 'custom')
    expect(p.locator('#rows tr')).to_have_count(1)
    p.locator('a[href="./legacy-dashboard.html"]').click()
    expect(p.locator('#simpleStation')).to_have_value('2')
    expect(p.locator('[data-quick-period=custom]')).to_have_attribute('aria-pressed', 'true')
    expect(p.locator('#quickFrom')).to_have_value('2026-12-21')
    expect(p.locator('#quickTo')).to_have_value('2026-12-21')
    p.locator('#simpleStation').select_option('1')
    p.locator('#quickFrom').fill('2026-12-20')
    p.locator('#quickDates button').click()
    p.locator('a[href="./"]').click()
    selected(p, 1, 'custom')
    expect(p.locator('[name=start]')).to_have_value('2026-12-20')
    expect(p.locator('[name=end]')).to_have_value('2026-12-21')
    expect(p.locator('#rows tr')).to_have_count(2)
    p.locator('a[href="./legacy-dashboard.html"]').click()
    p.locator('[data-quick-period=month]').click()
    p.locator('a[href="./"]').click()
    selected(p, 1, '30d')
    expect(p.locator('#plot-range')).not_to_contain_text('nepotvrzena')
    assert 'full' in reads
    assert p.evaluate("localStorage.getItem('meteoActiveIdx')") == '1'
    assert p.evaluate("sessionStorage.getItem('meteoPeriod')") == '{"period":"30d"}'
    assert not errors, errors
    p.context.close()
    print(f'PASS {width}px: exact time, future boundary, 24h expiry, navigation, reload and custom dates', flush=True)


def mqtt(browser, args, width):
    p, reads, errors = start(browser, args, width, 'mqtt')
    p.wait_for_function("window.client?.topic==='test'")
    p.evaluate('message(99,true)')
    expect(p.locator('#status')).to_contain_text('stáří měření neznámé')
    expect(p.locator('#primary')).to_have_text('–')
    expect(p.locator('#rows tr')).to_have_count(0)
    p.evaluate('message(0,false)')
    expect(p.locator('#primary')).to_have_text('0 °C')
    expect(p.locator('#reading-kind')).to_contain_text('PŘÍJEM MQTT')
    expect(p.locator('#rows tr')).to_have_count(1)
    p.clock.fast_forward(16 * 60000)
    expect(p.locator('#status')).to_contain_text('Starší příjem MQTT')
    p.evaluate('message(98,true)')
    expect(p.locator('#status')).to_contain_text('Starší příjem MQTT')
    expect(p.locator('#primary')).to_have_text('0 °C')
    p.clock.fast_forward(24 * 3600000)
    expect(p.locator('#rows tr')).to_have_count(0)
    expect(p.locator('#plot')).to_have_attribute('aria-disabled', 'true')
    p.locator('#recent-day').click()
    expect(p.locator('#rows tr')).to_have_count(1)
    assert p.locator('#plot').evaluate('el=>el.viewBox.baseVal.height===el.clientHeight && el.clientHeight>0')
    assert not reads and not errors, (reads, errors)
    p.context.close()
    print(f'PASS {width}px: retained, silent MQTT, moving window, recovered chart height', flush=True)


def mqtt_export(browser, args, width):
    p, reads, errors = start(browser, args, width, 'mqtt')
    p.wait_for_function("window.client?.topic==='test'")
    p.clock.pause_at(NOW + timedelta(minutes=1))
    received = p.evaluate('new Date().toISOString()')
    p.evaluate('message(0,false)')  # Only temperature, no measurement timestamp.
    p.clock.fast_forward(5000)  # Distinguish receipt time from download time.
    expect(p.locator('#csv-scope')).to_contain_text('MQTT')
    expect(p.locator('#csv-scope')).to_contain_text('časem příjmu')
    with p.expect_download() as download:
        p.get_by_role('button', name='Stáhnout CSV', exact=True).click()
    with download.value.path().open(encoding='utf-8-sig', newline='') as file:
        row, = csv.DictReader(file)
    assert (row['source'], row['history'], row['time_kind']) == ('mqtt', 'session', 'received'), row
    assert (row['date'], row['time'], row['interpreted_utc'], row['temp [°C]']) == ('', '', received, '0'), row
    assert not reads and not errors, (reads, errors)
    p.context.close()
    print(f'PASS {width}px: one MQTT row received at {received}, no Sheets reads', flush=True)


def csv_recovery(browser, args, width):
    # Both CSV requests return HTTP 200 with just the header while the last
    # measurement is still young enough to normally be marked current.
    header = 'Datum,Čas,T,P,H,I,R,N,V\n'
    history = """22.12.2026,09:59:43,,,,0,,,
22.12.2026,09:00:00,8,,,,7,,
20.12.2026,10:00:00,9,,,,,,
"""
    body = header + history
    p, reads, errors = start(browser, args, width, csv_body=lambda: body)
    status = p.locator('#status')
    expect(status).to_contain_text('Aktuální')
    p.locator('[data-metric=rainInc]').click()
    p.locator('.diagnostics summary').click()
    def expect_zero():
        expect(status).to_contain_text('9:59:43')
        expect(p.locator('#primary')).to_have_text('0 mm')
        expect(p.locator('#rows td:last-child')).to_have_text(['0 mm', '–'])
        expect(p.locator('#metrics [data-metric=temp] strong')).to_have_text('–')
        expect(p.locator('#metrics [data-metric=rain] strong')).to_have_text('–')

    expect_zero()
    body = header
    p.locator('#refresh').click()
    expect(status).to_contain_text('Zdroj neodpovídá')
    expect_zero()
    expect(status).not_to_contain_text('Aktuální')

    body = header + '22.12.2026,09:59:58,,,,2,,,\n' + history
    p.locator('#refresh').click()
    expect(status).to_contain_text('9:59:58')
    expect(status).to_contain_text('Aktuální')
    expect(status).not_to_contain_text('Zdroj neodpovídá')
    expect(p.locator('#primary')).to_have_text('2 mm')
    expect(p.locator('#rows td:last-child')).to_have_text(['2 mm', '0 mm', '–'])
    assert reads == ['partial', 'partial', 'full', 'partial'], reads
    assert not errors, errors
    p.context.close()
    print(f'PASS {width}px: 0 mm, header-only CSV, recovery to 2 mm', flush=True)


def csv_retry(browser, args, width):
    # Enough history for 24 h, too little for 7 or 30 days.
    header = 'Datum,Čas,T,P,H,I,R,N,V\n'
    history = '22.12.2026,09:59:43,5,,,0,,,\n20.12.2026,10:00:00,8,,,3,,,\n'
    body = header + history
    p, reads, errors = start(browser, args, width, csv_body=lambda: body)
    status = p.locator('#status')
    expect(p.locator('#primary')).to_have_text('5 °C')
    assert reads == ['partial'], reads

    body = header
    p.locator('[data-period="7d"]').click()
    expect(status).to_contain_text('Zdroj neodpovídá')
    assert reads == ['partial', 'full'], reads

    def requests_since(offset):
        # Loading clears the error synchronously. Wait for any retry to settle.
        expect(status).to_contain_text('Zdroj neodpovídá')
        expect(p.locator('#rows td:last-child')).to_have_text(['0 mm', '3 mm'])
        return reads[offset:]

    p.locator('[data-period="30d"]').click()
    p.locator('[data-metric=rainInc]').click()
    selected(p, 0, '30d')
    browsing = requests_since(2)
    p.locator('.diagnostics summary').click()
    before = len(reads)
    p.locator('#refresh').click()
    failed_refresh = requests_since(before)

    # Successful quick refresh should enable the needed full export again.
    body = header + '22.12.2026,09:59:58,6,,,2,,,\n' + history
    before = len(reads)
    p.locator('#refresh').click()
    expect(p.locator('#full')).to_be_hidden()
    expect(status).to_contain_text('Aktuální')
    expect(p.locator('#rows td:last-child')).to_have_text(['2 mm', '0 mm', '3 mm'])
    selected(p, 0, '30d')
    phases = (browsing, failed_refresh, reads[before:])
    assert phases == ([], ['partial', 'full'], ['partial', 'full']), phases
    assert not errors, errors
    p.context.close()
    print(f'PASS {width}px: CSV requests for browsing, failed refresh, recovery: {phases}', flush=True)


def blocked(browser, args, width):
    p, _, errors = start(browser, args, width, 'blocked')
    p.locator('[data-station="2"]').click()
    p.locator('[data-period=today]').click()
    selected(p, 2, 'today')
    expect(p.locator('#primary')).to_have_text('0 °C')
    assert not errors, errors
    p.context.close()
    print(f'PASS {width}px: storage blocked', flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root', type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument('--chartjs', type=Path, required=True)
    parser.add_argument('--chromium', default='/usr/bin/chromium')
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.chromium)
        for width in (390, 1366):
            for check in (navigation, mqtt, mqtt_export, blocked, csv_recovery, csv_retry, plot_keyboard):
                check(browser, args, width)
        browser.close()
