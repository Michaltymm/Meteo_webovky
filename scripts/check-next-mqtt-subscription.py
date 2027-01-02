"""Offline Chromium: broker connection is not a successful topic subscription."""
import argparse
from datetime import datetime
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
p=argparse.ArgumentParser()
p.add_argument('--root',type=Path,default=Path(__file__).resolve().parents[1])
p.add_argument('--chromium',required=True)
a=p.parse_args()
base='https://meteo.test/dev/'
def scenario(browser,width):
    context=browser.new_context(viewport={'width':width,'height':844},timezone_id='Europe/Prague')
    page=context.new_page()
    page.clock.install(time=datetime.fromisoformat('2027-01-02T03:00:00+01:00'))
    errors=[]; reads=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    def route(r):
        u=r.request.url
        if 'docs.google.com' in u:
            reads.append(u); return r.abort()
        if 'config_praha_' in u or 'config_stanice3.json' in u:
            i=0 if 'baterie' in u else 1 if 'okno' in u else 2
            return r.fulfill(json={'stationIdx':i,'name':f'Stanice {i}','source':'mqtt','interval':300,'mqttHost':'fixture.invalid','mqttPort':8884,'mqttJson':f'topic{i}'})
        if 'open-meteo.com' in u:return r.fulfill(json={'hourly':{'time':[],'uv_index':[]}})
        if u.startswith(base):
            f=a.root/(u[len(base):].split('?',1)[0] or 'index.html')
            if f.is_file():return r.fulfill(body=f.read_bytes(),content_type={'.html':'text/html','.mjs':'text/javascript','.css':'text/css'}.get(f.suffix,'text/plain'))
        return r.abort()
    context.route('**/*',route)
    page.add_init_script("""window.clients=[]; window.Paho={Client:class {
      constructor(){clients.push(this);}
      connect(o){o.onSuccess();}
      subscribe(topic,o){this.topic=topic;this.options=o;}
      disconnect(){this.disconnected=true;}
    }};""")
    try:
        page.goto(base)
        page.wait_for_function('clients.length===1 && clients[0].topic==="topic0"')
        page.locator('.diagnostics summary').click()
        status=page.locator('#optional-status')
        pending=status.inner_text()
        page.evaluate('clients[0].options?.onFailure?.({errorCode:128,errorMessage:"denied"})')
        failure=status.inner_text()
        print(f'{width}px pending={pending!r}, denied={failure!r}',flush=True)
        assert 'připojeno.' not in pending and 'odběr' in pending,pending
        expect(status).to_contain_text('MQTT: odběr tématu selhal')
        expect(page.locator('#primary')).to_have_text('–')
        assert page.evaluate('clients[0].disconnected===true')
        page.locator('#refresh').click()
        page.wait_for_function('clients.length===2 && clients[1].topic==="topic0"')
        page.evaluate('clients[1].options.onSuccess()')
        expect(status).to_contain_text('MQTT připojeno')
        page.evaluate("""clients[1].onMessageArrived({destinationName:'topic0',payloadString:'{"temp":0}',retained:false})""")
        expect(page.locator('#primary')).to_have_text('0 °C')
        page.locator('[data-station="1"]').click()
        page.wait_for_function('clients.length===3 && clients[2].topic==="topic1"')
        page.evaluate('clients[1].options.onFailure()')
        expect(status).to_contain_text('odběr')
        page.evaluate('clients[2].options.onSuccess()')
        expect(status).to_contain_text('MQTT připojeno')
        expect(page.locator('#primary')).to_have_text('–')
        assert not errors and not reads,(errors,reads)
        print(f'{width}px PASS: pending SUBACK, denial, manual retry, zero measurement, obsolete callback isolated',flush=True)
    finally:context.close()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=a.chromium,args=['--no-sandbox'])
    failed=False
    for width in [390,1366]:
        try:scenario(browser,width)
        except AssertionError as e: print(f'{width}px FAIL: {e}',flush=True);failed=True
    browser.close()
    if failed:raise SystemExit(1)
