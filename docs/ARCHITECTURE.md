# Architektura a ověření

Mapa vývojové větve. Produkce může obsahovat jednodušší verzi; ověř soubory v cílové větvi. Node ani GitHub Pages měření nepřepočítávají: zpracování je ve frontendovém JavaScriptu.

```mermaid
flowchart LR
  Config["Konfigurace stanice"] --> Inputs["Sheets CSV / volitelné MQTT"]
  Inputs --> Parse["Validace a převod měření"]
  Parse --> Rows["store.rows: nejnovější první"]
  Rows --> Stats["Cache a agregace"]
  Rows --> Views["Aktivní pohled"]
  Stats --> Views
  UV["Open-Meteo: UV"] --> Views
```

| Co měním | Začni zde | Cílené ověření (`node --test` + soubory) |
| --- | --- | --- |
| Načtení a konfigurace stanic | [index.html](../index.html): `loadStationConfig`, `loadSheets`, `parseAndStore`; [model konfigurace](../config.json) | [station-loading](../tests/station-loading.test.js), [csv-validation](../tests/csv-validation.test.js) |
| Ukládání, čas a souhrny | [index.html](../index.html): `store.rows`, `parseCSDateTime`, `invalidateDerivedData`; [čas a kalendář](CAS_A_KALENDAR.md) | [calendar-days](../tests/calendar-days.test.js), [shared-aggregates](../tests/shared-aggregates.test.js), [data-status](../tests/data-status.test.js) |
| Volitelné MQTT | [index.html](../index.html): `connectMQTT`; [diagnostika](MQTT_DIAGNOSTIKA.md) | [mqtt-diagnostics](../tests/mqtt-diagnostics.test.js) |
| Výchozí Přehled počasí | [index.html](../index.html): `renderSimpleOverview`, `quickBounds`, `quickSeries`, `paintQuickChart` | [quick-dashboard](../tests/quick-dashboard.test.js), [prohlížeč](../scripts/check-quick-dashboard.py) |
| Navigace a Design Lab | [index.html](../index.html), [lab-concepts.js](../lab-concepts.js), [lab-atlas.js](../lab-atlas.js), [lab-concepts.css](../lab-concepts.css) | [page-navigation](../tests/page-navigation.test.js), [lab-history](../tests/lab-history.test.js), [lab-concepts](../tests/lab-concepts.test.js) |
| Lokální server a statická publikace | [server.js](../server.js), [build-pages.js](../scripts/build-pages.js), [workflow](../.github/workflows/pages.yml), [postup Pages](PAGES.md) | [server](../tests/server.test.js), [pages](../tests/pages.test.js) |

[Pomocný VM modul](../tests/helpers/app.js) spouští skutečný inline JavaScript. Pro vizuální změnu ověř dotčený pohled v prohlížeči i na úzkém viewportu; [kontrola Design Labu](../scripts/check-design-lab-browser.py) používá Playwright/Chromium, místní Chart.js a syntetická data. Profilování používej podle [návodu a scénářů](performance/README.md), ne jako důkaz rychlosti živé sítě.
