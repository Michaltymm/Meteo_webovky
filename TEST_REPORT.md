# Ověření místního kandidáta Meteowebu

Výchozí vývojová větev `origin/codex-dev` má SHA `749daca9e9584874840a6b7499e07f10127a04a1`. Výsledky a otevřené otázky podle ID shrnuje [hlavní audit](PROJECT_AUDIT.md).

## 2. 1. 2027 · v0.34.14 — potvrzení MQTT odběru (METEO-050)

Přesný základ: `277bf6b54d902bc16c1e371e9e8e316670249bee` (0.34.13). Offline mock Paho: CONNECT uspěje, SUBSCRIBE selže. Původní stav „MQTT připojeno“ je nepravdivý i po odmítnutí. Kandidát hlásí čekání, po odmítnutí ukončí klienta a zobrazí chybu; ruční obnova po SUBACK zobrazí připojení a následnou platnou hodnotu 0 °C. Pozdní callback staré stanice neovlivní novou. [Paho API](https://eclipse.dev/paho/files/jsdoc/Paho.MQTT.Client.html#subscribe) potvrzuje asynchronní onSuccess/onFailure a časový limit.

- [Chromium](scripts/check-next-mqtt-subscription.py) 390/1366 px: 0/2 → 2/2; žádný dotaz do Sheets a žádný skutečný broker.
- [Node](tests/next-window.test.js) 7/8 → 8/8; ověřen desetisekundový timeout konfiguračního callbacku a pozdní potvrzení po chybě či ztrátě spojení. Celá sada 605/605 v TZ Europe/Prague včetně Pages 7/7.
- Předchozí scénáře a navigace zachovány; offline mock, nikoli fyzické zařízení, živá síť, Safari či potvrzení serverového času. Bez nasazení nebo změn historických měření.

## 2. 1. 2027 · v0.34.13 — neplatný vlastní rozsah analytiky (METEO-010)

Přesný základ: pracovní větev `joe/meteo-0.34.2-20270101` na `4527a827df7794474694f80dd70ddfe4d91a79ed`. Po platném výběru 2. 1. obsahují syntetické řádky 0 a 42 °C. Po aplikaci obrácených dat 3. 1.–2. 1. se původně odstraní grafická data, nikoli statistika, základní rozsah či aktivní PNG. Reset přiblížení a přepnutí společného výřezu vrátí neplatnou původní historii, včetně poznámky max 42 °C, bez výstrahy. Kandidát ruší základní/společný/individuální rozsah, související stav přiblížení, skryje všechny staré grafy, vyčistí statistiky a deaktivuje PNG (také při přímém volání bez platného rozsahu). Oprava data na 1. 1. obnoví skutečnou hodnotu 8 °C a platný stažený PNG; nezměněné surové řádky [42,0,8,7].

- [Chromium kontrola](scripts/check-analytics-invalid-range.py) s 390/1366 px, Chromium 158.0.8127.0 a Chart.js 4.4.0: **0/2 před → 2/2 po**, ověřená hlavička PNG před neplatným vstupem a po opravě, devět deaktivovaných výstupů, reset a synchronizace bez obnovení starého rozsahu.
- [Cílený Node](tests/analytics-cooperative.test.js) 13/14→14/14; celá sada 604/604 v Europe/Prague včetně Pages 7/7. Předchozí Chromium scénáře 25/25, navigace 14/14; lokální staging 2/2 cílené, 5 produkčních a 14 vývojových souborů bajtově shodných.
- Offline syntetická data, nikoli živý zdroj, Safari či potvrzení časového kontraktu. Bez nasazení nebo změn historických měření.

## 2. 1. 2027 · v0.34.12 — budoucí kotva pokročilých grafů (METEO-009/010)

Základ pracovní větev `joe/meteo-0.34.2-20270101` na `b25dfcf07400cf385aa003b3a21f22dfac5ce737`. Při aktuálním čase 02:00 syntetický CSV zdroj obsahuje budoucí 23:55 (42 °C), 01:55 (0 °C), včerejší 02:01 (8 °C) a starší 7 °C. Původní pokročilý graf 24 h zobrazí 0 a 42, maximum 42 °C. Kandidát zobrazuje 8 a 0, maximum 8 °C a zachovává surové řádky [42,0,8,7]. Všechny předvolby mají způsobilou kotvu, u zcela budoucí stanice jsou prázdné, stará stanice si ponechá svůj poslední způsobilý čas. Vlastní období zůstává zdrojový kalendářní výběr s explicitním varováním.

- [Chromium kontrola](scripts/check-analytics-future-anchor.py), 390/1366 px, Chromium 158.0.8127.0 a skutečný SRI Chart.js 4.4.0: **0/2 před → 2/2 po**, přechod z nového přehledu do pokročilého a vykreslení skutečných datasetů Chart.js v UI.
- [Cílené Node testy](tests/analytics-data.test.js): 22/23 → 23/23, celá sada 603/603 v Europe/Prague včetně Pages 7/7.
- 23/23 předchozích Chromium scénářů + 14/14 navigace mezi oběma přehledy; 2/2 cílené i nad lokálním stagingem. Pages 5 produkčních +14 vývojových souborů bajtově shodných se zdroji.
- Offline syntetická data, ne živé měření, správnost serverového časového pásma, Safari ani fyzický broker. Bez nasazení a změn historických měření.

## 2. 1. 2027 · v0.34.11 — inkluzivní hranice rychlé historie (METEO-009/010)

Přesný základ: pracovní větev `joe/meteo-0.34.2-20270101` na `4d47028ed408339b3b3c5cfad95664eeea50ad81` (0.34.10). Simulovaný zdroj vrací posledních 400 z 401 záznamů, 399 novějších a dva odlišné se shodným časem přesně na začátku období 24 h. Původní rychlé načtení pošle jen první hraniční hodnotu (0 °C), nevyžádá celý export (`oldestSheetAt > start`), v grafu/statistikách i CSV chybí druhá (42 °C). Nová podmínka `>=` vyžádá plnou historii i při rovnosti. Test přezkoumá 401 hodnot, maximum 42 °C, oba záznamy v CSV včetně validní nuly, úplnost exportu a přesný počet dotazů. Sesterské stanice mají rychlý výřez striktně před hranicí (bez nového dotazu; 399 hodnot) a za hranicí (stávající automatické plné načtení; 401 hodnot). Parser, statistické výpočty, CSV formát i historické údaje se nemění. Konzervativní úplné načtení při přesné rovnosti je záměrné; rychlý výřez nedokazuje, že na hranici nechybí další záznam.

- [Chromium kontrola](scripts/check-next-inclusive-history.py), 390/1366 px, Chromium 158.0.8127.0: **0/2 před → 2/2 po**, shodné 2/2 i nad lokálním stagingem. Skutečné stažení CSV v prohlížeči a kontrola syntetického výsledku, nikoli odhad z DOM.
- Celá sada Node v Europe/Prague 602/602 včetně Pages 7/7; lokální staging s main 2405c5d má 5 produkčních a 14 vývojových souborů bajtově shodných se zdroji. Předchozí Chromium scénáře 21/21 PASS (příjem i 320 px).
- Syntetická data, hodiny a síť, ne skutečná měření či živý Google Sheets/MQTT, Safari neověřen. Bez push/deploy a bez změn historie.

## 2. 1. 2027 · v0.34.10 — fokus při změně dostupnosti veličin (METEO-010)

Přesný základ: pracovní větev `joe/meteo-0.34.2-20270101` na `07829678167ec1650a51823f05ed0b7e56e52bc9` (0.34.9). Na zobrazené teplotě uživatel drží klávesnicový fokus. O 15 sekund později, bez dotazu do zdroje, zpřístupní hodiny dříve stažený záznam tlaku; výměna skupiny tlačítek původně přesune fokus mimo ni. Výběr teploty přitom zůstává stejný. Nově se při výměně skupiny obnoví pouze fokus původně drženého tlačítka; pokud veličina zmizela, přejde na skutečně vybranou náhradní nebo na aktivní období při prázdné skupině. Změny stavu v jiných ovladačích bez přesunu fokusu. Dostupnost veličin, grafové hodnoty, historie, časový kontrakt a CSV se nemění.

- [Chromium kontrola](scripts/check-next-metric-focus.py), 390/1366 px, Chromium 158.0.8127.0: **0/2 před → 2/2 po**, přidání veličiny posunem hodin bez dalšího dotazu, klávesy Tab/Enter, změna dostupnosti po automatické obnově, náhradní výběr při odstranění veličiny, prázdná skupina a zachování cizího fokusu. U kandidáta 4 očekávané požadavky celkem. Stejné 2/2 nad lokálním stagingem Pages.
- Celá sada Node v Europe/Prague 602/602 včetně Pages 7/7; předchozí Chromium scénáře 19/19 PASS (příjem i 320 px). Lokální staging má 5 produkčních a 14 vývojových souborů bajtově shodných se zdroji.
- Syntetická data a hodiny, ne hardware, živý zdroj, čtečka obrazovky nebo Safari. Bez push/deploy a změn historických měření.

## 2. 1. 2027 · v0.34.9 — zrušená obnova a návrat ke stanici (METEO-004/009)

Přesný základ: pracovní větev `joe/meteo-0.34.2-20270101` na `7aad89585c2d1dc3045d8c3bdbd378d486fe72c4` (0.34.8). Po úspěšném prvním načtení stanice (1 °C) uživatel spustí obnovu a přepne stanici, než se vrátí odpověď. Přepnutí požadavek zruší a původní `checkedAt` stále splňuje 120s TTL; další návrat nevyvolá kontrolu a zobrazí 1 °C, i když zdroj již obsahuje 9 °C. Stejná závada nastává při zrušení pokusu o zotavení po předchozí chybě. Příznak `retryOnReturn` nově zůstává aktivní od zahájení pokusu až k jeho úspěšnému dokončení. Při návratu ke stanici s přerušeným požadavkem se zdroj jednou znovu načte. Čas poslední úspěšné kontroly a čas přijatých dat se zrušením nemění; zdravá cache nadále nezpůsobuje další dotaz. Data, časový kontrakt a CSV formát se nemění.

- [Cílené Node testy](tests/next-return-recovery.test.js): **1/3 před → 3/3 po**, včetně zrušeného pokusu po předchozí chybě, izolace stanic, dokončené cache, příjmu a přesného počtu dotazů.
- [Chromium kontrola](scripts/check-next-interrupted-refresh.py), 390/1366 px, Chromium 158.0.8127.0: **0/2 před → 2/2 po**, skutečné ovládání obnovy a přepnutí stanice během požadavku. Původní browser scénáře 17/17 PASS (příjem i 320 px).
- Celá sada Node v Europe/Prague 602/602 včetně Pages 7/7; lokální staging s main 2405c5d má 5 produkčních a 14 vývojových souborů bajtově shodných se zdroji. Syntetická síť a hodiny, ne hardware/živý příjem nebo Safari. Bez push/deploy a bez změn historie.

## 1.–2. 1. 2027 · v0.34.8 — poslední den platné veličiny (METEO-010/009)

Přesný základ: pracovní větev `joe/meteo-0.34.2-20270101` na `1ef3a69c4c42196e029cd7e69ec8cf39fb13300b` (0.34.7). Poslední řádek 1. 1. obsahuje srážky a napětí, ale teplota, tlak a vlhkost chybějí. Původní graf teploty v období 24 h je právem prázdný, ale jeho tlačítko skočí na 1. 1. a graf zůstane prázdný, přestože poslední platná teplota (0 °C) je 30. 12. Po opravě se z již prováděného průchodu daty vybírá nejnovější platný záznam každé veličiny zvlášť. Skok teploty, tlaku a vlhkosti vede na správný dostupný den; budoucí hodnoty se nezohledňují. Prázdné údaje i platné nuly se nadále rozlišují, CSV pro 24 h zachovává srážky a baterii s prázdnými C–E.

- [Cílené Node testy](tests/next-window.test.js) a [CSV](tests/next-export.test.js): **10/11 před → 11/11 po**. Nový test ověřuje mapu posledních platných hodnot pro jednotlivé veličiny a vyloučení budoucího řádku.
- [Chromium kontrola](scripts/check-next-partial-reading.py), 390/1366 px, Chromium 158.0.8127.0: **0/2 před → 2/2 po**, skutečné stažení CSV, nulová teplota/vlhkost, samostatné cílové dny, částečný a budoucí řádek. Předchozí scénáře 15/15 PASS.
- Existující fixture testu stránkování v `tests/overview-render.test.js` selhal na čistém základu i kandidátovi v Praze okolo 23:55: při odpočtu 24h přes změnu letního času vzniklo pouze 120 ze 121 očekávaných místních dnů. UTC před 10/10; pražský základ 9/10. Výhradně testovací data nyní používají různé místní dny v poledne (oba časové režimy 10/10); výpočty aplikace se nemění.
- Celá sada Node v Europe/Prague 600/600 (Pages 7/7); lokální staging s main 2405c5d má 5 produkčních a 14 vývojových souborů shodných se zdroji. Syntetické CSV, ne hardware/živý příjem nebo Safari. Bez push/deploy a změn historie.

## 1. 1. 2027 · v0.34.7 — obnovení stanice po chybě během platnosti mezipaměti (METEO-004/009)

Základ: pracovní větev `joe/meteo-0.34.2-20270101` na `1320af8b801adbdfefde480b9918b8e428e111b7` (0.34.6). Po úspěšném prvním načtení stanice (1 °C), následné selhané ruční obnově, přepnutí na druhou stanici a návratu do první stanice během 120s TTL bylo zobrazeno stále 1 °C a hlášení nedostupného zdroje, i když se zdroj zotavil a měl 9 °C. Nově je cache použitelná bez dotazu pouze pokud nemá pozdější chybu; návrat po selhání znovu načte zdroj, zachová poslední platná data při dalším selhání a při úspěchu přepočte stav a čas příjmu. Zdravé stanice se dál vracejí bez duplicitních požadavků.

- [Cílený Node test](tests/next-return-recovery.test.js) **0/1 před → 1/1 po**, přesný počet dotazů, poslední validní měření, nová hodnota a příjem.
- [Chromium kontrola](scripts/check-next-return-recovery.py), 390/1366 px: **0/2 před → 2/2 po**, přepnutí na funkční stanici, návrat po zotavení a opětovné využití zdravé cache.
- Původní příjmové, visible-refresh, datumové, fokusové a config fallback scénáře: 13/13 Chromium; úplná sada Node 599/599 (včetně Pages 7/7).
- Syntetická data, ne živé měření ani Safari. Bez push a deploy.

## 1. 1. 2027 · v0.34.6 — použití ověřené uložené konfigurace při výpadku souboru (METEO-004/009)

Základ: pracovní větev `joe/meteo-0.34.2-20270101` na `42fcf949c7d8e790c8f740cc9b2741fee3d12299` (0.34.5). Pokud JSON konfigurace stanice vrátil HTTP 503, výchozí přehled zahodil platné lokální nastavení téže stanice a při úplně dostupném Sheets zdroji nezobrazil žádné měření. Také výjimka čtení lokálního override zneplatnila jinak dostupný vzdálený JSON. Nově validní vzdálený soubor stále má přednost a jeho načtení nezávisí na chybě čtení lokálního nastavení. Při výpadku je dovolena pouze uložená konfigurace stejné stanice s odpovídajícím typem a platným zdrojem. Přehled v hlavním stavu i diagnostice výslovně označí záložní režim; pokud platné nastavení chybí, zobrazí stav nedostupné konfigurace. Uložené nastavení nemusí být nejnovější, pro opětovné načtení vzdáleného souboru je nutné obnovit stránku.

- Cílené Node před 1/4, po **4/4**: validní Sheets, neplatná/cizí konfigurace, vzdálený soubor má přednost i při chybě override, MQTT-only bez čtení Sheets.
- Nová [Chromium kontrola](scripts/check-next-config-fallback.py), 390/1366 px: **0/2 před → 2/2 po**, měření z uloženého zdroje, upozornění, přechod na nedostupnou stanici bez nastavení a funkční vzdálenou stanici.
- Původní příjmové, visible-refresh, datumové a fokusové scénáře: 11/11 Chromium; úplná sada Node 598/598 (včetně Pages 7/7).
- Syntetická data, ne živé měření ani Safari. Skutečné připojení MQTT ani výpadek hostingu nebyly testovány. Bez push a deploy.

## 1. 1. 2027 · v0.34.5 — fokus po poslední stránce tabulky (METEO-010)

Základ: pracovní větev `joe/meteo-0.34.2-20270101` na `21dc5dbcc581ce9aa565b57beea8821f522ab93b` (0.34.4). Při klávesnicovém ovládání tabulky se po stisku Enter na „Dalších 12“ při poslední stránce (12 → 24 → 25 řádků) tlačítko skrylo a ztratilo fokus. Nově pokračuje fokus do sousedního tlačítka Stáhnout CSV, nebo pokud klouzavé období zároveň tabulku vyprázdní, do nadpisu tabulky. Fokus se přesouvá pouze pokud původně ležel na právě odstraněném tlačítku.

- Nová [Chromium kontrola](scripts/check-next-table-focus.py), 390/1366 px: **0/2 před → 2/2 po**, klávesnice Tab, Enter, poslední stránka, pokračování fokusu a posun klouzavého okna mimo historii.
- Původní příjmové, visible-refresh a datumové scénáře: 9/9 Chromium; úplná sada Node 594/594 (včetně Pages 7/7).
- Data, statistiky a CSV formát se nemění. Syntetická data a hodiny, ne živé měření ani Safari. Bez push a deploy.

## 1. 1. 2027 · v0.34.4 — potvrzené vlastní datum a CSV (METEO-010/051)

Základ: pracovní větev `joe/meteo-0.34.2-20270101` na `01673c69a249b6a4d3e7b1a8d0aba51a47657d75` (0.34.3). Po potvrzení 29. 12., následné nepotvrzené úpravě na 30. 12. a přepnutí 7 dní → vlastní období zobrazovala datumová políčka 30. 12., ale graf a CSV používaly 29. 12. Po opuštění a návratu do vlastního období se nově obnoví skutečně potvrzené hodnoty (nepotvrzený koncept se zahodí) a odstraní se případná stará chyba validity.

- Nová [Chromium kontrola](scripts/check-next-custom-dates.py) 390/1366 px: **0/2 před → 2/2 po**, včetně skutečně stažených CSV před a po potvrzení nového data, validity a zahození neplatného konceptu.
- Původní příjmové a visible-refresh scénáře: 7/7 Chromium; úplná sada Node 594/594 (včetně Pages 7/7).
- Změna pouze v ovládání období, čísle verze a dokumentaci/testech. Výpočty, data a exportní formát beze změny. Syntetická data, nikoli živý zdroj, Safari nebo fyzické měření. Bez push a deploy.

## 1. 1. 2027 · v0.34.3 — obnovení dat po návratu z pozadí (METEO-005/009)

Přesný základ: pracovní větev `joe/meteo-0.34.2-20270101` na `e525cf4741c1c2671e85be7f590b301753c1241b` (0.34.2). V Chromium při intervalu 300 s, po 7 min skryté karty, návrat zobrazil stále 1 °C namísto nově dostupných 9 °C a neprovedl kontrolu. Nový kandidát provede jednu zmeškanou kontrolu okamžitě; rychlý návrat, duplicitní visibilitychange/pageshow, blízký původní timer a ruční obnova nepřidají nechtěný dotaz. Interval se nově počítá od skutečného pokusu; i neúspěšný pokus má běžný odstup. Skrytá karta dál neobnovuje Sheets a samotný posun hodin nezpůsobí novou síťovou akci.

- Nová [Chromium kontrola](scripts/check-next-visible-refresh.py) 390/1366 px: **0/2 před → 2/2 po**, simulovaná viditelnost a hodiny, kontrola počtu požadavků, aktuální hodnoty a času příjmu.
- Původní příjmové scénáře 0.34.2: 5/5 Chromium; úplná sada Node 594/594 (včetně Pages 7/7).
- Žádný zápis na GitHub ani nasazení; historický `codex-dev` a `main` ověřeny beze změny. Fyzické měření, Safari a reálné mobilní pozastavení prohlížeče nejsou ověřeny.

## 1. 1. 2027 · v0.34.2 — potvrzená regrese příjmu při dosažení budoucího času (METEO-009/048)

Výchozí vzdálená revize `codex-dev`: `a70e90a89ab8c253170e0bad96b29c99f4ad501c` (0.34.1). Ve fixture načtené ve 12:00 jsou hodnoty z 11:58 a 12:05. Po posunu hodin na 12:06 již přehled ukazuje nově zpřístupněnou hodnotu 12:05, ale ruční obnova stejného CSV v původním kódu chybně pozměnila čas příjmu na 12:06. U výhradně budoucích měření zase po dosažení času zůstal údaj o příjmu prázdný až do obnovy. Oprava si u dosud nepřístupných hodnot pamatuje skutečný první čas stažení a na posunu hodin nevyžaduje síťový dotaz. Opravený kandidát chrání i pozdější příjem MQTT; odmazané budoucí záznamy neobnovuje. Historie, hodnoty a časová zóna se nemění. Serverový čas přijetí ze Sheets stále není znám.

- Cílené Node regrese: **3/6 před, 6/6 po**; baseline celé sady 591/591, po změně **594/594** (zahrnuje 7/7 Pages). Testy používají syntetická data, nikoli síť.
- Nový [prohlížečový scénář](scripts/check-next-future-receipt.py) na 390 a 1366 px, časové pásmo Europe/Prague: **0/2 před** (shodné CSV obnovilo příjem), **2/2 po**, včetně výhradně budoucí stanice a bez nového dotazu při posunu hodin. Chromium 158.0.8127.0. Stávající [příjmová kontrola](scripts/check-next-receipt.py) prošla na 320, 390 a 1366 px.
- Lokální staging `main` (`2405c5d7326909a24c41e7066bfdc4a9d1622208`) + kandidát: 5 produkčních a 14 vývojových souborů bajtově shodných s vlastními zdroji, bez zveřejnění auditů, Git metadat a testů. Žádný push ani nasazení.
- Není ověřen živý Google Sheets/MQTT, Safari iPhone ani původní časový kontrakt v jiné zóně. Stav METEO-048 zůstává otevřený.

## Regrese Node · v0.33.1

Na revizi `4056ade4e6fe859882351311d61563c0c60391a6` prošlo **588/588 testů**. Node 24.22.3 dokončil `node --test tests/*.test.js` za 66,41 s (návratový kód 0). Žádný test neselhal, nebyl zrušen ani přeskočen. Oddělená kopie byla před během i po něm čistá.

## Export 60 000 měření · METEO-051

**Stažení přes tlačítko na `9b51b7e`.** Jeden offline běh na `/dev/` v Chromiu 156.0.8078.79 bez grafického rozhraní, Playwright 1.62.0, Linux x86_64, 390 × 844 px, Europe/Prague, CPU zpomalené 4× přes CDP. Před kliknutím byla načtená celá syntetická historie z [fixture(60000)](scripts/benchmark-next-window.py) a potvrzeno období 1. 1. až 17. 12. 2026. Stažené CSV mělo jednu hlavičku a **60 000/60 000 datových řádků**.

Od zachycení události `click` na „Stáhnout CSV“ do události `download` v Playwrightu uplynulo přibližně **1 034 ms**. Měření zahrnuje doručení události přes Playwright, končí před kontrolou souboru a nezahrnuje přípravu historie. Nejdelší úloha hlavního vlákna překrývající tento interval trvala **1 034 ms** podle `PerformanceObserver` (`longtask`). Úloha může začít už před obsluhou kliknutí. Jde o jediné měření v uvedeném prostředí.

**Navazující úkol** je rozdělit serializaci velkého CSV do dávek a mezi nimi předat řízení prohlížeči, aby během exportu mohl reagovat na vstup.

**Samostatná serializace v Node.** Na `ec39642` trvalo v jediném běhu Node 24.22.3 (Linux x86_64, Europe/Prague) rozvinutí `[...measurementCSV(snapshot, 'custom', range)]` **432,37 ms** podle `performance.now()`. Vstup tvořilo 60 000 syntetických normalizovaných měření po pěti minutách podle [benchmarku](scripts/benchmark-next-window.py). Výběr od 1. 1. do 17. 12. 2026 zahrnul celou řadu od 23. 5. do 17. 12. Příprava dat, spojení bloků, zápis a kontrola proběhly mimo měření. Soubor UTF-8 měl **6 626 838 bajtů**, jednu hlavičku a **60 000/60 000 datových řádků**. Po načtení souboru se u všech řádků shodoval čas UTC i teplota, `rainInc` zůstal `0` a `rain` zůstal prázdný.

## Regrese Node · v0.33.0 · METEO-051

Na revizi `7f188e87ca312afbf714bd24a4fb5c01a739f6e7` prošlo **587/587 testů**. Node 24.22.3 dokončil `node --test tests/*.test.js` za 65,96 s (návratový kód 0). Žádný test neselhal, nebyl zrušen ani přeskočen. Oddělená kopie byla před během i po něm čistá.

Tři nové [testy exportu CSV](tests/next-export.test.js) ověřují výběr stanice a období včetně shodných časů, nul a prázdných polí, rozlišení času příjmu MQTT bez úniku konfigurace a bezpečný zápis víceřádkových poznámek i textu podobného vzorcům.

Dřívější kontroly se syntetickými daty v Chromiu ověřily [export po přepnutí stanice](scripts/check-next-station-delay.cjs) při opožděné odpovědi (`391d261`, 390 a 1366 px) a [export jediné zprávy MQTT](scripts/check-next-navigation.py) bez dotazu na Sheets (`7f188e8`, 390 px). Tento běh zahrnoval pouze Node, bez živých zdrojů, prohlížeče a sestavení Pages.

## Finální regrese Node · v0.32.10

Na revizi `5e828434d8ac84102fdb4e56af3ebbf86f04b950` prošlo **584/584 testů** včetně nové kontroly přírůstku a čítače srážek v [next-data](tests/next-data.test.js). Node 24.22.3 dokončil `node --test tests/*.test.js` za 54,81 s s návratovým kódem 0. Žádný test neselhal, nebyl zrušen ani přeskočen. Oddělená kopie byla před během i po něm čistá.

## 30. 12. 2026 · Předání místního kandidáta v0.32.10

Ověřený kód odpovídá revizi `2dd772f8176970974041c7cdc1fb89910226e8a6`. Při testech obě stránky ještě uváděly 0.32.9. Při předání se v HTML změnil pouze text verze a odkaz na [poznámky k v0.32.10](RELEASE_NOTES.md#v03210). Kontrola obou odkazů proběhla místně. Kandidát nebyl nasazen.

| Kontrola | Výsledek |
|---|---|
| Node v izolované kopii | 583/583 testů prošlo, 0 přeskočeno. |
| [Opakované požadavky CSV](scripts/check-next-navigation.py) · `csv_retry` | Chromium 390 a 1366 px, syntetická data. Po chybě úplného exportu klesl počet dotazů při změně období a veličiny z 1 na 0 a při neúspěšné ruční obnově ze 3 na 2. Po návratu zdroje proběhl rychlý i úplný dotaz, zůstalo vybráno 30 dní a tabulka ukázala 2, 0 a 3 mm. |
| [Sestavení Pages](docs/PAGES.md) | 7/7 testů Pages prošlo. Produkčních 5/5 souborů se bajtově shodovalo s `main` na `2405c5d`, vývojových 14/14 s `2dd772f`. Archiv `Git/` se vůči `749daca` nezměnil a ve výstupu chyběl podle pravidel sestavení. |
| Místní server a Chromium 390 × 844 px | HTTP 200 pro všech 19 souborů a obě vstupní adresy. Na `/Meteo_webovky/dev/` se zobrazily tři stanice, graf a syntetických 17 °C v 11:59:41. Přechod do pokročilého přehledu a zpět prošel bez chyb JavaScriptu a bez vodorovného přetečení hlavního přehledu. |

## 30. 12. 2026 · Dřívější cílené kontroly CSV

Obě kontroly prošly v Chromiu na šířkách 390 a 1366 px. Použily místní `index.html` a simulované odpovědi CSV.

| Kontrola a revize | Ověřený výsledek |
|---|---|
| Přepnutí stanice přes `server.js` na `5b15706`. Test [check-next-station-delay.cjs](scripts/check-next-station-delay.cjs) přidán v `322d983`. | Po přijetí opožděné odpovědi s 97 °C z původní stanice zůstala vybraná Stanice 1, teplota 0 °C a období 7 dní. Tabulka dál obsahovala 0 a 7 °C. |
| Obnova zdroje po opravě `e5f287e`. Pouze scénář `csv_recovery` v [check-next-navigation.py](scripts/check-next-navigation.py). | Rychlý i úplný dotaz vrátily HTTP 200 s pouhou hlavičkou CSV. Přehled zachoval 0 mm z 9:59:43, chybějící teplotu a čítač srážek zobrazil jako „–“ a hlásil „Zdroj neodpovídá“ bez označení „Aktuální“. Po obnově ukázal 2 mm z 9:59:58 a stav „Aktuální“. |

Tyto dva scénáře se na `2dd772f` znovu nespouštěly. Níže uvedené měření paměti a prosincová regrese z 28. 12. hodnotí starší kód `4fa8099`.

## 30. 12. 2026 · A5 · Paměť přehledu po uvolnění nepoužívaných objektů

Porovnání **před** (`749daca`, v0.32.5) a **po** (`4fa8099`, v0.32.9). Po jedné obnově celé historie zabíral JavaScript kandidáta o 13 820 B méně u 60 000 řádků a o 18 972 B méně u 250 000 řádků. Po rychlém načtení 400 řádků naopak zabíral přibližně o 65 kB více. Jeden odečet v každém bodě nestačí k závěru o trvalé úspoře ani o úniku paměti.

Místní varianta `scripts/benchmark-next-window.py` s volbou `--heap` měřila po dvou snímcích vykreslení a vynuceném úklidu V8 (`HeapProfiler.collectGarbage`) hodnotu `Runtime.getHeapUsage().usedSize` v bajtech. Špička při zpracování CSV ani celková paměť procesu se neměřily. Volba `--heap` v revizi `75c1cc7` chybí, takže samotný checkout této revize k zopakování měření nestačí.

Chromium 156.0.8078.79, dotykové okno 390 × 844 px, Europe/Prague, čas 17. 12. 2026 ve 14 hodin. Každý běh otevřel místní `index.html` se simulovanými odpověďmi Sheets. Po rychlém načtení následovala celá historie, přepínání teploty a vlhkosti (2 zahřívací a 5 měřených změn pro každý rozsah) a jedna úplná obnova. Čtyřnásobné zpomalení CPU platilo pouze během přepínání včetně obou odečtů vlhkosti. Ostatní odečty proběhly bez zpomalení.

| Stav přehledu | 60 000 před (B) | 60 000 po (B) | 250 000 před (B) | 250 000 po (B) |
|---|---:|---:|---:|---:|
| Prvních 400 řádků, 24 h, teplota | 1 881 824 | 1 947 028 | 1 881 720 | 1 947 160 |
| Celá historie, 24 h, teplota | 10 319 916 | 10 295 376 | 36 183 792 | 36 151 120 |
| Celá historie, 24 h, vlhkost | 10 346 760 | 10 339 904 | 36 210 900 | 36 195 544 |
| Celá historie, 30 dní, vlhkost | 10 547 752 | 10 529 388 | 36 398 420 | 36 383 576 |
| Před obnovou, 30 dní, teplota | 10 545 232 | 10 529 428 | 36 397 796 | 36 382 528 |
| Po obnově, 30 dní, teplota | 10 699 508 | 10 685 688 | 36 559 628 | 36 540 656 |

Uložené výsledky JSON souhlasí s výpisy obou běhů a všech šest souborů přehledu v každé kopii odpovídá příslušnému commitu. Výřezy obsahovaly 288 a 8 640 hodnot. Shodu syntetických CSV pro obě verze potvrdil přepočet SHA-256.

- 60 000 řádků — `26731d6c2cd77c5a31f26faf08760e1e4496767fe863e0370147bd5cfbdb01bc`
- 250 000 řádků — `85c2739d474f955ecaca1b533740dbfff198e6f946bfc464a3a370e39aa6bd87`

## 28. 12. 2026 · v0.32.9

Dokončený běh nad `4fa8099669e1a5f109a713f3eaff07bca2eafe1f` ověřen při obnovení práce 30. 12. Verze nástrojů byly Node 24.22.3 a Chromium 156.0.8078.79.

| Kontrola | Výsledek |
|---|---|
| `node --test tests/*.test.js` | 583 z 583 úspěšných, 0 přeskočených, 124,45 s. Předchozí běh zachytil ještě chybný popis náhradní půlnoci. |
| `scripts/build-pages.js` | Pět souborů kořenové produkce shodných po bajtech s `2405c5d`. Všech 14 souborů ve vývojové části odpovídá checkoutu. |
| Skutečný kořen přes `server.js` | 390/1366 px. HTTP 200 pro vstup, moduly, CSS i konfigurace tří stanic. Cesta přes Pokročilé nástroje zpět zachovala období 7 dní a změnu stanice. |
| `scripts/check-next-navigation.py` | 390/1366 px. Uložení stanice, období, vlastní data, chybné zadání, zakázané úložiště, přechod sekundy budoucího řádku a hranice 24 h, MQTT bez zpráv i retained, návrat z prázdného grafu a zalomení vysvětlení srážek. |
| `scripts/check-legacy-keyboard.py` | 390/1366 px. Přístup z indexu, ovládání tří stanic, motivu, detailů, karet a nápověd klávesnicí. |
| Další kontroly při vývoji | `check-meteo-next-browser.py` na 320/390/768/1366 px včetně výpadku a návratu. `check-meteo-empty-time.py` a `check-meteo-next-latest.py` na 390/1366 px. Všech pět scénářů `check-next-chart-gap.py` prošlo. |

Testy ovládání používají místní odpovědi a lokální Chart.js 4.4.0 ověřené vůči SRI. Neověřují fyzický iPhone ani skutečný MQTT broker. Všechny živé kontroly Sheets běží odděleně, pouze čtením.


## v0.34.0 – příjem ve webu (30. 12. 2026)

- Node 24.24.0: 591/591 (0 chyb, 0 přeskočených), včetně tří nových testů příjmu.
- Chromium s izolovanými syntetickými CSV: 320, 390 a 1366 px, všechny tři scénáře prošly (poloha, odpočet bez nové sítě, stejné/nové měření, výpadek, přepnutí stanice).
- Google Sheets neobsahuje skutečný čas přijetí na server; nový údaj znamená první zjištění platného nového měření ve webové relaci. Retained MQTT ani opakované stažení nezmění čas. Živý zdroj, fyzický iPhone a nasazení neověřeny.

## v0.34.1 – verze v hlavičce

- Node 24.24.0: 591/591; Chromium syntetická data, 320, 390 a 1366 px, kořen i režim /dev/. Číslo verze v hlavičce, bez duplikátu v zápatí, bez přetečení stránky.
