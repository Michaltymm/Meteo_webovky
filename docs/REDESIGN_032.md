# Nový Meteoweb v0.32.0
Lokální kandidát v samostatné větvi `codex/meteo-next`. Ověřený vzdálený výchozí commit `origin/codex-dev`: `fce237c339e0179ecd6aa3a88180b1a345cc677e`. Navazuje na lokálně prověřené opravy 0.31.1–0.31.3. Nic nepublikuje ani nezapisuje do zdrojů.

- Výchozí práce: vybrat stanici → zjistit poslední měření a čas → změnit veličinu nebo období → odečíst hodnotu z grafu či tabulky. Při chybě zůstanou platná data; budoucí záznamy jsou jen v diagnostice. Den posledního měření je dostupný i pro dlouho neaktivní stanici. V grafu se nepřemosťují chybějící údaje.
- Tabulka pod grafem ukazuje zvolenou veličinu a čas včetně rozlišení MQTT příjmu. Srážkové hodnoty zůstanou v jednotkách zdroje, čítač nesčítáme a nevydáváme ho za úhrn. Stav dat obsahuje zdroj, poslední kontrolu, neplatné a shodné řádky, chybu a případný odhad UV z Open-Meteo. V tomto zobrazení nejsou informace o dostupnosti senzoru vydávané za nové měření.
- Pokročilé funkce nejsou vymazané: v patičce pod **Pokročilé nástroje a nastavení** zůstaly detailní a celé vícesloupcové tabulky/CSV nástroje, přehledy baterie, srážek a extrémů, porovnání, analytické grafy, souhrny, starší Design Lab i nastavení. Nejde o další variantu nového přehledu. Z pokročilého pohledu vede odkaz zpět.
- Prohlížeč zachovává dosavadní interpretaci českých CSV časů bez offsetu v kalendářní zóně uživatele. U podzimních duplicit bez offsetu neodvozujeme druhý fyzický okamžik. Pro UV používá nový modul epochu v UTC a samostatný čas prognózy.
- Nový výchozí přehled čte Sheets přímo z domény Google. Neposílá identifikátory ani CSV na externí záložní proxy. Nový MQTT čeká na stanici s odpovídající konfigurací. MQTT broker a skutečný UV zdroj nebyly nezávisle integračně ověřené; UV je ověřeno synteticky, MQTT mapování a režimy také.

## Reprodukce
```sh
node --test tests/*.test.js
node scripts/build-pages.js ../production . ../preview
python scripts/check-meteo-next-browser.py --root ../preview/dev --chromium /cesta/chromium --chartjs /cesta/chart.umd.min.js --out ../evidence
```
Browser test routuje statické soubory skutečné sestavy, nastaví pevný kalendářní čas a simuluje CSV a výpadky. Testuje 320/390/768/1366 px, klávesnici, odečet v grafu, dostupnost a přehled po změně stanice, obnovu zdroje i relaci měření. Nejde o fyzický Safari na iPhonu. Základní výkon před/po je měřen třemi čerstvými desktopovými relacemi Chromium přes stejné fixture.
