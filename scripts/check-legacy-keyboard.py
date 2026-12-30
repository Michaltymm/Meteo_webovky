"""Offline keyboard regression for advanced tools reached through the actual home page."""
import argparse
from datetime import datetime
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[1]
BASE = 'https://meteo.test/dev/'
CONFIGS = ['config_praha_baterie.json', 'config_praha_okno.json', 'config_stanice3.json']
CSV = """Datum,Cas,Teplota,Tlak,Vlhkost,Prirustek,Dest,Nadrz,Napeti
22.12.2026,09:59:15,0,1010,55,0,0,,4.1
22.12.2026,09:54:15,2,1009,60,0,0,,4.2"""


def check(browser, chart, width):
    context = browser.new_context(viewport={'width': width, 'height': 844},
                                  has_touch=width < 768, reduced_motion='reduce',
                                  timezone_id='Europe/Prague', locale='cs-CZ')
    errors = []

    def fixture(route):
        url = route.request.url
        host, path = urlparse(url).hostname, urlparse(url).path
        if route.request.method != 'GET':
            errors.append(route.request.method)
            return route.abort()
        if host == 'docs.google.com':
            return route.fulfill(content_type='text/csv', body=CSV, headers={'Access-Control-Allow-Origin': '*'})
        if host == 'api.open-meteo.com':
            return route.fulfill(json={'hourly': {'uv_index': [0] * 24}})
        if host == 'cdn.jsdelivr.net' and path.endswith('/chart.umd.min.js'):
            return route.fulfill(content_type='text/javascript', path=chart, headers={'Access-Control-Allow-Origin': '*'})
        if url.startswith(BASE):
            item = path.removeprefix('/dev/') or 'index.html'
            if item in CONFIGS:
                idx = CONFIGS.index(item)
                return route.fulfill(json={'stationIdx': idx, 'name': f'Stanice {idx}', 'source': 'sheets',
                                           'sheetId': f'station{idx}', 'sheetName': 'Tab', 'interval': 300})
            if (ROOT / item).is_file():
                return route.fulfill(path=ROOT / item)
        return route.abort()

    context.route('**/*', fixture)
    page = context.new_page()
    page.set_default_timeout(5000)
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.clock.set_fixed_time(datetime.fromisoformat('2026-12-22T10:00:00+01:00'))
    page.goto(BASE)
    page.locator('a[href="./legacy-dashboard.html"]').press('Enter')
    page.wait_for_function('window.Chart && store.rows.length === 2')
    key = page.keyboard.press
    if width < 768:
        page.locator('#pageNavigationToggle').press('Enter')
    page.locator('a[data-page="main"]').press('Enter')
    expect(page.locator('div[onclick],span[onclick]')).to_have_count(0)

    station = page.locator('#stationMenuButton')
    gear = page.locator('#gearMenuButton')
    station.press('Space')
    expect(station).to_have_attribute('aria-expanded', 'true')
    key('Tab')
    expect(page.locator('#st0button')).to_be_focused()
    key('Escape')
    expect(station).to_be_focused()
    expect(station).to_have_attribute('aria-expanded', 'false')
    for idx in (2, 0, 1):
        key('Enter')
        for _ in range(idx + 1):
            key('Tab')
        expect(page.locator(f'#st{idx}button')).to_be_focused()
        key('Space')
        expect(station).to_be_focused()
        expect(station).to_have_accessible_name(f'Stanice Stanice {idx}')
        page.wait_for_function('store.rows.length === 2')
        expect(page.locator('.dd-item[aria-pressed=true]')).to_have_id(f'st{idx}button')
        expect(page.locator('.ov-st[aria-pressed=true]')).to_have_id(f'ovSt{idx}')
    key('Enter')
    for _ in range(4):
        key('Tab')
    expect(gear).to_be_focused()
    expect(page.locator('#ddOverlay')).to_be_hidden()
    for idx, theme in enumerate(['darkblue', 'dark', 'light']):
        key('Space')
        key('Tab')
        expect(page.locator('#gearSource')).to_be_focused()
        for _ in range(idx + 1):
            key('Tab')
        expect(page.locator(f'.theme-btn[data-theme={theme}]')).to_be_focused()
        key('Enter')
        expect(gear).to_be_focused()
        expect(gear).to_have_attribute('aria-expanded', 'false')
        expect(page.locator('.theme-btn[aria-pressed=true]')).to_have_attribute('data-theme', theme)
        assert page.evaluate('localStorage.getItem("meteoDev:meteoTheme")') == theme

    if width < 768:
        page.locator('#dashboardBars>summary').press('Enter')
    for name in ('rise', 'sun', 'uv', 'moon'):
        trigger = page.locator(f'#{name}Wrap button')
        popup = page.locator(f'#{name}Popup')
        trigger.press('Enter')
        expect(trigger).to_have_attribute('aria-expanded', 'true')
        expect(popup).to_be_visible()
        key('Escape')
        expect(popup).to_be_hidden()
        expect(trigger).to_have_attribute('aria-expanded', 'false')
        expect(trigger).to_be_focused()
        if width < 768:
            trigger.tap()
            expect(popup).to_be_visible()
            trigger.tap()
            expect(popup).to_be_hidden()
    page.locator('#ovSt2').press('Space')
    expect(page.locator('.dd-item[aria-pressed=true]')).to_have_id('st2button')
    page.wait_for_function('store.rows.length === 2')
    metrics = ['temp', 'hum', 'dew', 'pressure', 'rainInc', 'rain', 'voltage', 'absHum', 'vpd']
    for i, metric in enumerate(metrics):
        page.locator('.metric-action').nth(i).press('Enter' if i % 2 else 'Space')
        expect(page.locator('#expMetric')).to_have_value(metric)
        expect(page.locator('#tab-explorer')).to_be_focused()
    page.locator('#sensorCard-pressure').click()
    expect(page.locator('#expMetric')).to_have_value('pressure')
    for name in ('absHum', 'vpd'):
        trigger = page.locator(f'#sensorCard-{name} .info-trigger')
        # Scrolling deliberately dismisses help, so finish the scroll before activation.
        trigger.evaluate('''e => new Promise(resolve => {
            e.scrollIntoView({block:'center'});
            requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
        })''')
        if width < 768:
            trigger.tap()
        else:
            trigger.click()
        expect(page.locator('#infoPopover')).to_be_visible()
        expect(page.locator('#expMetric')).to_have_value('pressure')
        key('Escape')
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert not errors, errors
    context.close()
    print(f'PASS Chromium {browser.version} / {width}px / stations, themes, sky details, cards and help')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--chartjs', type=Path, required=True, help='Local Chart.js 4.4.0 matching SRI')
    parser.add_argument('--chromium', default='/usr/bin/chromium')
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.chromium)
        for width in (390, 1366):
            check(browser, args.chartjs, width)
        browser.close()
