"""A5 offline benchmark of metric changes and optional V8 heap usage.

Run with Python, Playwright and Chromium from the repository root:
python3 scripts/benchmark-next-window.py --heap --output heap.json
Use --root to compare checkouts with the same script. Add --smoke for a short
functional check only. Heap samples measure V8 usedSize after explicit GC,
excluding peak allocations during parsing and total browser process memory.
"""
import argparse
import hashlib
import json
import platform
import statistics
from datetime import datetime, timedelta
from importlib.metadata import version
from pathlib import Path
from playwright.sync_api import expect, sync_playwright


ORIGIN = "https://meteo.test/dev/"
CONFIGS = ["config_praha_baterie.json", "config_praha_okno.json", "config_stanice3.json"]
NOW = datetime.fromisoformat("2026-12-17T14:00:00+01:00")
CPU = 4
VIEWPORT = {"width": 390, "height": 844}
TIMEZONE = "Europe/Prague"
LOCALE = "cs-CZ"
WINDOWS = (("24h", 288), ("30d", 8640))


def fixture(size):
    # In Prague neither measured window crosses DST. Both contain complete
    # nine-sample cycles, with known min, max and mean, including real zeroes.
    lines = ["Datum,Čas,T,P,H,I,R,N,V"]
    for i in range(size):
        stamp = NOW - timedelta(minutes=2 + 5 * i)
        lines.append(f"{stamp:%d.%m.%Y,%H:%M},{i % 9 - 4},1000,{50 + i % 9},0,,,")
    return "\n".join(lines[:401]), "\n".join(lines)


def retained_bytes(page, session):
    # Let the browser finish painting the new DOM. V8 usedSize after explicit
    # GC is neither peak allocation during parsing nor total process memory.
    page.evaluate("() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))")
    session.send("HeapProfiler.collectGarbage")
    return session.send("Runtime.getHeapUsage")["usedSize"]


def measure(browser, root, size, profile_heap):
    quick, full = fixture(size)
    requests, errors = [], []

    def respond(route):
        url = route.request.url
        if route.request.method != "GET":
            errors.append("Unexpected non-GET request")
            return route.abort()
        if url.startswith("https://docs.google.com/spreadsheets/d/fixture0/"):
            partial = "&tq=" in url
            requests.append("quick" if partial else "full")
            return route.fulfill(body=quick if partial else full, content_type="text/csv",
                                 headers={"Access-Control-Allow-Origin": "*"})
        if url.startswith("https://api.open-meteo.com/"):
            return route.fulfill(json={"hourly": {"time": [], "uv_index": []}})
        if not url.startswith(ORIGIN):
            return route.abort()
        name = url[len(ORIGIN):].split("?")[0] or "index.html"
        if name in CONFIGS:
            i = CONFIGS.index(name)
            return route.fulfill(json={"stationIdx": i, "source": "sheets", "interval": 300,
                                       "sheetId": f"fixture{i}", "sheetName": "Tab"})
        file = root / name
        types = {".html": "text/html", ".mjs": "text/javascript", ".css": "text/css"}
        if file.suffix not in types or not file.is_file():
            return route.abort()
        return route.fulfill(body=file.read_bytes(), content_type=types[file.suffix])

    context = browser.new_context(viewport=VIEWPORT, timezone_id=TIMEZONE,
                                  locale=LOCALE, has_touch=True, service_workers="block")
    context.route("**/*", respond)
    page = context.new_page()
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.clock.set_fixed_time(NOW)
    page.goto(ORIGIN)
    expect(page.locator("#plot path")).to_have_count(1)
    session = context.new_cdp_session(page)
    heap = {}
    if profile_heap:
        heap["quick_24h_temp"] = retained_bytes(page, session)
    page.locator(".diagnostics summary").click()
    page.locator("#full").click()
    expect(page.locator("#full")).to_be_hidden(timeout=90000)
    if profile_heap:
        heap["full_24h_temp"] = retained_bytes(page, session)
    session.send("Emulation.setCPUThrottlingRate", {"rate": CPU})
    result = {"rows": size, "version": page.locator("#appVersion").text_content(),
              "csv_sha256": hashlib.sha256(full.encode("utf-8")).hexdigest()}
    for period, count in WINDOWS:
        page.locator(f'[data-period="{period}"]').click()
        # Two warmups, then five alternating changes. Exclude the browser
        # round trip, assertion time, loading, parsing and subsequent paint.
        times = page.evaluate(r"""count => {
            const samples = [];
            for (let i = 0; i < 7; ++i) {
                const metric = i % 2 ? 'temp' : 'hum';
                const button = document.querySelector('[data-metric="' + metric + '"]');
                if (button.ariaPressed !== 'false') throw Error('Not a metric change');
                const start = performance.now();
                button.click();
                const elapsed = performance.now() - start;
                if (i >= 2) samples.push(elapsed);
                const stats = [...document.querySelectorAll('#stats span')]
                    .map(el => el.textContent.replace(/\s/g, ''));
                const expected = metric === 'temp'
                    ? ['Min-4°C','Max4°C','Průměr0°C'] : ['Min50%','Max58%','Průměr54%'];
                expected.push(count + 'hodnot');
                if (button.ariaPressed !== 'true' || stats.join() !== expected.join())
                    throw Error('Incorrect selection or statistics: ' + stats);
            }
            return samples;
        }""", count)
        result[period] = {"samples_ms": [round(t, 2) for t in times],
                          "median_ms": round(statistics.median(times), 2), "values": count}
        if profile_heap:
            heap[f"full_{period}_hum"] = retained_bytes(page, session)
        page.locator('[data-metric="temp"]').click()
    assert requests == ["quick", "full"], requests
    if profile_heap:
        session.send("Emulation.setCPUThrottlingRate", {"rate": 1})
        heap["full_30d_temp"] = retained_bytes(page, session)
        summary = page.locator("#stats").inner_text()
        with page.expect_response(lambda r: r.url.startswith("https://docs.google.com/")):
            page.locator("#refresh").click()
        expect(page.locator("#status")).not_to_contain_text("Obnovuji", timeout=90000)
        expect(page.locator("#status")).not_to_contain_text("Zdroj neodpovídá")
        assert page.locator("#stats").inner_text() == summary
        assert requests == ["quick", "full", "full"], requests
        heap["refreshed_30d_temp"] = retained_bytes(page, session)
        result["retained_js_bytes"] = heap
    result["sheets_requests"] = requests
    assert not errors, errors
    context.close()
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument("--chromium", default="/usr/bin/chromium")
    parser.add_argument("--heap", action="store_true", help="Measure V8 used bytes after GC and one full refresh")
    parser.add_argument("--smoke", action="store_true", help="Check both windows with only 30 days of synthetic data")
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.chromium)
        report = {
            "mode": "smoke" if args.smoke else "benchmark",
            "source": "synthetic CSV, 5-minute interval, 400-row preview",
            "os": platform.system(), "architecture": platform.machine(),
            "python": platform.python_version(), "playwright": version("playwright"),
            "chromium": browser.version, "viewport": VIEWPORT, "has_touch": True,
            "timezone": TIMEZONE, "locale": LOCALE, "fixed_time": NOW.isoformat(),
            "cpu_rate": CPU, "cpu_scope": "metric changes and humidity samples only",
            "timing": "synchronous click, 2 warmups, 5 samples per window",
            "heap": "Runtime.getHeapUsage.usedSize in bytes after GC" if args.heap else None,
            "results": [],
        }
        sizes = (max(count for _, count in WINDOWS),) if args.smoke else (60000, 250000)
        for size in sizes:
            data = measure(browser, args.root, size, args.heap)
            report["results"].append(data)
            args.output.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
            print(data, flush=True)
        browser.close()
