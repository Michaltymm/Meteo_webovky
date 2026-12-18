"""Check the real dashboard entry point; all data sources are controlled fixtures."""

import argparse
from datetime import datetime
from urllib.parse import parse_qs, urlparse
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--url', default='http://127.0.0.1:8080/')
parser.add_argument('--chromium', required=True)
parser.add_argument('--chartjs', required=True)
parser.add_argument('--width', type=int, default=390)
args = parser.parse_args()
now = datetime.fromisoformat('2026-12-17T10:00:00+01:00')
configs = ['config_praha_baterie.json', 'config_praha_okno.json', 'config_stanice3.json']
header = 'Datum,Cas,Teplota,Tlak,Vlhkost,Prirustek,Dest,Nadrz,Napeti\n'
csv_rows = [
    '17.12.2026,09:55,88,1014,63,0,0,,4.15',
    '17.12.2026,09:50,87,1014,64,0,0,,4.15',
    '17.12.2026,09:45,86,1014,65,0,0,,4.15',
]
local = urlparse(args.url).netloc

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=args.chromium,
                                 args=['--no-sandbox', '--disable-dev-shm-usage'])
    for source in ['mqtt', 'sheets', 'both']:
        context = browser.new_context(viewport={'width': args.width, 'height': 844},
                                      timezone_id='Europe/Prague', reduced_motion='reduce')
        page = context.new_page()
        page.clock.set_fixed_time(now)
        page.add_init_script('''
          window.Paho = {Client: class {
            connect(options) { queueMicrotask(() => options.onSuccess()); }
            subscribe(topic) {
              queueMicrotask(() => this.onMessageArrived({payloadString: '{"temp":19}'}));
            }
            disconnect() {}
          }};
        ''')
        page_errors = []
        page.on('pageerror', lambda error: page_errors.append(str(error)))
        active_csv = []
        reply = {'fail_full': source == 'sheets'}

        def route(r):
            u = urlparse(r.request.url)
            file = u.path.rsplit('/', 1)[-1]
            if u.netloc == local and file in configs:
                i = configs.index(file)
                r.fulfill(json={'stationIdx': i, 'name': f'Stanice {i}', 'source': source if i == 0 else 'sheets',
                                'sheetId': f'test_{i}', 'sheetName': 'Test',
                                'mqttHost': 'fixture.invalid'})
            elif u.netloc == local:
                r.continue_()
            elif file == 'chart.umd.min.js':
                r.fulfill(path=args.chartjs, content_type='application/javascript',
                          headers={'Access-Control-Allow-Origin': '*'})
            elif u.hostname == 'docs.google.com' and '/test_' in u.path:
                full = 'tq' not in parse_qs(u.query)
                if '/test_0/' in u.path:
                    active_csv.append(full)
                    if full and reply['fail_full']:
                        r.fulfill(status=503, body='Fixture unavailable',
                                  headers={'Access-Control-Allow-Origin': '*'})
                        return
                r.fulfill(body=header + '\n'.join(csv_rows if full else csv_rows[:2]),
                          content_type='text/csv', headers={'Access-Control-Allow-Origin': '*'})
            elif u.hostname == 'api.open-meteo.com':
                r.fulfill(json={'hourly': {'uv_index': [0] * 24}})
            else:
                r.abort()

        page.route('**/*', route)
        page.goto(args.url)
        if source == 'mqtt':
            page.wait_for_function('dataStatus.mqtt.phase === "connected" && store.rows[0]?.temp === 19')
            assert page.locator('#simpleTimeLabel').inner_text() == 'Poslední příjem MQTT'
        else:
            page.wait_for_function('dataStatus.sheets.phase === "ok" && store.rows[0]?.temp === 88')
        page.locator('#quickAllRows').click()
        page.wait_for_function('currentPage === "main" && document.querySelector("#dashboardTab-hist").classList.contains("active")')
        if source == 'mqtt':
            page.wait_for_timeout(250)
            assert not active_csv, f'MQTT-only history contacted the active Sheets source: {active_csv}'
            assert page.locator('#histTableBody tr td').nth(2).inner_text() == '19.0'
            assert 'příjmu MQTT' in page.locator('#historySourceStatus').inner_text()
            assert not page.locator('#partialBadge').is_visible()
            assert page.locator('#cfgRefreshSheets').get_attribute('hidden') is not None
        else:
            if source == 'sheets':
                page.wait_for_function('dataStatus.sheets.phase === "error"')
                assert page.locator('#histTableBody tr').count() == 2
                assert 'výřez' in page.locator('#historySourceStatus').inner_text()
                assert 'nepodařilo' in page.locator('#historySourceStatus').inner_text()
                reply['fail_full'] = False
                page.locator('#partialBadge').click()
            page.wait_for_function('store.fullLoaded && dataStatus.sheets.phase === "ok"')
            assert active_csv == ([False, True, True] if source == 'sheets' else [False, True]), active_csv
            assert page.locator('#histTableBody tr').count() == 3
            assert 'Celý export' in page.locator('#historySourceStatus').inner_text()
        assert not page_errors, page_errors
        print(f'{args.width} px · {source}: historie OK', flush=True)
        context.close()
    browser.close()
