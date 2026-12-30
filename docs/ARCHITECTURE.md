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
| Nový přehled, graf a ovládání | [index.html](../index.html), [meteo-next-ui/app.mjs](../meteo-next-ui/app.mjs), [styl](../meteo-next-ui/style.css) | [Chromium scénáře](../scripts/check-meteo-next-browser.py), [přechod mezi přehledy a čas](../scripts/check-next-navigation.py), [výkon výřezu](../scripts/benchmark-next-window.py) |
| Nové datové zdroje, rozsahy a stav | [meteo-next-data/index.mjs](../meteo-next-data/index.mjs), [parser](../meteo-next-data/csv.mjs), [MQTT/UV](../meteo-next-data/optional.mjs) | [next-data](../tests/next-data.test.js), [next-window](../tests/next-window.test.js), [next-stream](../tests/next-stream.test.js), [příjem dat](../tests/next-receipt.test.js), [příjem v UI](../scripts/check-next-receipt.py) |
| Pokročilé pohledy, nastavení, Detail, Design Lab, starší grafy | [legacy-dashboard.html](../legacy-dashboard.html), [lab-concepts.js](../lab-concepts.js), [lab-atlas.js](../lab-atlas.js), [lab-concepts.css](../lab-concepts.css) | [station-loading](../tests/station-loading.test.js), [legacy rychlý přehled](../tests/quick-dashboard.test.js), [čas karet](../tests/overview-future.test.js), [klávesnice v Chromiu](../scripts/check-legacy-keyboard.py) |
| Lokální server, veřejná statická sada | [server.js](../server.js), [build-pages.js](../scripts/build-pages.js), [workflow](../.github/workflows/pages.yml), [postup Pages](PAGES.md) | [server](../tests/server.test.js), [pages](../tests/pages.test.js) |

[Pomocný VM modul](../tests/helpers/app.js) spouští inline JavaScript pokročilého dashboardu; nové moduly testuje next-data. Pro vizuální změnu ověř dotčený pohled v prohlížeči i na úzkém viewportu; [kontrola Design Labu](../scripts/check-design-lab-browser.py) používá Playwright/Chromium, místní Chart.js a syntetická data. Profilování používej podle [návodu a scénářů](performance/README.md), ne jako důkaz rychlosti živé sítě.
