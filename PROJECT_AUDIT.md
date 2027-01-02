# Projektová paměť a audit

## 2. 1. 2027 · METEO-050 — stav MQTT odběru

Potvrzeno na 0.34.13 (`277bf6b`): socket se připojí, ale odběr tématu odmítne broker; nový přehled okamžitě hlásí „MQTT připojeno“ a bez měření zůstane bez vysvětlení. Kandidát 0.34.14 čeká na potvrzení odběru, při odmítnutí, timeoutu či synchronní výjimce ukončí relaci a nabídne ruční obnovu. Pozdní callback po ukončení nebo ztrátě spojení ignoruje. MQTT payload, timestamp, retained politika, Sheets a starší přehled beze změny. [Paho API](https://eclipse.dev/paho/files/jsdoc/Paho.MQTT.Client.html#subscribe), [ověření](TEST_REPORT.md).

## 2. 1. 2027 · METEO-010 — neplatné vlastní období v analytice

Potvrzeno na 0.34.12 (`4527a82`): při použití obrácených vlastních dat zůstávají v poznámkách staré statistiky, všechna tlačítka PNG jsou aktivní a reset či volba společného výřezu obnoví dřívější rozsah i jeho hodnoty, přestože vstup je neplatný. Na syntetických datech se tak vrátí 0 a 42 °C. Kandidát 0.34.13 vyprázdní základní rozsah, společný i individuální výřez, skryje staré grafy a zablokuje PNG. Nové platné datum obnoví graf a skutečný PNG. Historie a výpočty se nemění. [Ověření](TEST_REPORT.md).

## 2. 1. 2027 · METEO-009/010 — budoucí kotva pokročilého analytického výřezu

Potvrzeno na 0.34.11 (`b25dfcf`): skutečný uživatelský vstup Nový přehled → Pokročilé nástroje → Analytické grafy, období 24 h. Budoucí značka 23:55 (42 °C) posune graf, do statistiky pronikne 42 °C a zmizí platných 8 °C; správně 8 a 0 °C. Kandidát 0.34.12 pro předvolby používá nejnovější čas nejvýše aktuální, při pouze budoucích řádcích prázdné období končící nyní; vlastní období ponechá zvolené zdrojové datum a označí budoucí značky. Surová měření i časový kontrakt beze změny. [Ověření](TEST_REPORT.md).

## 2. 1. 2027 · METEO-009/010 — shodný čas na hranici rychlého výřezu

Potvrzeno na 0.34.10 (`4d47028`): při rychlém výřezu 400 řádků s nejstarší hodnotou přesně na inkluzivním začátku 24 h se automatická kontrola úplnosti nespustí. Další odlišný záznam v téže sekundě může vypadnout z grafu, statistik i CSV (syntetická hraniční dvojice 0 °C a 42 °C, původně pouze 0 °C, 400 hodnot, maximum 1 °C). Kandidát 0.34.11 posuzuje rychlý výřez konzervativně: pokrytí končící striktně před začátkem období stačí, rovnost vyžaduje plný zdroj. Platné nuly, shodné časy a stávající pravidla výběru dat zůstávají. [Ověření](TEST_REPORT.md).

## 2. 1. 2027 · METEO-010 — klávesnicový fokus při změně dostupných veličin

Potvrzeno na 0.34.9 (`0782967`): při zpřístupnění dříve staženého budoucího záznamu přibude tlak a přehled znovu vytvoří všechny ovladače veličin. Fokus klávesnice přitom ztratí i tlačítko teploty, které zůstalo vybrané a dostupné. Chromium 390 i 1366 px. Kandidát 0.34.10 při výměně skupiny obnoví fokus stejné veličiny, při zániku jejího tlačítka sleduje skutečný výběr grafu, případně aktivní období; jiné ovladače fokus neztratí ani jej přehled nepřevádí bezdůvodně. Výpočet dostupnosti, příjem, měření, historie a export beze změny. [Ověření](TEST_REPORT.md).

## 2. 1. 2027 · METEO-004/009 — návrat ke stanici po zrušené obnově

Potvrzeno na 0.34.8 (`7aad8958`): rychlý návrat ke stanici po přerušení právě probíhajícího načítání považuje starý `checkedAt` za zdravou cache a vynechá kontrolu aktuálního zdroje, i při dřívější chybě. Doloženo skutečným ovládáním ve 390/1366 px. Kandidát 0.34.9 uchová příznak neověřeného pokusu do úspěšného výsledku, nepřidává dotaz po dokončeném načtení a zachová rozdíl mezi kontrolou a příjmem dat. [Ověření](TEST_REPORT.md).

## 2. 1. 2027 · METEO-010/009 — částečné měření a skok grafu

Potvrzeno na 0.34.7 (`1ef3a69c`): poslední řádek má srážky a napětí, ale žádnou hodnotu BME; graf teploty v aktuálním období je prázdný. Tlačítko přejde na den posledního řádku, ne poslední hodnoty zvolené veličiny. Na 390/1366 px stejná chyba. Kandidát 0.34.8 využije poslední existující hodnotu zvolené veličiny z již prováděného průchodu daty, nezahrne budoucí záznam a ponechá validní nulu. Časy, parser, export a historická data se nemění. [Ověření](TEST_REPORT.md).

## Kontrola auditu z 22. 12. — místní v0.32.9, 28. 12. 2026

Větev `codex/audit-december-data` vychází z ověřeného `origin/codex-dev` (`749daca9e9584874840a6b7499e07f10127a04a1`, web 0.32.5). Archiv 0.32.8 se nepodařilo otevřít a jeho commit v tomto checkoutu chybí. Níže jsou samostatně ověřené změny dostupného kódu. Označení 0.32.9 předchází záměně s lokálními kandidáty 0.32.6–8. Nic nebylo nasazeno ani odesláno na GitHub.

| ID z 22. 12. | Stav a důkaz |
|---|---|
| A1 · METEO-010/011 | Opraveno v `d31233d`. Nový i pokročilý přehled sdílejí klíč stanice v localStorage a potvrzené období v sessionStorage téže karty. Cesta /dev/ používá předponu `meteoDev:`. Při zákazu úložiště funguje výběr na stránce bez záruky přenosu mezi stránkami. Vlastní období sdílí obě data, klouzavá zachovávají původní kotvu každého pohledu (nyní, v pokročilém poslední způsobilé měření). |
| A2 · METEO-048/009 | Částečně. Zobrazení respektuje sekundy zdroje, průběžně aktualizuje stáří a meze období bez síťového dotazu a zpřístupní budoucí záznam až po dosažení jeho času. Veličiny dostupné výhradně v budoucnu se zatím nenabízejí. Diagnostika uvádí pásmo zařízení. CSV bez offsetu dále používá místní čas. Výklad mimo české pásmo a rozlišení podzimní dvojí hodiny vyžadují dohodu se zdrojem. |
| A3 · METEO-009/050 | Opraveno v `c425a86` a `d31233d`. Paho předává příznak retained, nový přehled uchová poslední takový příjem odděleně a pokročilý ho započítá pod RETAINED. Zpráva neobnoví čerstvost ani nevytvoří bod grafu. Čas příjmu je oddělený od času měření. Ověřeno náhradou klienta, bez živého brokeru. |
| A4 · METEO-010 | Opraveno v `9c5d848`. Převod ovladačů na nativní tlačítka, stav výběru, fokus a Escape. `scripts/check-legacy-keyboard.py` z hlavní stránky ověřil 390/1366 px, 3 stanice, 3 motivy, 4 detaily oblohy, 9 karet grafů a jejich nápovědu. |
| A5 · METEO-002/008 | Opraveno pro přepnutí veličiny v `c425a86` a `d31233d`. Binární meze v sestupných řádcích zachovávají všechny shodné časy na obou hranách. Dostupnost veličin se přepočítává po výměně dat či posunu přes budoucí řádek. Statistiky se počítají z celého výřezu před redukcí kresby. |
| A6 · METEO-004/006 | Otevřeno. Obnova celé historie nadále čte celý export. Bez revizí zdroje by pouhé přidání nových řádků ztratilo starší opravy a smazání. |
| A7 · METEO-008 | Opraveno v `a077047`. Proud Sheets se zastaví při překročení 64 MiB i bez správné hlavičky. Testy pokrývají UTF-8 přes hranice bloků, přesný limit, přerušení, pozdní odpověď a zachování posledních platných dat. Bez podpory getReader() se velikost ověří až po text(). |
| A8 / A9 · METEO-010 | Zásah do produkčního main zůstává mimo rozsah. A9 vyřešeno označením vývojové stránky v hlavičce i titulku. |

V pokročilém rozhraní vynechávají karty a lišta stanic budoucí časy, prázdné řádky i chybějící čas. Historický parser ponechává náhradní půlnoc podle dřívějšího kontraktu. Diagnostika ji neoznačuje za měření (`d1ff2f4`, `327c29b`, `4fa8099`). Dolní hranice výřezu funguje i pro objekty Date z parseru (`fd76fd9`). Na 390 px se text k přírůstku srážek už vejde do grafu (`6ab883c`). [Přehled testů](TEST_REPORT.md) dokládá 583/583 Node a místní sestavení Pages.

### Kontrola zdrojů 28. 12. 2026

V 07:07 SEČ odpověděly všechny tři zdroje na přímý GET výřezu 400 řádků HTTP 200. Při vyhodnocení přes nový datový modul v Europe/Prague měla Praha-baterie poslední platný čas 07:05 a 12 budoucích řádků, Praha-okno 07:00 a 6 budoucích. Mšené mělo poslední platný čas 28. 6. v 12:45 SELČ a žádný budoucí řádek. V rychlých odpovědích nebyl ETag ani Last-Modified. Výsledek nelze zobecnit na další odpovědi či celou historii, příčinu budoucích značek nedokládá.

### Ověření na oddělených datech

Prohlížečové scénáře používají Chromium 156.0.8078.79, Europe/Prague, skutečné soubory z místního sestavení Pages a lokální odpovědi na GET. `scripts/check-next-navigation.py` na 390 i 1366 px prošel ze vstupního indexu přes oba odkazy, včetně reloadu, přepnutí stanice ve vlastním období, odmítnutí obrácených dat, zakázaného úložiště, nuly a mezery, sekund, uplynutí 24 h, tichého MQTT a návratu z prázdného grafu. Nejde o test fyzického iPhonu.

Měření A5 (`9fc4b07`, `scripts/benchmark-next-window.py`) používá stejnou syntetickou historii v obou verzích, 390 px, emulaci CPU ×4 po načtení, dvě zahřívací a pět měřených změn veličiny. Medián zahrnuje synchronní obsluhu kliknutí bez následného vykreslení prohlížečem. Skript ověřuje počty, minimum, maximum, průměr a právě dva dotazy Sheets za běh. Výsledky jsou orientační, jednotlivá měření kolísají.

| Řádky historie | Výřez | Hodnoty | 0.32.5 | 0.32.9 |
|---:|---|---:|---:|---:|
| 60 000 | 24 h | 288 | 52 ms | 23 ms |
| 60 000 | 30 dní | 8 640 | 78 ms | 58 ms |
| 250 000 | 24 h | 288 | 248 ms | 4 ms |
| 250 000 | 30 dní | 8 640 | 177 ms | 61 ms |

Ve sledované větvi není zdrojový kód mapy ČHMÚ. Částečné a zpožděné snímky této mapy proto nelze posoudit. Kontroly Sheets a MQTT nelze považovat za ověření ČHMÚ.

## Audit Meteowebu 2026-12-22 — ovládání a nové nálezy

Nálezy A1–A9 jsou podčíslování tohoto datovaného auditu. Nezakládají nové paralelní METEO ID; navazují na níže uvedená původní ID a historický audit. Důkazní soubory a reprodukční skripty byly předány v ZIPu; zde jsou jejich měřené výsledky.

**Hlavní výsledek:** základní ovládání je funkční v novém přehledu i v pokročilých nástrojích. Doložena však zásadní chyba přechodu mezi přehledy: po výběru stanice otevře pokročilý přehled jinou stanici. V pracovní verzi 0.32.8 je konkrétně opravena, nikoli nasazena.

### Rozsah a ověřené verze

- [Produkční web](https://michaltymm.github.io/Meteo_webovky/) – main `2405c5d7326909a24c41e7066bfdc4a9d1622208`. HTTP 200 a shodný SHA-256 indexu s Git souborem.
- [Vývojový web /dev/](https://michaltymm.github.io/Meteo_webovky/dev/) – codex-dev `78546eeffbccb5cade01f5f10c67433b79fb5ec3`, verze 0.32.5. HTTP 200, index i aplikační JS shodné s Gitem.
- Předchozí lokální kandidát 0.32.7 obsahuje opravy prázdných dat a časových oken. Audit ověřil také navazující **0.32.8**. Přesný lokální kandidát `12eb7eae66bfd3c185df6bd3820e79c5a097fd5c` je v předaném balíčku, není na této větvi ani na GitHubu. Tato dokumentační aktualizace sama žádný kód nenasazuje.
- Chromium 158, emulovaný dotyk a šířky 320/390/768/1366 px, u vybraných testů desktop 1440 px. Testují skutečné HTML a JS s izolovanými syntetickými CSV, ne fyzický iPhone nebo produkční ovládání dat. Veškeré požadavky na data v testech ovládání byly GET a lokálně zachycené. Živé zdroje ověřeny zvlášť pouze čtením. Žádné zápisy do Sheets, firmware, GitHub ani nasazení.

### 1. Funkčnost ovládání (priorita)

| Prvek | Nasazený /dev 0.32.5 | Kandidát 0.32.8 | Důkaz |
|---|---|---|---|
| 3 stanice | Výběr funguje, ztrácí se při přechodu | OK, obousměrně i po reloadu | 320, 390, 1366 px |
| 7 veličin | OK | OK | Aktivní tlačítko a graf; syntetický zdroj obsahuje všechny |
| Dnes / 24 h / 7 / 30 dní / vlastní období | OK změna; stáří bez zprávy MQTT chybné | OK změna i časová aktualizace | Všechny volby, zvlášť před/po tichém MQTT |
| Vlastní datum | OK | OK | Obrácený rozsah odmítnut, správný použit |
| Tabulka, Dalších 12 | OK | OK | 12 → 24 |
| Odečet grafu | OK | OK | Myš a šipky, dotyková obrazovka, selekce při obnovení |
| Stav dat a Obnovit | OK | OK | Síťová žádost, výpadek a opětovná dostupnost |
| Načíst celou historii | Kandidát ověřen | OK zděděné | Skutečná syntetická historie 60k a 250k, plný export |
| Pokročilé nástroje | OK otevření, chybná stanice | OK otevření, správná stanice | Skutečný odkaz, ne přímé vyvolání funkce |
| Přehled počasí, Podrobná měření, Přizpůsobitelné karty, Analytické grafy, Design Lab | OK | OK | 5 zobrazení a stav aria-current |
| 12 záložek podrobných měření | OK | OK | Aktuálně, Denní, Srážky/Baterie, T×V, Graf, Porovnání, Přehled teplot, Měsíční, Roční, Historie, Roční statistiky, Poznámky |
| Nastavení zdroje a dialog | OK | OK | Otevření a Zrušit, bez skutečného přepsání konfigurace nebo obcházení zámku |
| Nastavení meteostanice | OK | OK | Uložení místního konceptu 300 s, stáhnutý JSON zkontrolován, dialog zavřen; neposílá do ESP |
| Nový přehled (návrat) | OK odkaz, chybná stanice | OK odkaz, správná stanice | V pokročilém zobrazení vybrána jiná stanice, přechod zpět zachová výběr |

Na produkčním main samostatně prošly na 390/1366 px 3 stanice, 11 dostupných záložek, ruční obnova, volba motivu a otevření/zrušení nastavení. Navíc ověřeny analytické ovládací prvky (výběr dne, výpočet T×V, stránkování původních hodnot, klávesnice, posuvník a změna rozmezí) a 20 konceptů Design Labu při mobilním a desktopovém zobrazení. Historické testovací skripty v důkazech mají jen přizpůsobený vstup do legacy stránky a aktuální navigační popisek. Bez chyb JS v těchto úspěšných scénářích. Neznamená individuální proklik naprosto každého podružného ovladače nebo integraci externích služeb.

### 2. Nálezy podle závažnosti a doporučení

| ID | Priorita | Stav | Nález / řešení |
|---|---|---|---|
| A1 (METEO-011/010) | P1 | Opraveno lokálně v0.32.8 | Nový přehled četl produkční localStorage místo `meteoDev:` a výběr neukládal. Při Mšené → Pokročilé mohl nastat návrat na Prahu. Zavedena stejná namespace jako legacy, uložení výběru, bezpečný fallback při zakázaném storage. Původní stav reprodukován na 3 šířkách; po opravě obě cesty a reload prošly. |
| A2 (METEO-048) | P1 | Potvrzeno, neopraveno | CSV bez časové zóny se interpretuje v zóně zařízení. Stejné české údaje 07:00/06:55 ve stejný fyzický okamžik v Praze platné, v New Yorku oba „budoucí“. Sjednotit časový kontrakt na skutečný zdroj (ideálně explicitní UTC/offset) a oddělit zónu displeje. Bez dohody s datovým zdrojem nepřepisovat historické časy ani vyrábět offset pro dvojitou hodinu. |
| A3 (METEO-009) | P1 pro MQTT stanice | Potvrzeno synteticky, neopraveno | MQTT retained zpráva bez času měření se po novém připojení zobrazí jako Aktuální. Čas příjmu je sice jasně označen, ale nevypovídá o době původního měření. Zachovat příznak retained, označit neznámou čerstvost; případná změna payloadu až po schválení. Současné 3 konfigurace jsou Sheets, skutečný broker neověřen. |
| A4 (METEO-010) | P2 | Staticky potvrzeno | V pokročilém a produkčním starém rozhraní je 24 klikacích div/span prvků s onclick; příkladem přepínač stanic a motivu, bez nativního tlačítka. Převést na button/klávesnicí ovladatelný prvek s role, stavem a fokusem. Nový přehled má nativní tlačítka. |
| A5 (METEO-002/008) | P2 | Změřeno | Výběr veličiny s plnou historií 60k řádků medián 129 ms, 250k medián 252 ms, 390 px, emulované CPU ×4, pět měření synchronní JS obsluhy. Nejde o reálný iPhone. Vyčlenit binární výběr rozsahu z seřazených dat, omezit opakovanou práci při změně veličiny, zachovat úplné statistiky. |
| A6 (METEO-006/004) | P2 | Změřeno | Po načtení celé historie i ruční obnova znovu stáhne plnou CSV (60k 2 080 664 B, 250k 8 669 374 B v syntetické sadě). Je to důsledek dřívějšího záměru zachytit opravy starých řádků; neodstranit prostým append. Prověřit revizi/etag/změnový kontrakt a cache s rozpočtem. |
| A7 (METEO-008) | P2 | Staticky potvrzeno | `request` v novém modulu omezuje Content-Length a parser, ale `res.text()` nejprve celý obsah stáhne; chybí limit průběžně čtených bytů jako v legacy `readLimitedText`. Převzít ohraničené čtení a rušení proudu. Nebyl proveden velký útok ani zatěžování živého webu. |
| A8 | P2 | Staticky potvrzeno | Produkční starý index načítá 2 externí skripty bez atributu integrity; pokročilý /dev má oba ověřené SHA-384 (Chart.js 4.4.0, Paho 1.1.0; stažené CDN soubory odpovídají). Nový default graf nepoužívá Chart.js a Paho načítá podmíněně s SRI. Sjednotit před schválením produkční verze; nedeklarovat průnik nebo kritický incident. |
| A9 (METEO-009/010) | P3 | Staticky potvrzeno | Nový /dev nemá výrazný vývojový banner; pouze číslo verze v patičce. Starý /dev má označení. Viditelně odlišit pracovní verzi. |

P0: v kontrolovaných scénářích nebyla nalezena nová kritická chyba znemožňující použití celé aplikace nebo potvrzený únik dat. Nejde o certifikaci bezpečnosti ani úplný penetrační test. Funkce vnějších služeb a firmware jsou mimo oprávnění k úpravě.

### 3. Skutečné zdroje a správnost dat

22. 12. 2026 kolem 08:19–08:22 SEČ. Čtení tří konfigurací a skutečného Sheets CSV z `Prijem_dat`; parser nového přehledu v zóně Praha, 400 posledních řádků na stanici:

| Stanice | Poslední nebudoucí čas SEČ (cca 08:22) | Budoucí řádky v rychlém výřezu | Celá historie — starší paralelní kontrola |
|---|---|---:|---:|
| Praha-baterie PCB | 22. 12. 08:20, stáří 2 min | 12 | 60 219 platných časových řádků, 12 odmítnutých |
| Praha za oknem | 22. 12. 08:20, stáří 2 min | 6 | 64 460 platných, 6 odmítnutých |
| Mšené lázně | 28. 6. 12:45 SELČ, stáří cca 177 dní | 0 | 21 357 platných, 1 odmítnutý |

Dvě pražské stanice mají aktuální hodnoty, část řádků má ale budoucí čas. UI je správně vyřazuje; počet budoucích řádků je diagnostický signál, ne důkaz vadné stanice (příčinu může mít timestamp nebo datový zdroj). U Praha-okno se nejnovější tři řádky rychlého a úplného exportu v prvním čtení neshodly, data byla čtena sériově a během čtení se měnila; poslední nebudoucí čas 08:10 byl stejný. Nelze potvrdit atomickou shodu, není to doložená chyba parseru. Mšené je dostupný historický zdroj, ne aktuálně naměřené počasí. Nepřepisovat zdroj ani nevymýšlet hodnoty. A–I srážkový čítač nijak nepřepočítávat na úhrn bez kontraktu.

### 4. Regresní důkazy a výkon

- 560/560 Node pro 0.32.8; žádná chyba.
- 3 šířky pro audit hlavních tlačítek ve skutečném Pages sestavení kandidáta, řádky evidence `buttons-0328-pages.jsonl` včetně reloadu a obousměrného přechodu. 4 šířky v běžném scénáři 0.32.7 (změna stanic, veličiny, období, klávesnice, zachování dat po výpadku).
- U běžné syntetické historie 400/2200 záznamů: čas do prvního grafu v čerstvém kontextu nový 97 ms (84/97/104), starý 163 ms (152/163/214); tři opakování, nikoli laboratorní iPhone nebo živá síť. Při změně období 0 nových dotazů v obou. Při dlouhém výřezu A5 je odlišné měření CPU obsluhy; oba výsledky nejsou přímo srovnatelné.
- Automatický axe průchod zvoleného nového pohledu při 390 px s 60k řádky: 0 zjištěných porušení u vybraných WCAG 2.x A/AA tagů; bez vodorovného overflow; není náhradou manuálního testu čtečky obrazovky. Pokročilé div ovladače A4 zůstávají.
- Sestavení Pages změnilo oproti 0.32.7 jen `dev/index.html` a `dev/meteo-next-ui/app.mjs`, produkční výstup stejný. Nikdo nic nenasadil; Safari na skutečném iPhonu, skutečný MQTT transport, Open-Meteo předpověď a úplnost firmware měření čekají na ověření.

### 5. Doporučené pořadí

1. Schválit a nasadit pouze nový ověřený kandidát 0.32.8 na /dev (obsahuje i 0.32.6 a 0.32.7). Produkci neměnit.
2. Opravit staré ovladače klávesnice (A4), následně projít na skutečném iPhonu. Zkontrolovat další pomocná tlačítka jednotlivých grafových režimů a exporty.
3. Doložit časový kontrakt a příčinu budoucích měření (A2); nepřepisovat historii. Ověřit příjem čerstvých/retained MQTT zpráv (A3) až u skutečného brokeru/test prostředí.
4. Výkon dlouhých grafů a velikost čteného CSV (A5–A7); až na základě měření.
5. Bezpečné sjednocení CDN a označení vývojového webu (A8–A9).

**Verdikt:** vývojový web je po stránce hlavních tlačítek použitelný. P1 při přepínání stanice byl v novém kandidátu odstraněn. Další kroky jsou čas, robustnost a dostupnost; ne nový redesign.

---

## Rozsah aktuálního cíle

Výchozí bod je nasazená v0.23.0 (`50eb2df`). Tento seznam vymezuje
práce potřebné k rozhodnutí o vydání z `codex-dev`.

| Priorita | Úkol | Podmínka uzavření |
| --- | --- | --- |
| P0 | Ověření správnosti a bezpečnosti před vydáním (METEO-056, bezpečnostní roadmapa) | Hotovo pro v0.25.0. Kontrola změněných cest, kompletní regresní sada a porovnání kontrolních součtů. Externí ověření níže zůstávají blokovaná. |
| P1 | Dialog a návrat fokusu v nastavení zdroje (METEO-010) | Hotovo ve v0.23.1. Ověřeny obě cesty otevření, Escape, návrat fokusu a mobilní zobrazení. |
| P1 | Stránkování historie bez omezení přístupu k originálům (METEO-040) | Hotovo ve v0.24.0. Vykresluje nejvýše 500 měření a zpřístupňuje libovolnou stránku včetně nejstarší. |
| P1 | Závěrečný profil načítání, CSV, historie a grafů (METEO-007/008/056) | Hotovo. Srovnání v0.23.0 a v0.25.0 je v závěrečné kontrole níže. |
| P2 | Odstup od rosného bodu (METEO-012/013) | Hotovo ve v0.25.0 v Průzkumníku grafů. Podmínky a výpočet jsou uvedeny u veličiny. |

Externě blokované jsou řízení ESP a ověření živých oprávnění služeb,
inkrementální historie s opravami a mazáním (METEO-006), dostupnost
podle měřicího plánu (METEO-027/045) a úhrny srážek bez potvrzené
interpretace čítače (METEO-017/049). Zbývající rozšíření stávajících
položek, nové funkce a kosmetické úpravy zůstávají v centrální roadmapě
pro samostatné naplánování. Vydání do produkční větve vyžaduje souhlas.

### Závěrečná kontrola v0.23.0 → v0.25.0

Dokončeno ovládání dialogu nastavení klávesnicí, stránkování Historie
a odstup od rosného bodu v Průzkumníku. Prošlo 518 testů Node a kontroly
čtyř pohledů, lokální kontroly SRI, chyby při obnově, odolnost při
zpracování CSV a kontrola konfigurace v Chromiu. Cílená kontrola změn
nezjistila nový kritický problém. Všechny výsledky níže jsou offline.

| Scénář | Před | Po | Změna doby |
| --- | ---: | ---: | ---: |
| Načtení CSV a vykreslení, 1 000 měření | 89,2 ms | 85,2 ms | −4,5 % |
| Načtení CSV a vykreslení, 10 000 měření | 270,2 ms | 266,9 ms | −1,2 % |
| Načtení CSV a vykreslení, 100 000 měření | 2 375,5 ms | 2 374,7 ms | −0,03 % |
| Načtení CSV a vykreslení, 250 000 měření | 6 110,2 ms | 6 155,9 ms | +0,7 % |
| Otevření Historie, 10 000 měření, do druhého snímku | 7 924 ms | 75 ms | −99,1 % |

CSV profil použil 390 px, zpomalení CPU ×4 a medián tří zahřátých běhů.
Kontrolní součty původních řádků, agregací a vykreslených měření se
shodovaly ve všech čtyřech velikostech. Drobné rozdíly v časech CSV jsou
popisné. Produkční doporučení platí pro ověřenou statickou aplikaci se
současnými konfiguracemi. Fyzický iPhone, živá oprávnění služeb a ESP
zůstávají neověřené. Vydání v0.25.0 je na `codex-dev`. [GitHub Actions #92](https://github.com/Michaltymm/Meteo_webovky/actions/runs/46082490820)

## QUICK CONTEXT
- METEO-085: na vývojovém webu v0.30.1 zůstalo po rychlé volbě týdenního období jen 400 záznamů; přepnutí z 24 h na 7 dní po načtení stanice zobrazilo 2 010 záznamů ve výřezu. Oprava pro v0.30.2 prošla 529 testy Node a lokálním scénářem v Chromiu při 390 a 1440 px; před opravou scénář po změně stanice selhal na obou šířkách.
- v0.30.1 sbaluje pět hlavních stránek do mobilní roletky (METEO-010). Lišta má do 767 px výšku 52 px místo 104 px. Roletka zobrazuje aktuální stránku, reaguje na návrat v historii a zavírá se po výběru, dotyku mimo ni nebo stisku Escape.
- v0.30.0 přidává do galerie Atlas měření s deseti specializovanými pohledy nad původními daty. Ověřeno 525 testů Node a obě kolekce v Chromiu při 320–1440 px. Integrita denních souhrnů, párování vzorků, chybějící hodnoty a oddělení souborů obou verzí mají regresní testy. [Návrhy, snímky a omezení](docs/DESIGN_LAB_KONCEPTY.md#atlas-měření--v0300)
- v0.29.0 z `0858bcb` nasadily [GitHub Actions #96](https://github.com/Michaltymm/Meteo_webovky/actions/runs/46291416518). Prošlo 522 testů Node a offline Chromium se 20 snímky konceptů při ověření šířek 320–1440 px a obou motivů. Produkční větev je na `2405c5d`. Snímky jsou v `/workspace/validation/design-lab-concepts/`.
- v0.29.0 přidává deset živých konceptů Design Labu. Využívají původní historii a načítají se až při otevření galerie. Agregace včetně srovnání období čte všechny platné hodnoty, grafy používají omezený počet originálních bodů. [Hodnocení a testování](docs/DESIGN_LAB_KONCEPTY.md)
- v0.28.0 z `a1986ca` nasadily [GitHub Actions #95](https://github.com/Michaltymm/Meteo_webovky/actions/runs/46191165071). Prošlo 518 testů a dvě kontroly v Chromiu včetně rozbalení nabídky, ovládání klávesnicí a přepínání motivu. Snímky s ukázkovými daty jsou v `/workspace/validation/design-lab-sidebar/`.
- v0.28.0 doplňuje levou lištu v Design Labu, světlou bílo-modrou paletu a kompaktní rozbalovací nabídku do 820 px. Výběr pohledu i Escape zavírají nabídku a vrací fokus na její tlačítko.
- v0.27.0 z `f836715` nasadily [GitHub Actions #94](https://github.com/Michaltymm/Meteo_webovky/actions/runs/46162990429). Produkční větev byla ověřena na `2405c5d`.
- v0.27.0 zpřehledňuje dočasný Design Lab. A zvýrazňuje vlhkost, tlak a rosný bod a skrývá ostatní veličiny pod rozbalení. B přidává skutečné časy extrémů a rozsah platné historie před vzorkováním grafu. C uvádí čas záznamu každé stanice pro srovnání různě čerstvých teplot.
- V offline Chromiu se při šířce 390 px výška celé stránky varianty A s výchozím rozložením snížila z 1 306 na 900 px. Ověřeny všechny tři stanice, šířky 320–1440 px, oba motivy, původní Moderní přehled a 518 testů Node. Nové testovací snímky jsou v `/workspace/validation/design-lab-refined/`.
- Design Lab v0.26.0 z `b317d07` nasadily [GitHub Actions #93](https://github.com/Michaltymm/Meteo_webovky/actions/runs/46122016570). Prošlo 518 testů Node, Design Lab i regresní kontroly původních přehledů v Chromiu. Šest snímků s testovacími měřeními je v `/workspace/validation/design-lab/`. `main` je na `2405c5d`. Čeká se na výběr varianty.
- v0.26.0 přidává dočasný Design Lab na výslovné zadání k porovnání. Tři varianty sdílí historii, stav i konfiguraci stanic. Design Lab čeká na výběr uživatele, rozsah ukončeného cíle končí v0.25.0.
- v0.24.0 z `31b05d7` nasadily [GitHub Actions #91](https://github.com/Michaltymm/Meteo_webovky/actions/runs/46082066744). U 10 000 syntetických měření klesla doba do druhého snímku z 7 924 na 75 ms (99,1 %) a synchronní obsluha z 1 056 na 9,8 ms. Kontrola s 250 000 záznamy na vstupu ověřila nejnovější i nejstarší originál a 100 řádků v DOM. `main` je na `2405c5d`. [Měření a podmínky](docs/NAPADY_A_ROADMAP.md#meteo-040--stránkování-historie-v0240)
- v0.24.0 v METEO-040 stránkuje původní Historii po 100 nebo 500 řádcích. Přepnutí stanice a velikosti stránky vrátí pohled na začátek. Po zkrácení historie se pozice přizpůsobí poslední dostupné straně. Prošlo 517 testů Node a offline Chromium se třemi konfiguracemi, včetně přímého skoku k nejstaršímu originálu na šířce 320 px a bez nového požadavku. Další úkol je METEO-012/013.
- v0.23.1 z `09ee238` úspěšně nasadily [GitHub Actions #90](https://github.com/Michaltymm/Meteo_webovky/actions/runs/46081682336). Kladná větev dialogu prošla v lokálním Chromiu se syntetickou ověřovací hodnotou. `main` zůstala na `2405c5d`. Výchozí profil METEO-040 pro volbu Vše v mobilním Chromium ×4 (10 000 syntetických řádků, medián tří měření) vykreslil v DOM všech 10 000 řádků. Samotná synchronní obsluha trvala 1 056 ms, do druhého snímku 7 924 ms. Opakovat stejný scénář po stránkování. Podklady jsou ve `/workspace/validation/source-settings/history-baseline.json`.
- v0.23.1 v METEO-010 používá nativní dialog nastavení zdroje. Původní v0.23.0 pouštěla Tab do pozadí a Escape z tlačítka Zrušit dialog nezavíral. Po opravě v Chromiu prošly obě cesty otevření, návrat fokusu, odmítnutí neplatného vstupu, dotyk, kliknutí mimo a šířky 320, 667 a 1440 px. Prošlo 517/517 testů Node. Další úkol z konečného rozsahu je METEO-040.
- v0.23.0 z `50eb2df` nasadily [GitHub Actions #89](https://github.com/Michaltymm/Meteo_webovky/actions/runs/46080751183). Prošlo 517/517 testů Node a tři offline kontroly Chromium všech čtyř pohledů s původními konfiguracemi. `main` je na `2405c5d`. Další díl METEO-010 má ověřený výchozí stav. V dialogu pro otevření nastavení zdroje Tab z tlačítka Zrušit přesune fokus do pozadí a Escape z téhož tlačítka dialog nezavře. Příští etapa řeší modalitu, Escape a návrat fokusu.
- v0.23.0 v METEO-010 přidává klávesnici, propojení záložek s panely pro čtečky obrazovky a mobilní cíle od 44 px. Oba přehledy sdílí jeden seznam 12 záložek a otevření z karty senzoru synchronizuje výběr i fokus. V Chromiu má seznam jednu zastávku místo 12. Pohyb šipkami nevyžádal historii ani konstrukci grafu. Po potvrzení Denních statistik následoval v obou verzích jeden plný požadavek Sheets. [Ovládání](docs/MODERNI_PREHLED.md#klávesnice-a-dotyk-v-záložkách-grafů-a-statistik-od-v0230)
- v0.22.0 z `6fa356f` nasadily [GitHub Actions #88](https://github.com/Michaltymm/Meteo_webovky/actions/runs/46080013782). Prošlo 517/517 testů Node a offline Chromium se všemi čtyřmi pohledy a třemi konfiguracemi. První výpočet rozbaleného stavu 0,4 ms v mobilní simulaci, zavřený stav pod 0,1 ms v obou verzích. `main` je na `2405c5d`. Další krok METEO-010, klávesnicová navigace mezi statistikami a grafy v hlavním a moderním přehledu se zachovaným líným načítáním po potvrzení volby.
- v0.22.0 v METEO-027 přidává v rozbaleném Stavu dat medián a nejdelší mezeru mezi různými časy z nejvýše 400 nedávných záznamů Sheets. Zahájení výpočtu je odložené do rozbalení. METEO-045 čeká na ověřený měřicí plán. [Metodika](docs/STAV_DAT.md#odstup-mezi-měřeními-od-v0220)
- v0.21.26 z `fc3f415` nasadily [GitHub Actions #87](https://github.com/Michaltymm/Meteo_webovky/actions/runs/46079444340). Prošlo 514/514 testů Node a tři offline kontroly Chromium. `main` je na `2405c5d`.
- v0.21.26 v METEO-004 využívá plnou kopii po otevření Analytiky z běžného přehledu, pokud odpovídá všem ověřeným rychlým řádkům. V mobilním Chromium při 300ms prodlevě a 12k řádcích plná historie 730 → 42 ms, jeden plný požadavek a stejné přenesené bajty. Kontrola 400 řádků trvala v mediánu 1 ms. [Profil](docs/performance/OTEVRENI_ANALYTIKY_Z_CACHE.md)
- v0.21.25 z `a47cc5f` nasadily [GitHub Actions #86](https://github.com/Michaltymm/Meteo_webovky/actions/runs/46078863497). Prošlo 511/511 testů Node a tři offline kontroly Chromium. Dvě zkušební 12k historie držely 4,47 MiB JS haldy. Další METEO-004 ověří využití plné kopie při otevření Analytiky ze stejné stanice bez přepsání novější rychlé historie. `main` je na `2405c5d`.
- v0.21.25 v METEO-004 vrací v Analytice ověřenou plnou historii Sheets do 12k řádků. Dvě položky, platnost 2 minuty, okamžitě označené uložené údaje a jediná plná kontrola. Mobilní Chromium při prodlevě 300 ms na odpověď naměřil zobrazení plného rozsahu 1 017 → 52 ms, požadavky na historii 2 → 1. Jedna 12k historie měla 2,91 MiB JS haldy. [Profil](docs/performance/PLNA_HISTORIE_ANALYTIKY.md)
- v0.21.24 z `c0c98d2` nasadily [GitHub Actions #85](https://github.com/Michaltymm/Meteo_webovky/actions/runs/46077875285). Prošlo 507/507 testů Node a dvě offline kontroly Chromium. Pilot lexeru měl při `slice` delších textů vyšší paměť po GC, omezení na čísla mělo vyšší časy. Další krok METEO-004, změřit rozpočet plné historie a revalidaci při návratu na stanici. `main` je na `2405c5d`. [Pilot](docs/performance/CSV_DATUM_A_NAPETI.md#ověření-dalšího-zrychlení-lexeru)
- v0.21.24 v METEO-008 znovu používá zápis data u sousedních řádků a napětí normalizuje jednou. U 250k sekundových měření v mobilním Chromium práce parseru 3,31 → 2,90 s, celý příjem 6,39 → 5,52 s. Řádky, validace, statistiky a grafy se shodovaly i pro pětiminutová data. [Profil](docs/performance/CSV_DATUM_A_NAPETI.md)
- v0.21.23 z `f915631` nasadily [GitHub Actions #84](https://github.com/Michaltymm/Meteo_webovky/actions/runs/46071261944). Prošlo 505/505 testů Node a dvě kontroly Chromium. Celý příjem silně promíchaných 250k byl v tomto profilu o 3,3 % delší a výstupy zůstaly shodné. Dále METEO-008, pilot převodu připravených CSV polí při 250k: 2 300 → 1 951 ms po znovupoužití části data a jedné normalizaci napětí. `main` je na `2405c5d`. [Pilot](docs/performance/CSV_SERAZENE_USEKY.md#další-měření-parseru)
- v0.21.23 v METEO-008 slučuje existující sestupné úseky CSV a drží stabilní pořadí duplicit. Mobilní Chromium u 250k téměř seřazených řádků naměřil samotné řazení 219 → 30 ms a celý příjem 6,32 → 5,93 s. Výstupy jsou shodné. [Profil](docs/performance/CSV_SERAZENE_USEKY.md)
- v0.21.22 z `6eefb14` nasadily [GitHub Actions #83](https://github.com/Michaltymm/Meteo_webovky/actions/runs/46045411462). Prošlo 503/503 testů Node.js a tři offline kontroly Chromium. Další METEO-008: pilot slučování seřazených úseků CSV při 250k téměř seřazených řádcích 213,5 → 34 ms, promíchaný vstup vyžaduje samostatné ověření. `main` je na `2405c5d`. [Pilot](docs/performance/CSV_RAZENI.md#pilot-využití-seřazených-úseků)
- v0.21.22 v METEO-008/046 dávkuje i regresi hustého výřezu napětí se stejnou třídenní mezí v obou průchodech. Mobilní Chromium při 250k sekundových záznamech 69 → 30 ms v nejdelší úloze, 112 → 144 ms celkem. Predikce i statistiky shodné v šesti scénářích. [Profil](docs/performance/DAVKY_REGRESE_NAPETI.md)
- v0.21.21 z `22cc6f0` nasadily [GitHub Actions #82](https://github.com/Michaltymm/Meteo_webovky/actions/runs/46044662608). Prošlo 501/501 testů Node a tři offline kontroly Chromium. Pilot dávkované regrese napětí při 250k sekundových řádcích zkrátil nejdelší obsluhu 75 → 32 ms, celé dokončení trvalo 150 místo 120 ms. Další krok řeší zachycení časové meze a zrušení práce. `main` je na `2405c5d`. [Pilot](docs/performance/REGRESE_NAPETI_PRUZKUMNIKU.md#pilot-další-etapy)
- v0.21.21 v METEO-008/046 zkracuje třídenní výběr napětí v Průzkumníku pro Sheets a společnou regresi počítá dvěma průchody v původním pořadí. Mobilní Chromium při 250k sekundových řádcích naměřil sestavení řad 80 → 37 ms a nejdelší obsluhu 112 → 67 ms. Predikce i statistiky přesně shodné. [Profil](docs/performance/REGRESE_NAPETI_PRUZKUMNIKU.md)
- v0.21.20 z `440823c` nasadily [GitHub Actions #81](https://github.com/Michaltymm/Meteo_webovky/actions/runs/46043976267). Prošlo 499/499 testů Node a tři offline kontroly Chromium. Pilot napětí v METEO-008: binární třídenní výběr při 250k pětiminutových řádcích 17 → 4,5 ms, dva průchody při sekundových 74,5 → 27,5 ms. Dále ověřit hraniční data a zapojení do skutečného vykreslení. `main` je na `2405c5d`. [Pilot](docs/performance/DAVKY_ROZSAHU_PRUZKUMNIKU.md#další-krok)
- v0.21.20 v METEO-008 dávkuje také otevření období a změnu veličiny od 75k řádků. Mobilní Chromium při 250k naměřil kliknutí Vše 82 → 5 ms, nejdelší úlohu 82 → 30 ms a celé dokončení 82 → 138 ms. Řady i souhrny shodné v osmi scénářích. [Profil](docs/performance/DAVKY_ROZSAHU_PRUZKUMNIKU.md)
- v0.21.19 z `0246b23` nasadily [GitHub Actions #80](https://github.com/Michaltymm/Meteo_webovky/actions/runs/46043160374). Prošlo 498/498 testů Node a tři offline kontroly Chromium. Pilot v METEO-008 naměřil u synchronní obnovy celého rozsahu 250k 109 ms pro teplotu a vlhkost, u hustých dat 126 ms pro napětí. Následuje dávkovaná příprava při otevření dlouhého rozsahu. `main` je na `2405c5d`.
- v0.21.19 v METEO-008 dávkuje potvrzené výřezy Průzkumníku od 75k měření. V mobilním Chromium při 250k klesla nejdelší obsluha potvrzení teploty a vlhkosti z 67,5 na 27,5 ms. Celé dokončení trvalo 102 ms místo 67,5 ms. Graf a souhrny shodné v šesti scénářích. [Profil](docs/performance/DAVKY_POSUVNIKU_PRUZKUMNIKU.md)
- v0.21.18 z `3ea9c35` nasadily [GitHub Actions #79](https://github.com/Michaltymm/Meteo_webovky/actions/runs/46042077645). Prošlo 496/496 testů Node a tři kontroly Chromium. Pilot METEO-008 (250k, CPU ×4) naměřil s dávkami nejdelší práci 54,5 → 23,5 ms a celé dokončení 54,5 → 96 ms. Dále bezpečné rušení dávkované práce při změně dat a výřezu. `main` je na `2405c5d`. [Pilot](docs/performance/VYBER_A_STATISTIKY_PRUZKUMNIKU.md#pilot-další-etapy)
- v0.21.18 v METEO-008 sdílí výběr bodů a statistiky Průzkumníku pro každou veličinu stejný průchod. U 250k měření (390 px, CPU ×4) synchronní obsluha teploty a vlhkosti 95,5 → 69,5 ms, absolutní vlhkosti 94 → 60 ms. Graf a souhrny shodné v osmi profilech. [Měření](docs/performance/VYBER_A_STATISTIKY_PRUZKUMNIKU.md)
- v0.21.17 z `7ad1b86` nasadily [GitHub Actions #78](https://github.com/Michaltymm/Meteo_webovky/actions/runs/45977524767). Prošlo 495/495 testů Node a prohlížečové zkoušky myši, klávesnice i dotyku. `main` je na `2405c5d`. Dále METEO-008, pilot sdíleného průchodu výběrem vzorků a statistikami po uvolnění posuvníku.
- v0.21.17 v METEO-008 zobrazuje okamžité hranice výřezu nad 10k a přepočítá jej po uvolnění. Chromium při 250k (390 px, CPU ×4) naměřil deset obsluh `input` 876,5 → 9 ms a kreslení 10 → 1. Konečný výsledek a statistiky shodné v osmi scénářích. [Profil](docs/performance/POSUVNIK_PRUZKUMNIKU.md)
- v0.21.16 z `879d55d` nasadily [GitHub Actions #77](https://github.com/Michaltymm/Meteo_webovky/actions/runs/45962107921). Prošlo 494/494 testů Node a tři kontroly v Chromium. `main` je na `2405c5d`. Dále METEO-008, oddělit cenu výběru bodů a vykreslení při posunu výřezu Průzkumníku.
- v0.21.16 v METEO-008 počítá statistiky Průzkumníku přímo z původních řádků výřezu. U 250k měření (390 px, CPU ×4) statistiky teploty a vlhkosti 100,5 → 33,25 ms a dočasná pole 500 000 → 0 položek. Shoda řad a souhrnů u všech 12 scénářů. [Profil](docs/performance/STATISTIKY_PRUZKUMNIKU.md)
- METEO-007: ověřena cena plošného uvolnění deseti grafů při odchodu na Moderní přehled 2. U 250k v mobilní simulaci 2,65 MiB JS heap úspory, opětovné otevření Průzkumníku 1 → 231,5 ms. Chování v0.21.15 zachováno. Dále METEO-008, dočasné řady statistik Průzkumníku. [Profil](docs/performance/PAMET_GRAFU.md)
- METEO-056: obnoveny dvě offline regrese analytiky v Chromium 154, včetně devíti karet, tří konfigurací, ovládání nápovědy, uvolnění grafů a původních podkladů baterie. Obě prošly bez chyb stránky, Node 493/493. Aplikace je na v0.21.15. [Spuštění](docs/performance/README.md#prohlížečová-regrese-analytiky-meteo-056)
- v0.21.15: METEO-055 načítá Paho jen pro živý zdroj s konfigurací brokeru. Po dobu načtení sleduje poslední platný kontext stanice a používá stejné SRI. Při 300 ms prodlevě se teplota ze Sheets zobrazila za 501 → 234 ms, požadavky na Paho 1 → 0. Skutečný Paho se simulovaným WebSocketem přijal vzorek nové stanice, nezávisle na čekající Chart.js. Viz [profil](docs/performance/NACTENI_PAHO_MQTT.md).
- v0.21.15 z `8ce330d` nasadily [GitHub Actions #76](https://github.com/Michaltymm/Meteo_webovky/actions/runs/45960076493). Prošlo 493/493 testů Node a čtyři kontroly v Chromium. `main` je na `2405c5d`.
- v0.21.14: METEO-007/055 načítá Chart.js neblokujícím způsobem se stejným SRI. Po dokončení vykreslí aktuální záložku a stanici. Při chybě zůstávají dostupné údaje a stavová zpráva. Při 300 ms řízené prodlevě se teplota v Moderním přehledu 2 zobrazila za 525 → 261 ms, bez prodlevy 296 → 307 ms. Viz [profil](docs/performance/NEBLOKUJICI_CHART_JS.md).
- v0.21.14 z `a556622` nasadily [GitHub Actions #75](https://github.com/Michaltymm/Meteo_webovky/actions/runs/45959295681). Prošlo 491/491 testů Node a pět kontrol v Chromium. Dále METEO-055, neblokující Paho MQTT s odděleným stavem připravenosti. `main` je na `2405c5d`.
- v0.21.13: METEO-008 předává změnu zaměřovací čáry Chart.js místo okamžitého `draw()`. Při 12 pohybech mají sloupce i čáry 24 → 12 vykreslení, srážky v mobilní simulaci 770 → 395 ms v součtu `draw()`. Poloha, data detailu a chování při opuštění plátna se shodovaly. Viz [profil](docs/performance/ZAMEROVACI_CARA_GRAFU.md).
- v0.21.13 z `dc62d35` nasadily [GitHub Actions #74](https://github.com/Michaltymm/Meteo_webovky/actions/runs/45396803270). Prošlo 489/489 testů Node a čtyři kontroly v Chromium. Pilot METEO-007/055 při řízeném zpoždění Chart.js zrychlil zobrazení teploty v Moderním přehledu 2 z 589 na 347 ms. Další etapa ověří neblokující načtení a čekající grafy. `main` je na `2405c5d`.
- v0.21.12: METEO-008 přeskočí obnovu srážkového grafu při přesně shodných dnech a maximech, počet původních měření dál přepočítá. Při 390 px, CPU ×4 a 100k hodinových záznamech shodná obnova 179 → 30 ms. První vykreslení a změny maxima dál vykreslují celý graf. Vypnutí parsování se v aplikačním profilu neosvědčilo. Viz [profil](docs/performance/VYKRESLENI_SRAZKOVYCH_SLOUPCU.md).
- v0.21.12 z `f763a00` nasadily [GitHub Actions #73](https://github.com/Michaltymm/Meteo_webovky/actions/runs/45395936305). Prošlo 488/488 testů Node a dvě kontroly v Chromium. Pilot pro další etapu METEO-008 snížil dvojité kreslení zaměřovací čáry z 24 na 12 volání při 12 pohybech ukazatele. `main` je na `2405c5d`.
- v0.21.11: METEO-008 zrychluje denní maxima srážek v Průzkumníku formátováním při změně místního dne. Při 250k minutových měřeních formátování 250 000 → 175, agregace 131 → 39 ms, první vykreslení v mobilní simulaci 254,5 → 158 ms. Denní hodnoty i statistiky jsou přesně shodné. Dále prověřit vykreslení tisíců denních sloupců. Viz [profil](docs/performance/DENNI_SRAZKY_PRUZKUMNIKU.md).
- v0.21.11 z `040ed05` nasadily [GitHub Actions #72](https://github.com/Michaltymm/Meteo_webovky/actions/runs/45394638946). Prošlo 487/487 testů Node, dvě cílené regrese v pásmu Europe/Prague a dvě kontroly v Chromium. `main` je na `2405c5d`.
- v0.21.10: METEO-007 má dokončený odložený vznik všech základních grafů. Porovnat dny a Přehled se vytvářejí při vykreslení, izolovaný start 2 → 0 instancí. Mobilní profil 100k ušetřil 36–41 ms při startu, první vykreslení bylo o 45–65 ms delší. Hodnoty a souhrny se shodovaly. Grafy dashboardu zatím zachovávají instance po otevření. Viz [profil](docs/performance/KONSTRUKCE_POROVNANI_A_PREHLEDU.md).
- v0.21.10 z `1019cd5` nasadily [GitHub Actions #71](https://github.com/Michaltymm/Meteo_webovky/actions/runs/45393643147). Prošlo 485/485 testů Node a pět kontrol v Chromium. `main` je na `2405c5d`. Další etapa METEO-008 může zrychlit denní agregaci srážek v Průzkumníku.
- v0.21.9: METEO-007 odkládá konstrukci Průzkumníka, izolovaný start 3 → 2 grafy. Mobilní profil 100k ušetřil 10–15,5 ms v konstruktorech při startu. První vykreslení teploty a vlhkosti 97,5 → 126 ms, srážek 193 → 242,5 ms. Hodnoty i statistiky byly shodné. Doběh plné historie vykreslí jen aktivní Průzkumník. Viz [profil Průzkumníka](docs/performance/KONSTRUKCE_PRUZKUMNIKU.md).
- v0.21.9 z `5c22df4` nasadily [GitHub Actions #70](https://github.com/Michaltymm/Meteo_webovky/actions/runs/45392555682). Prošlo 485/485 testů Node a čtyři kontroly v Chromium. Doplňkový profil srážek našel 100 000 formátování data a největší režii v Chart.js. Dále dvě zbývající záložky METEO-007 a rychlejší denní agregace v METEO-008. `main` je na `2405c5d`.
- v0.21.8: METEO-007 vytváří měsíční a roční graf při prvním vykreslení, s připravenými souhrny a vyhrazeným plátnem. Start 5 → 3 instance. Při 390 px a CPU ×4 klesla práce v konstruktorech z 80–83 na 51–52 ms, první vykreslení obou záložek vzrostlo o 20–23 ms. Řady byly shodné. Zbývají Průzkumník, Porovnat dny a Přehled. Viz [profil](docs/performance/KONSTRUKCE_MESICNI_A_ROCNI.md).
- v0.21.8 z `989511a` nasadily [GitHub Actions #69](https://github.com/Michaltymm/Meteo_webovky/actions/runs/45391456858). Prošlo 483/483 testů Node a čtyři kontroly v Chromium. `main` zůstala na `2405c5d`.
- v0.21.7: METEO-008/046 odděluje 500 zobrazených měření od úplného nedávného vstupu trendu napětí. Sheets využívají sestupné pořadí a zachovávají shody na hranici. Mobilní Chromium při 250k: model napětí 144 → 4 ms, první vykreslení 251 → 138 ms. Graf naměřených hodnot a srážek je shodný, predikce odpovídá referenci nad úplným vstupem. MQTT a hybrid ponechávají obecný výběr. Dále METEO-007, odložit konstrukci měsíčních a ročních grafů. Viz [profil](docs/performance/HISTORIE_NAPETI.md).
- v0.21.7 z `58ca3df` nasadily [GitHub Actions #68](https://github.com/Michaltymm/Meteo_webovky/actions/runs/45390502089). Prošlo 483/483 testů Node a dvě kontroly v Chromium. `main` při ověření zůstala na `2405c5d`.
- v0.21.6: METEO-007 vytváří grafy srážek a napětí s připravenými řadami při prvním vykreslení. Izolovaný start 7 → 5 instancí, při 390 px a CPU ×4 v profilu se 100k řádky 108,5 → 78,0 ms v konstruktorech a první vykreslení záložky 134 → 155 ms. Řady se přesně shodovaly. Další krok je výběr historie napětí a regrese z úplného třídenního okna. Viz [profil](docs/performance/KONSTRUKCE_SRAZKY_A_NAPETI.md).
- v0.21.6 z `3e4442c` nasadily [GitHub Actions #67](https://github.com/Michaltymm/Meteo_webovky/actions/runs/45389604376). Prošlo 480/480 testů Node a čtyři kontroly v Chromium. `main` při kontrole zůstala na `2405c5d`.
- v0.21.5: METEO-007 odkládá vytvoření grafu 24 h do prvního vykreslení. Start 8 → 7 instancí. Chromium při 390 px a CPU ×4 naměřil 124,9 → 101,5 ms v konstruktorech při startu a 28,9 → 60,6 ms při prvním vykreslení 400 řádků. Shodné hodnoty grafu, 480/480 Node, vyhrazené místo při 320 px. Dále odložit grafy skrytých záložek. Viz [profil](docs/performance/KONSTRUKCE_GRAFU_24H.md).
- v0.21.5 z `87cf47a` nasadily [GitHub Actions #66](https://github.com/Michaltymm/Meteo_webovky/actions/runs/45347027168). Prošly čtyři cílené kontroly v Chromium včetně devíti analytických karet se 100 000 řádky. Dvě starší kontroly mají známé odchylky od aktuálního UI už ve výchozí verzi, viz profil a METEO-056.
- v0.21.4: METEO-006 omezuje export pro horní lištu vedlejších stanic na šest řádků. U tří živých zdrojů se shodovalo prvních šest CSV záznamů a velikost těla klesla z 1,50–5,21 MB na 481–546 B na stanici. Bez použitelné odpovědi se zkouší původní export. Inkrementální historie dál potřebuje kontrakt revizí a mazání. Viz [profil přenosu](docs/performance/PRENOS_LISTY_STANIC.md).
- v0.21.4 publikována z `9ac7a7a`, 480/480 Node a dvě kontroly v Chromium. [GitHub Actions #65](https://github.com/Michaltymm/Meteo_webovky/actions/runs/45345747406) Success, `main` na `2405c5d`. Následuje METEO-007. Izolovaný start Chromium vytvořil osm grafů s mediánem celkové režie konstruktorů 38,9 ms při 1440 px a 121,3 ms při 390 px a CPU ×4. Největší jednotlivý konstruktor byl graf 24 h (52,3 ms na 390 px a CPU ×4).
- v0.21.3: METEO-004 uchovává ověřený rychlý export Sheets na dvě minuty. Při návratu zobrazí označené uložené hodnoty a síť zdroj znovu ověří. Řízený Chromium test se 300ms prodlevou 333 → 11 ms, jeden požadavek a stejné bajty v obou verzích. Viz docs/performance/RYCHLY_NAVRAT_NA_STANICI.md.
- METEO-056: porovnání podpisů profilů přehledu a obnovy CSV, včetně čitelných mediánů bez limitu závislého na stroji. Ověřeny 2 archivní sady a záměrný rozdíl. 472 testů. Verze aplikace 0.21.2. Viz docs/performance/POROVNANI_PROFILU.md.
- v0.21.2: přehled řadí podle původního místního data a používá stejný souhrn v rámci dne. Osm shodných párů grafů a tabulek. U 250k řazení 1,1 → 0,1 ms, celý přehled 16,8 → 13,5 ms. Viz docs/performance/PREHLED_RAZENI_DNU.md.
- v0.21.1: přehled zachovává datové řady a legendu při změně veličiny či období v rámci stanice. 466 testů, shodné výstupy a smíšené časy. Návrat ze 7 dní na Vše u 250k klesl ze 17,8 na 13,0 ms, změna veličiny ve Vše trvala 14,2 a 16,7 ms. Viz docs/performance/PREHLED_DATOVE_RADY.md.
- v0.21.0: přehled zobrazuje 50 denních souhrnů na stránku. Listování nečte historii a nemění úplný graf. Při 250k a změně veličiny 47,7 → 17,7 ms, vložení tabulky 10,8 → 0,8 ms. 465 testů a 16 párů shodných úplných výsledků. Viz docs/performance/PREHLED_STRANKOVANI.md.
- v0.20.9: METEO-008 zrychluje první výpočet hodinových statistik. Místní hodina a posun vůči UTC se sdílejí pro záznamy se shodným časem. 463 testů a 12 párů shodných modelů v Chromium. Medián u 250k hustých řádků s duplicitami 27,4 → 13,0 ms, u jedinečných časů 26,8 → 23,8 ms. Viz docs/performance/HODINOVE_SKUPINY.md.
- v0.20.8: METEO-008 přeskočí opakované sestavení grafu přehledu podle popisků, všech tří řad, jednotky a barvy. Tabulka reflektuje změny počtů. 463 testů, Chromium tří stanic včetně legendy, motivu a změny velikosti. 16 shodných dvojic podpisů grafu a tabulky. Opakovaný přehled 250k 17,5 → 9,4 ms, změna veličiny 45,2 → 50,9 ms. Další měřený cíl jsou hodinové statistiky hustého dne. Viz docs/performance/PREHLED_GRAF_UPDATE.md.
- v0.20.7: METEO-008 localeformatter reuse a přesná DOM gate tabulky overview, bez markupcache;459/459Node+11/11focus,actual3stanice/mobil/identityřádků prošel.16párů plných graf/tableSHA shodných, pevný30d čas. Repeat250k93,8→24,4ms, change100k22,2→31,8ms pomalejší, viz docs/performance/PREHLED_RENDER.md. Dále ověřit zbytečné stejné Chart.update vs units/data/legend/theme/resize, celé008Rozpracováno;084blokované.
- v0.20.6: METEO-008 průběžné přesné denní souhrny overview bez vals polí, Sheets binární časové meze, MQTT/both plný predikát, datum jen při změně dne.455/455Node+8/8focusDST3zóny,3stanice actualUI/T/RH/P/mobil prošly;8párů modelovýchSHA shodné. Regular250k79,9→27,1ms, dense49,9→4,7ms. Viz docs/performance/PREHLED_DENNI_SOUHRNY.md. Dále rozdělit HTML/DOM dlouhé tabulkyVše vsChart čas, pak další úprava; celé008Rozpracováno,084blokované.
- v0.20.5: METEO-008 profil hourly/annual/overview cold/warm; levnější getTime aritmetika ročního čítače, bez změny algoritmu/stability/Date vítěze.448/448Node,3stanice actual roční UI,8párů všech modelů SHA shodné. Annual dense250k208,5→36,6ms, regular250k39,7→5,4ms; synchronní stále. Viz docs/performance/ROCNI_CASOVE_PREVODY.md. Dále buildTempOverview regular250k~90ms s původními sumami/okrajovým dnem/filtry, celé008Rozpracováno;084blokované.
- v0.20.4: METEO-008 velký aktivní Sheets sort po dávkách, descending/equal fastpath; přímé/malé/cizí/MQTT/both native.446/446Node, Chromium3konfigurace/12k/abortsort/mobil prošel.12párů pořadí +4páry plných řádků/reportu SHA shodné.250kunordered část92,8→6,4ms za cenu celkusortu507,6ms; VM blok140,39→13,01ms, pipeline2416,52→2745,86ms. Viz docs/performance/CSV_MERGE_PO_DAVKACH.md. Dále měřit cache miss ročních/hodinových statistik a přehledu teplot; celé008Rozpracováno,084blokované.
- v0.20.3: METEO-008 přesné agregace velkého Sheets CSV před commitem po dávkách; soukromý snapshot/atomická cache, abort a midnight guard, malá/MQTT/both sync.440/440Node,8nových; Chromium3konfigurace/12k/mobil/touch prošel.4páry plných SHA všech dat/statistik/grafu shodné. UI250k29,4→3,7ms, celá obnova1730→1971,7ms; izolované části6,8→1,9ms za cenu celku86,6ms. Viz docs/performance/AGREGACE_PO_DAVKACH.md.008zůstáváRozpracováno, dále nativní CSVsort/přímé cache miss/hourly/annual/Chart dle profilu;084blokované.
- v0.20.2: METEO-008 výběr24h Sheets bez opakovaného sortu, tie skupiny stabilní, MQTT/both fallback beze změny.432/432Node;24 izolovaných profilů a16profilů celé obnovy,8párů všech plných SHA shodné. Dense250k výběr5,10→1,25ms, ties250k24,45→0,40ms; celá obnova není obecně rychlejší. Viz docs/performance/RAZENI_VYREZU_24H.md. Dále přesné agregace/kooperativní atomická cache, celé008Rozpracováno;084stále blokováno.
- v0.20.1: METEO-008 dílčí checkpoint kooperativní přípravy24h hotový; 430/430 Node, Chromium/3konfigurace/shoda bodů, profil1k–250k. U250k nejdelší část103,7→6,3ms za cenu delšího celku103,7→197,6ms. Synchronní výběr/sort/agregace/Chart dále, celé008 Rozpracováno. Viz docs/performance/KOOPERATIVNI_24H.md. ESP084 stále blokováno.
- v0.20.0: na zadání nová samostatná čtvrtá karta Moderní přehled 2 (#moderni2), minimalistický T/RH/P/V panel, stanice/time/status bez grafů/tabulek/astronomie/duplicitní diagnostiky. Existující store/CFG/formatter/status, O(1), nuly vs null zachované, chyby/future/invalid a MQTT receipt čas zůstávají viditelné. Žádný nový fetch/poll/Chart. Reset maže staré hodnoty/datetime; router/back/reload, návrat původních tabů/preferencí, no-IO i late refresh guard. Mobilní společná navigace4odkazy ve2řadách/2sloupcích,44px cíle a16px select.426/426 Node (7nových); skutečný Chromium/3konfigurace,27rozložení/témat, vizuální snímky, chyby/barvy/navigace/reset a původní mobile-layout harness prošly. Viz docs/MODERNI_PREHLED_2.md.010 obecně Rozpracováno,011 stále hotové; nepřidávat nové prvky bez zpětné vazby. Výkonový checkpoint008 a blokované ESP084 beze změny. Jen codex-dev;013cea6/Actions #50/43432871400 Success (build39s/deploy10s/celkem59s), main stále2405c5d; evidence na konci etapy.
- v0.19.1: METEO-033/24h hotové (hlavní i moderní), nejvýše794 původních řádků v rozpočtu800 ze společného min/max/null T/RH/Td výběru; malá cesta celá. Per-metric breakBefore zachovává i vynechané null/>3h mezery, veřejné segment styling + izolované markery, původní tooltip. Store/časový výběr/0/null/duplicity/stats/konfigurace/IO nezměněné.419/419 Node (7nových, nezávislý oracle/100historií/250kProxy), actual IO/Chart.js/3konfigurace/12k/320–1440px/obě témata a původní CSV browser prošly.9čerstvých profilů (obě varianty po přerušení), plné SHA řádků/statistik/reportu/původních měření shodné, grafový hash se záměrně mění.100kdense601 místo86401 vzorků, Chart44,5→10,6ms, UI86,2→61,6ms; CPU×4 UI377→223,2ms. Příprava100k30,8→38,6ms, malé dense1kUI9,6→13,1ms: bez obecného claimu16ms/INP/RAM. Viz docs/performance/24H_MINMAX.md. Dále008 kooperativní příprava velkého24h výřezu s dirty/visibility/aktuální relací; neopakovat hotový sampler/časovou osu/parser/IO.084 stále BLOCKED firmware/API. Jen codex-dev;95cadd4/Actions #49/43426309964 Success (build40s/deploy9s/celkem58s), main stále2405c5d; evidence na konci etapy.
- v0.19.0 (2026-11-05), nové zadání METEO-084: ⚙ → Nastavení meteostanice, nativní dialog, tři samostatné lokální koncepty intervalu měření a export návrhu JSON. CFG.interval/zdroje/firmware se nemění. Uložení neznamená odeslání do ESP; chybějící identita/deska/firmware/kontakt/aplikovaný interval nejsou domýšlené. Web je pouze čtecí statický Pages, aktuální FW ani zápisové API zde nejsou. Skutečné vzdálené ovládání BLOCKED do dodání zdrojů/kontraktu, otázka odeslána uživateli. Viz docs/NASTAVENI_ESP.md: desired/applied verze, změna=1 do potvrzení použití, pozdní ACK nesmí ztratit novější verzi, autentizace serveru a oddělení zařízení. Nejprve navázat kontraktem s ESP32_Code a testovací stanicí; nepokládat koncept za hotovou komunikaci. 412/412 Node + skutečný browser prošly; a8a7938/Actions #48/42057761809 Success. Výkonový checkpoint033 zůstává odložený novým zadáním.
- v0.18.13 (2026-10-29): checkpoint036/24h dokončen. Hlavní/moderní graf na skutečné lineární epochové ose, původní tooltip datum/sekundy/UTC offset, přímé segmenty, null a >3h mezery přerušené; osamocené body marker z cached segmentů. Všechny původní body/pořadí/0/null a plné statistiky zachované, žádná nová interpretace legacy CSV zóny ani request/dependency.407/407 Node (7nových), skutečný IO/Chart.js/3konfigurace/12k/320–1440px/obě témata včetně pixelů, mouse/touch/legendy/DST/single/empty a původní CSV browser prošly.9 před/po profilů, všechna SHA řádků/statistik/reportu/původních měření shodná; nový formát grafu mění jeho hash. Hustých100k UI258,3→98ms, CPU×4 936,7→378,7ms; pravidelných100k UI20,3→21,5ms, load728,6→778,1ms. Bez claimu16ms/INP/RAM/obecného zrychlení. Viz docs/performance/CASOVA_OSA_24H.md.036 proostatní category grafy a008 Rozpracováno,033 průzkumník stále hotový. Dále033 bounded min/max24h všechT/RH/Td s původními extrémy/null/gap/tooltipy; neopakovat hotovou osu/parser/výběr/IO. Jen codex-dev;715d96b/Actions #47/40833390781 Success (build40s/deploy9s/celkem58s), main stále2405c5d; evidence na konci etapy.
- v0.18.12 (2026-10-28): splněn checkpoint METEO-008/líné24h. Jeden IO na stávající canvas, geometry/page/tab/hidden/store guard, žádný zachycený starý snapshot nebo další timer. Dirty zůstává do viditelnosti; invalidace zastaví animaci/skryje starý graf bez změny plochy, po úspěchu se ukáže. Resume používá existující handler, motion/ruční resize nepočítají skrytý graf. Fallback bez/selhaného IO synchronní; přímý buildCharts zůstává explicitní API.400/400 Node (8nových), nový skutečný IO/3konfigurace/12k/320–1440px/obě témata a CSV/data-status browser prošly.13před/po scénářů, všechna plná SHA řádků/statistik/reportů/grafu přesně shodná. Offscreen dense250k UI245,7→21,6ms, CPU×4/dense100k978,8→44,1ms; offscreen0Chartupdate, visible1. Viditelný dense100k UI267,1ms, jednotlivý pozdější draw250k231ms: cena kreslení se přesouvá, není vyřešená16ms/INP ani obecná RAM úspora. Viz docs/performance/LAZY_24H.md. Celé008 Rozpracováno. Dále036 skutečná časová osa24h/původní tooltip, potom033 min/max redukce pro24h; hotový parser/výběr/viditelnost neopakovat. Jen codex-dev; Actions #46/40778961209 Success prof5603cd (build27s/deploy25s/celkem60s), main stále2405c5d; evidence na konci etapy.
- v0.18.11: dokončena mobilní UX etapa horního bloku (METEO-010/011), do767px, bez změny desktopové geometrie.392/392 Node,66nových rozložení a původní data-status browser prošly. Actions #45/40692186783 Success pro78a0876. Viz docs/MOBILNI_ROZVRZENI.md a poslední etapu. Při pokračování výkonu navázat008/líné kreslení24h, neopakovat tuto mobilní etapu.
- v0.18.10 (2026-10-28): další malá část METEO-008 hotová, celé ID Rozpracováno. Skutečný browser fetch/CSV/commit profil oddělil DOM/agregace/Chart; v hustých250k převažuje kreslení. 24h Sheets graf používá původní historyRangeBounds + slice jen okna a stabilní číselný sort, nikoli kopii/filter celého store. Všechny body/popisky/T/RH/dew/duplicity/0/null/stats beze změny. MQTT/both má plný predikát kvůli posunu hodin/budoucím CSV; bez změny streamu nebo parseru.392/392 Node,7nových v current-chart-range, actual12k browser/3konfigurace/320–1440px prošel, bez pageerror/socketů.10před/po scénářů (1k–250k regular/dense,100kCPU×4), všechny celé SHA řádků/statistik/reportů/grafu shodné.250kregular příprava4,6→0,3ms, UI29,4→28,8ms; dense příprava45,7→22,5ms/UI286,3→250,5ms. Celková obnova není obecně rychlejší (regular250k1737,8→1878ms), bez claimu16ms/INP/RAM. Viz docs/performance/OBNOVA_PREHLEDU.md. Dále líné překreslení24h karty podle viditelnosti, dirty+station/data guard; samotné kreslení dense100kCPU×4 stále787,1ms. Neopakovat parser ani hotový výběr. METEO-033/036 sampling/praváčasováosa a streaming dále. Pouze codex-dev; Actions #44/40689748473 Success pro588c8fa (build38s/deploy10s/celkem56s), main stále2405c5d; evidence na konci etapy.
- v0.18.9 (2026-10-28): na výslovné UX zadání podle mobilního obrázku zpřehledněn panel METEO-009/010. Nativní Stav dat je při načtení zavřený; přesné časy/přenos/rozsah/počty/diagnostika pod šipkou, stručné stáří a chyba/budoucí/neplatný čas viditelné stále. Nevyužité zdroje skryté, ovládání nad počasím zachováno, min.44px. Parser/data/časový kontrakt/statistiky/načítání beze změny, O(1), bez requestů/grafů/timerů navíc.385/385 Node,4nové regrese; skutečný Chromium154/3konfigurace/3pohledy/2témata/320–1440px +12MQTT rozložení, Enter/Space/touch, varování při zavření a uzavření nápovědy prošly. Jen codex-dev. METEO-009 zůstává Dokončeno, obecné010 a008 Rozpracováno. Dále navázat již uloženým checkpointem008: skutečný browser commit/refreshUI velkého CSV (DOM/agregace/Chart); hotový parser/comparator ani UX etapu neopakovat. Actions #43/40672200823 Success pro1841318 (build31s/deploy46s/celkem88s), jen codex-dev; main stále2405c5d. Podrobnosti na konci etapy, živé služby/fyzický Safari neověřeny.
- v0.18.8 (2026-10-26): další část METEO-008 hotová, celé ID Rozpracováno. Sdílený CSV row parser řadí b.ts.getTime()-a.ts.getTime() místo implicitního Date převodu; platné Date už ověřené, původní nativní stabilní sort/objekty/senzory/reporty/scheduler/guardy beze změny. Žádná kopie historie/cache/request/schéma navíc.381/381Node,6nových s původním comparator oracle/identitou/frozen řádky/Dates/100náhodnými historiemi/roky1000–9999/sekundami/epochou/DST3zón. Před/po6scénářů přesně shodné SHA dat/reportu. Unordered100k sort310,05→51,67ms,250k1072,5→152,93ms; maxsledovanévolání316,77→59,28 a1079,77→156,21ms. Equal250k sort35,69→9,92ms, ale celýpipeline2183,24→2580,78ms; netvrdit obecné celkové zrychlení/16ms/INP/RAM. Sort nadále souvislý, profil VM nahrazujeUI. Baseline db085ab, viz docs/performance/CSV_RAZENI.md. Dále skutečný browser commit/refreshUI velkého CSV: oddělit DOM/agregace/Chart, nezopakovat hotový parser/comparator/grafy; další sort/worker až dle dopadu. Chromium154/12k unordered/3konfigurace/320–1440px prošel, stabilní note-páry/V0null/abort vobou fázích, bez pageerror/socketů. Jen codex-dev; Actions #42/40342111776 Success proc32a25c (build44s/deploy24s/celkem78s), evidence na konci etapy. main stále2405c5d.
- v0.18.7 (2026-10-25): další část METEO-008 hotová, celé ID Rozpracováno. parseHistoryRowSteps sdílí původní filtraci/převod/validaci, yield po256řádcích; sync API dokončí stejný generátor. Aktivní Sheets≥262144UTF16 s timing používá sdílený runCSVStepsAsync pro lexer i validaci, workSlice~8ms/max64,0msfrontu. Soukromé průběžné reporty, atomickýstore/report/fullLoaded/cache/callback; abort/generačníguard voboufázích/poawait včetně výsledku předcommitem. Parse.ms CPU bezfronty, runs1/export/error. Malé/přímé/cizí/MQTT/both synchronní. Nativní sort NEMĚNĚN a stále souvislý.375/375Node,8nových testů filtrování/validace/reportů/yearState/logických pozic/stability/abortu/chyby; původních10lexerových zachováno, jen testovacídrain zohledňuje druhou fázi. VM před/po250k maxsledovanévolání1906,76→40,14ms, celek2073,35→2010,67ms; sort33,05→33,71ms. Neuspořádané100k blok997,92→242,61ms, sort261,56→238ms.5SHA úplných dat/reportů shodných. Žádný obecný claim rychlejšího celku/16ms/INP/RAM. Chromium154/12k/3konfigurace/320–1440px prošel včetně private report/filtervalidationabortu, bez pageerror/socketů; živé služby/fyzické iOS neověřeny. Baselineb6e84e6, viz docs/performance/CSV_VALIDACE.md. Dále náklady Date převodů v nativním comparatoru, nejprve ověřit numerické timestampy při zachování stability; vlastní sort/worker až podle měření. Lexer/validaci/grafy neopakovat. Jen codex-dev; Actions #41/40224596645 Success pro3a9ebe3 (build24s/deploy9s/celkem40s), evidence na konci etapy. main stále2405c5d.
- v0.18.6 (2026-10-25): první část velkého CSV v METEO-008, celé ID Rozpracováno. parseCSVSteps je původní lexer+yield po8192průchodech znaky; syncparseCSV dokončuje stejný generátor. Aktivní Sheets obnova s timing a≥262144UTF16 používá parseCSVAsync, existující workSlice~8ms/max64kroků a0ms frontu. Malé/přímé/cizí aMQTT/both synchronně. parseHistoryRows odděluje původní validaci/převod/filter/sort, ZATÍM SOUVISLE. Abort relace ihned ruší timer/iterator/listener a settle null; guard před/po dávce/poawait, bez částečného store/report/fullLoaded/cache/callback. Parse.ms sčítá CPU bezfronty, runs1/export včetně lexchyby.367/367Node,10nových testů úplných řádků/reportů/rušení/A→B→A/lateerror/uvozovekUnicodeCRLF nahranici/časování/coalescing. VM před/po250k sledované syncvolání2036,78→1878,69ms, celýpipeline2039,23→2033,67ms; maxlexdávka medián8,52ms. Všech4SHA úplných dat/reportů shodných. Validace stále~1,9s, celý parser NENÍ plynulý ani obecně rychlejší, žádný claim INP/úsporyRAM. Baselineef75168, viz docs/performance/CSV_LEXER.md. Dále dávkovat filter/validaci parseHistoryRows se zachováním logických pozic/yearState/čítačů; sort změřit zvlášť. Grafové etapy a lexer neopakovat. Chromium154/12k/3konfigurace/320–1440px prošel, atomický commit/sdílení requestu/navigace/stationabort, bez pageerror/socketů. Jen codex-dev; Actions #40/40190011963 Success prob952b31 (build30s/deploy25s/celkem62s), evidence na konci etapy. main stále2405c5d.
- v0.18.5 (2026-10-25): další část METEO-008 hotová, celé ID Rozpracováno. analyticsHeatCells odděluje původní agregaci T/RH od UI; existující localDayBounds/historyRangeBounds pro každý z≤14dnů, nejstarší záznamy první, getHours jednou, žádný localDateKey v řádkovém průchodu. O(d log n+k), stejná omezená paměť buněk, bez kopie řádků/cache/requestů navíc. Součty/count/min/max/0/null/duplicity/částečné dny/DST přesně zachované; cache/detail/metrika/stránkování/škála beze změny.250k dense agregace42,1→23,6ms, celý cold42,7→24,3ms; regular2,4→0,8ms a4→2ms. CPU×4/100k dense agregace79,1→38,2ms, celek81,8→43,3ms. Teplá cesta nezrychlena; žádný claim16ms/INP/RAM. Všech10SHA buněk přesně shodných.357/357Node,7nových s původní referencí/100náhodnými historiemi/250kProxy/DST4zón včetně půlhodinové. Baseline8e23702, viz docs/performance/HEATMAPA.md. Dále velký CSV parser podle existujících měření CASOVANI_OBNOVY (~1,7s250k), rozdělit po malé ověřitelné části s limity/čítači/generačními guardy; neopakovat hotové model/párování/noc/vyhlazení/heatmapu. Případné dávkování hustých grafů a streaming/nezávislé rozsahy dále. Rozšířený Chromium154 prošel100k/9grafů/3konfigurace/zoom/PNG/320–1440px/obě témata, navíc přesné buňky/klávesnice/metrika/cache/stránky/detail bez requestů, žádný pageerror/socket. Jen codex-dev; Actions #39/40146173307 Success proa05fb8b (build28s/deploy11s/celkem47s), evidence na konci etapy. main stále2405c5d.
- v0.18.4 (2026-10-24): další část METEO-008 hotová, celé ID Rozpracováno. analyticsMoving pro T/tlak počítá původní 5měřicí průměry a stejný single-metric min/max/gap sampling v jednom průchodu;199košů, oba endpointy, první shody/mezery, ≤600bodů, bez pole n bodů. Pořadí součtů/odečtů, nuly/null/duplicity/>3h a úplné statistiky/modelové memo zachované. Pomocně O(limit), čas stále O(n) synchronně. Před/po250k T regular36,3→28,8ms, dense53,6→24ms; tlak32,4→22,3 a37,6→20,9ms. CPU×4/100k T64,3→59,4 a73→54,4ms; malé T/10k mírně pomalejší. Odhad alokací250kT29,28→16,30MB a25,75→16,73MB; není peak/RSS nebo důkaz celkové úspory RAM. Všech10časových +2alokační SHA shodných.350/350Node,8nových v analytics-moving (původní algoritmus+obecný sampler,150náhodných T/tlak historií,250kProxy právěnčtení/frozen zdroj). Rozšířený Chromium154/100k/9grafů/3konfigurace/zoom/PNG/320–1440px/obě témata prošel, včetně obou smoothing ovladačů/memo/plných souhrnů bez requestů; žádný pageerror/socket. Baselinef47c9d2, viz docs/performance/VYHLAZENI.md. Dále heatmapové buňky podle již uložených profilů, případně oddělit agregaci/plátno; neopakovat hotový model/párování/noc/vyhlazení. Parser, nezávislé rozsahy a streaming dále. Pouze codex-dev; Actions #38/40100574221 Success pro1aff09c (build30s/deploy30s/celkem67s), evidence na konci etapy. main stále2405c5d.
- v0.18.3 (2026-10-24): třetí malá část METEO-008 hotová, celé ID Rozpracováno. Profil heatmapy/vyhlazení/noci vybral zbytečný plný průchod noční analýzy. Vzestupný původní model, dvě binární inkluzivní meze, průchod jen západ–východ: O(log n+k), O(1) pomocně, bez cache/requestů/nového plánovače. Duplicity/nuly/null/mezery>3h/astronomie/DST/text/částečná noc zachované. Před/po250k regular32,7→0,1ms, dense68,6→12ms, celá hustá noc85,9→36,3ms; CPU×4/100k regular63,6→0,8ms, celá hustá noc156,1→61,9ms. Hustá noc zůstává synchronní O(k), žádná záruka16ms/INP. Všech12přesných SHA shodných.342/342Node,10nových testů/reference/100náhodných historií/DST3zón/Proxy250k<200čtení. Opravena jen testovací fixture visibleDay, selhání data-status potvrzeno i na původním HTML; produkční visibility beze změny. Viz docs/performance/NOCNI_ANALYZA.md. Baseline0f2ad15, pouze codex-dev. Dále navázat na již provedený profil volitelného vyhlazení a jeho plné dočasné pole; neopakovat model/porovnání/noční výběr. Rozšířený Chromium154/100k/9grafů/3konfigurace/zoom/PNG/320–1440px/obě témata prošel, včetně přesného nočního textu/memo bez requestů; žádný pageerror/socket. Actions #37/40072329934 Success pro a9cfa0a (build33s/deploy11s/celkem52s); evidence na konci etapy. main stále2405c5d.
- v0.18.2: druhá část METEO-008 hotová, celé ID Rozpracováno. Velké porovnání pro Sheets/společný výřez má samostatný comparisonJob až nad hotovým modelem. Stejný workSlice~8ms/max64kroků; matcher kontrolní body512, filtr/sampling1024, synchronní API dokončí stejné generátory. Pravidla10min/nejbližší/dřívější/one-to-one/duplicit a plné statistiky zachované. Snapshot cache/source/model/context/domain/loading/errors, atomický commit; invalidace/odchod/skrytí ruší, změna cizí cache zneplatní/restartuje viditelnou kartu. Busy/PNG jen karta8, ostatní model/grafy/cizí fetch zůstávají.332/332Node včetně11nových, skutečný Chromium100k/9grafů/3konfigurace/zoom/PNG/320–1440px +info harness prošly, bez pageerror/socketů. Přesné podpisy datasetů i nezaokrouhlených match výsledků před/po shodné.250k/+5s blok149,5→8,5ms, celek149,5→281,8ms; CPU×4/100k blok266→9,6ms, celek266→445,2ms. Menší blokování, nikoli celkové zrychlení; viz docs/performance/POROVNANI_STANIC.md. Baseline9fd455b. Dále profil heatmapy/vyhlazení/noční analýzy; velký CSV parser a streaming/nezávislé rozsahy dále. Jen codex-dev.
- v0.18.1: první část METEO-008 hotová, celé ID Rozpracováno. Společný Sheets výřez od10k vybraných řádků připravuje jeden model v dávkách ~8ms/max64kroků; kontrolní body po1024položkách, stejné generátory pro synchronní API i UI. Kopie referencí/úplný souhrn/gapy/minmax/XY, přesné pořadí výpočtů zachováno. Rušení na každou invalidaci/odchod/skrytí, guard identity/context/source/length/domain; žádný částečný commit. Busy skrývá staré plátno, čistí staré heat detaily a vypíná PNG do překreslení. Malé/nezávislé a MQTT/both zůstávají synchronní kvůli riziku opakovaného rušení streamem.321/321Node (včetně13nových cílených), nový skutečný Chromium harness100k/9grafů/3stanice/PNG/zoom/320–1440px prošel. Před/po modelu250k: nejdelší blok389,6→10,7ms, celé dokončení389,6→685,6ms; CPU×4/100k834,4→20,1ms blok a834,4→925,2ms celek, přesně stejné podpisy celých souhrnů/bodů. Bez tvrzení rychlejšího celého webu/INP. Viz docs/performance/ANALYTICKY_MODEL.md. Baselinefcdcbba; dále podle profilu rozdělit první přípravu porovnání stanic. Velký CSV parser, night/smoothing/heatmapa, nezávislé výřezy a streaming snapshot dále.
- v0.18.0: METEO-050 DONE v rozsahu provozního panelu CSV/časování/MQTT. Živé zprávy mají lokální čítače obsloužených/uložených/odmítnutých a 8 pevných důvodů, chyby aplikace oddělené včetně selhání po uložení. Limity, číselná pravidla, duplicity i nulové/chybějící senzory zachovány. Reconnect drží čítače, reset/změna stanice čistí, staré callbacky ignorovány; metadata bez payloadu/topicu/hostu/chyb. MQTT ponechá otevřenou jen diagnostiku; původní podklady dál zavírá. 308/308 Node (12 nových), Chromium: 24 původních +12 MQTT layoutů, bez pageerror/socketů; původní tři konfigurace zůstávají Sheets. Před/po skutečného handleru 1k–250k: bez prokázaného zrychlení, metadata 310 B JSON, žádný scan historie. Viz docs/MQTT_DIAGNOSTIKA.md a docs/performance/MQTT_DIAGNOSTIKA.md. Baseline068db56, pouze codex-dev. Dále METEO-008 podle existujících měření; log/export METEO-064, fyzikální kvalita METEO-047 a živý broker dále neověřené.
- v0.17.0: další část METEO-050 hotová — stejné ⓘ nově ukazuje jediný snapshot poslední dokončené Sheets obnovy: celý čas, přenos včetně těla a retry, parser a synchronní commit/refreshUI/full-load callbacky. performance.now, žádné vymyšlené časy bez platného časovače. Nezměněný export má nové měření přenosu a 0 běhů parseru/UI („Neproběhlo“), starý parser report se nepřepisuje. Report se publikuje jen pro aktuální generaci, reset jej vyčistí; UV/overview/cizí historie/MQTT jej nemění. 296/296 Node včetně 12 nových deterministických regresí a rozšířený skutečný browser prošly. Viz docs/CASOVANI_OBNOVY.md a docs/performance/CASOVANI_OBNOVY.md. Baseline d1d42a4, pouze codex-dev. Dále METEO-050: počty/důvody MQTT odmítnutí; velký synchronní parser stále METEO-008.
- v0.16.1: první část METEO-050 hotová — ⓘ u načtené historie ukazuje čítače posledního CSV rozboru, odmítnutí s kódy DATE_MISSING/DATETIME_INVALID a nejvýše 8 logických pozic, dostupnost 7 veličin a čas/rozsah rozboru. Původní pravidla parseru, duplicity, null/nuly a statistiky zachovány. Report neobsahuje raw hodnoty/poznámky/URL; syntaxe/limit jsou obecné kódy bez neúplných součtů. Jen aktivní generační kontext, reset a nezměněný export zachovávají správnou evidenci. Čistý parseHistoryCSV cizích stanic report nevytváří. 284/284 Node, cílený browser a info harness prošly; viz docs/VALIDACE_CSV.md a docs/performance/VALIDACE_CSV.md. Baseline 33557f2, pouze codex-dev. METEO-050 zůstává rozpracované; dále časování transport/parser/render a MQTT čítače.
- v0.15.0: METEO-009 DONE — společný panel stáří záznamu, posledního úspěšného přenosu a načtené historie ve všech třech pohledech. Sheets úspěch znamená přijatý platný export (i nezměněný), MQTT čas znamená příjem platné zprávy, ne čas čidla. Chyba ponechá data/poslední úspěch; station generation guard a reset zabrání přenosu evidence mezi stanicemi. O(1) aktualizace přes stávající minutový timer/visibility, bez dalších fetch/grafů a bez změny statistik. 273/273 Node, cílený browser, moderní a info harness prošly. Viz docs/STAV_DAT.md a docs/performance/STAV_DAT.md. Baseline 5dca29d, pouze codex-dev. Další etapa METEO-050; explicitní zóna/známý měřicí plán zůstávají METEO-048/027/045.
- v0.14.0: METEO-011 DONE v rozsahu7volitelných senzorových karet. Moderní přehled má „Upravit karty“, uložený výběr po stanici (meteoModernCards, schema1, devprefix), bezpečné defaulty/validaci, session fallback a obnovení všech. Klasický přehled vždy7karet. syncModernCards se volá přes syncModernStation při vstupu/updateUI/refresh a používá podpis pro omezení DOM. Data a grafy beze změny; žádné fetch ani nové Chart. Skrývání zavře infoPopover a pendingInfoTrigger,1500ms nápověda zachována.263/263Node + moderní a info Chromium harnessy prošly. Viz docs/MODERNI_PREHLED.md a docs/performance/MODERNI_KARTY.md. Výchozí revize4a88d7e, pouzecodex-dev.
- v0.13.1: hover nápovědy má jednotný dwell 1500 ms. Odjetí, přechod na jinou ikonu, Escape, scroll, resize, skrytí stránky a invalidace ruší čekání. Kliknutí/dotyk/klávesnice jsou okamžité. 254/254 Node testů včetně 3 nových časovačových regresí a rozšířený Chromium harness prošly; rychlé přejetí a aktivní→čekající ikona ověřeny.
- v0.13.0: společná nápověda ⓘ nahrazuje tlačítka podkladů minima/maxima, 17 vysvětlujících sekcí a původní srážkové otazníky. Jediný panel v body, přesun původního DOM bez klonování; živé poznámky, tabulky i ovládání zachované. Hover/odjetí, dotyk, fokus/Enter/Tab/Escape; zavření při navigaci, scrollu mimo panel, resize a invalidaci dat. Ověřeno 251/251 Node testů + scripts/check-info-browser.cjs v Chromium 153 (řízené CSV/UV, skutečné Chart/Paho se SRI), 1440/390/320px, obě témata/přehledy/analytika, bez pageerror a bez dodatečného fetch/Chart při otevření nápovědy. METEO-010/011/012/030/063 dílčí UI; širší úkoly zůstávají otevřené. Fyzický Safari/iPhone neověřen.
- v0.12.0: třetí horní stránka Moderní přehled (`#moderni`) je alternativní design celého dashboardu. `currentPage=modern` používá původní page-main, společný DOM/store/grafy a všechny dolní záložky; žádné duplikované ID, druhé grafy, fetch/polling při přepnutí. CSS pouze body[data-view=modern], atribut přežije setTheme. syncModernStation bezpečně naplní výběr stanic při vstupu/updateUI/refresh. Původní #prehled a #analytika zachovány, Back/Forward/direct URL testované. Viz docs/MODERNI_PREHLED.md; METEO-011 částečně realizováno, personalizace karet dále.251/251Node testů a oba Chromium browser harnessy prošly.
- Bezpečnostní závěry: [docs/SECURITY_AUDIT.md](docs/SECURITY_AUDIT.md), 5 potvrzených podmíněných nálezů opraveno; 246/246 Node testů a Chromium regrese prošly. Infrastruktura, striktní CSP, úplná modernizace archivu a fyzické Safari/iOS zůstávají mimo ověřený rozsah. Nasazení viz SECURITY_ROADMAP.
- Bezpečnostní série: [docs/SECURITY_ROADMAP.md](docs/SECURITY_ROADMAP.md); etapy 1–10 dokončeny v dostupném rozsahu, otevřená externí ověření uvedena zvlášť. SEC-001/002: konfigurace validovaná před resetem, jen podporovaná pole, odolné předvolby při blokaci/poškození. 7 nových + 34 souvisejících regresí prošlo. Soukromé nálezy mimo repozitář.
- Aktualizováno 2026-10-23; práce výhradně na `codex-dev`, výchozí revize této etapy `9fd455b`; původní audit `fbb9659`. Ověřuj proti kódu.
- Verze webu: 0.18.2 v hlavičce `#appVersion`; stručná historie vydání v `RELEASE_NOTES.md`, pravidla v AGENTS.md.
- Statický český dashboard tří meteostanic; aktivní aplikace je kořenový `index.html`.
- HTML obsahuje CSS, konfiguraci, CSV parser, výpočty i všechny grafy; žádný framework/build/npm manifest.
- Node.js `server.js` pouze poskytuje soubory; data nestahuje ani neukládá.
- Start: z kořene repozitáře `node server.js` (port 8080); ověřeno Node 24.19.0.
- `config_praha_baterie.json`, `config_praha_okno.json`, `config_stanice3.json` odpovídají indexům 0–2.
- Google Sheets → CSV → `parseAndStore` → sestupně řazené `store.rows` → `refreshUI` → aktivní záložka.
- Chart.js 4.4.0 z jsDelivr; Paho MQTT 1.1.0 z cdnjs; UV z Open-Meteo.
- Nastavení přes `preferences`: hlavní web zachovává klíče `meteoStations`, `meteoActiveIdx`, `meteoTheme`; `/dev/` přidává prefix `meteoDev:`.
- Quick load načítá 400 řádků; `ensureFullData` spouští historii na vyžádání.
- `Git/MQTT_webovky/index.html` je odlišná starší stránka; její účel jako archivu není potvrzen.
- `Navrhy_Vylepseni.md` je audit Opusu s aktuální tabulkou realizace; pozor na odlišná Wxx ID workspace auditu (B.2).
- AUD-001 DONE: server omezuje veřejné cesty i reálné cíle symlinků; 6 regresních testů prošlo.
- Testy: `node --test tests/*.test.js` (332/332 prošlo po dávkování porovnání stanic); server má factory `createServer(rootDir)`.
- AUD-002/004/009 DONE: generační kontext, rušení síťových operací, await parseru, jeden spravovaný MQTT klient.
- AUD-003/005/006/007/008/011/012 DONE: bezpečný HTML výstup, grafy bez napětí, CSV/datum, roky, obnova i prázdné stavy.
- AUD-013/FUT-004 DONE: plné statistiky, min/max redukce, cache rozsahu, aktivní grafy a bezpečné agregace; 250k test.
- Centrální plán: `docs/NAPADY_A_ROADMAP.md` (83 METEO ID); etapa7 přidala8nových076–083 a12skupin doplnění starších návrhů. METEO-078 DONE v0.5.0; METEO-019/031 základní T/V, METEO-013 AH/VPD a METEO-010 motion hotové ve v0.4.0, další části těchto ID rozpracované. Plán dostupnosti a zóna stále027/038/048.
- METEO-077 DONE v plánovaném denním rozsahu v0.7.0. METEO-063 rozpracováno: T/V dny0.7.0, hodinové průměry T/RH/P0.8.0, globální teplotní extrémy0.9.0 hotové. Globální min/max mají původní řádek/index, přesné hodnoty a počet shod, úplné validní/vynechané počty, quick/full rozsah a UTC offsety. Shoda před zaokrouhlením, první záznam v sestupném zdroji, při shodném čase původní pořadí. Původní minRow/maxRow zachovány; v původním průchodu jen O(1) čítače/indexy, otevření O(1)/max3čtení i250k. Invalidace CSV/MQTT/reset/stanice/fullLoaded zavře a zahodí ref. Pořadí není trvalé ID;063 dále roční/denní extrémy a původ odvozených Td/AH/VPD, vstupy odvozených metrik zůstávají budoucím dílčím úkolem. Po nové analytické etapě má výkonovou návaznost008. Explicitní zóna048 a metadata071 dále.
- Historické popisky0.11.1 byly ve v0.13.0 nahrazeny ikonou ⓘ u názvu každého grafu. Původní .ana-description a dynamické #anaNote0–8 zůstávají živé v jediném panelu. Osy/legendy/anaEmpty/heatlegend/detail a Možnosti grafu jsou dál přímo u grafu.
- Navigace0.11.0: horní Hlavní přehled / Analytické grafy jsou dvě samostatná hlavní zobrazení. Analytika mimo stationData/dolní tabs, dashboard+sticky lišty skryté; URL #analytika/#prehled, browserBack/Forward, nativní odkazy. Sdílený store/caches/config, bez reloadu/refetch již načtené historie. currentPage určuje analyticsActive a refreshUI; refreshTab hlídá skrytou hlavní stránku. Při návratu se zachová aktivní dolní tab a obnoví dirty obsah. Po resetu stanice anaGrid skrytý, anaDataEmpty viditelný; bez dat buildAnalytics nevyžaduje full fetch před konfigurací.4nové VM regrese a aktualizovaný skutečný browser harness.
- Analytické grafy0.10.0: devět karet,3/2/1 responzivní sloupce, období24h/7/30/90/365/all/custom, lineární epochová osa, zoom/pan/sync/kurzor, rozšíření/Escape/PNG. Statistický model z úplných řádků, vizualizace≤600/XY≤580. Lazy jen dle viewportu, po odchodu destroy/osm původních grafů. Nová vlastní heatmapa14dnů×24hodin, T/RH plné průměry, touch/klávesnice. Cizí T historie: čistý sdílený parseHistoryCSV, actual cfg, žádný commit do store; sekvenčně/abort/cache Float64 po16B/8MiB stanice/16MiB celkem, ruční obnova a viditelná chyba. Párování do10min monotónní one-to-one, O(n log m)/rychlá exact větev, bez interpolace. Srážky jen diagnostika čítače017/049, mV/h není proud/SOC/energie. Viz docs/ANALYTICKE_GRAFY.md a ETAPA13; širší004/007/020/025/029/030/034/037 dál rozpracované.
- METEO-078: rozbalovací rozklad RH v průzkumníku (T/RH/dew/AH/VPD). Pouze původní krajní řádky aktuálního slideru, O(1), 2čtení i při250k; vodní Magnus jako013, faktory/logaritmická identita, žádná kauzální atribuce či vodní bilance. RH0/nuly T odlišit, nevybírat náhradní endpoint. Kalibrace/umístění mezi body neověřeny, vždy uvedeno; metadata epoch071 dále.
- Nová batteryAnalysis: pouze páry stejného řádku, plné Welford r/sklon a n/časy/dny. Cache jediného rozsahu7/30/all v dataAggregates, grafy lazy +2 (start stále8, po použití10). Max800 časových a582 skutečných XY reprezentantů, počet bodů není hustota. Žádné p-value/SOC/energie ani záměna T čidla za T baterie.
- AH/VPD mají vzorec/obor/jednotky v UI; Magnus nad kapalnou vodou i pod0°C, T−45..60°C, RH0..100%. RH0 je validní zde, nikoli pro Td. Originály ani stávající průměry se nemění.
- Roční srážkové popisky v0.3.1 opravené: denní maximum čítače, přírůstek jednoho záznamu a legacy rozdíl rain do24h. Čísla zachována, nejde o ověřené úhrny; reset/interval/schema stále METEO-017/049.
- Historický benchmark etapy 1 Chromium 1k/10k/100k: při 100k přehled 148,6 → 53,8 ms, explorer 43,2 → 14,8 ms; viz docs/performance.
- Živé quick CSV všech tří zdrojů nyní HTTP200 (21. 10.); pouze dostupnost/bytes/doba, bez validace obsahu. Skutečné schema, firmware, MQTT ani dlouhá historie neověřeny.
- Nevkládat přístupové údaje do JSON, auditu ani logů. Veřejné Sheet ID není autentizační token.
- Zachovat líné vykreslování a oddělené konfigurace stanic; nezačínat rozsáhlým rozdělením monolitu.
- Kontext celého systému: `ANALYZA_CELEHO_WORKSPACE.md` na GitHubu, revize `29ecf56`; souvislosti a mapování nálezů viz B.1.
- Na `Raw_Data` nepřecházet pouhou změnou názvu listu: liší se timestampy a význam J/R. Firmware a živé nasazení zde nejsou ověřeny.
- DEPLOY-001: v0.10.0 v[da16a8d](https://github.com/Michaltymm/Meteo_webovky/commit/da16a8d5381d4ef0712154dda0838af82cd24924), [Actions #22](https://github.com/Michaltymm/Meteo_webovky/actions/runs/39742818313) **Success**, build22s/deploy20s/celkem50s/1artefakt. Main stále2405c5d. Předchozí publikace viz historie etap. Přímé widgety Pages nejsou z prostředí ověřeny (host není v síťové politice); workflow potvrzuje deployment.

## A. PROJECT CONTEXT

Projekt zobrazuje aktuální počasí, historii, statistiky srážek a napětí, porovnání dní, poznámky a odhady slunce/Měsíce/UV. Uživatelská konfigurace je lokální v prohlížeči; server nemá databázi, API pro zápis ani skutečnou autentizaci.

| Cesta | Úloha |
| --- | --- |
| `index.html` | Produkční vstup; veškeré styly, UI a aplikační JavaScript |
| `server.js` | Statický HTTP server s portem 8080; kořen `__dirname`, export `createServer(rootDir)` pro testy |
| `tests/server.test.js` | Šest skupin HTTP regresí bez externí sítě/závislostí; dočasné fixture a náhodný port |
| `tests/station-loading.test.js` | 14 deterministických testů životního cyklu načítání |
| `tests/data-quality.test.js`, `tests/helpers/app.js` | 20 testů kvality, rendererů, grafů, CSV/datumů a obnovy; společná VM spouští skutečný inline JS s řízeným DOM/Chart/transportem |
| `AGENTS.md`, `PROJECT_AUDIT.md` | Pravidla práce a projektová paměť s ověřenými nálezy |
| `.github/workflows/pages.yml`, `scripts/build-pages.js`, `tests/pages.test.js`, `docs/PAGES.md` | Publikování `main` a `codex-dev` jako jednoho Pages artefaktu, allowlist veřejných souborů, testy a aktivační postup |
| `config_praha_baterie.json`, `config_praha_okno.json`, `config_stanice3.json` | Automaticky načítané konfigurace tří stanic |
| `config.json` | Starší konfigurace jedné stanice, současný automatický start ji nečte |
| `Git/MQTT_webovky/index.html` | Druhá odlišná implementace (3219 řádků oproti 4878); kořenová stránka na ni neodkazuje |
| `setup.txt`, `README.md` | Starší postup pro Windows Live Server; README odkazuje na audit, roadmapu a provoz |
| `remote_parse.txt` | UTF-16 úryvek staršího parseru; není načítán aplikací |
| `Navrhy_Vylepseni.md` | Audit Opusu z f2706b5 a tabulka aktuálního stavu implementace; Wxx číslování odlišné od workspace auditu |

Závislosti v prohlížeči: Chart.js a Paho přes pevné CDN URL, Google Sheets CSV, Open-Meteo a dva záložní CORS proxy (`corsproxy.io`, `api.allorigins.win`). MQTT je volitelný; dodané konfigurace mají prázdný host a zdroj `sheets`. Není potřeba instalovat balíčky ani sestavovat aplikaci. V repozitáři nebyly před auditem testy ani CI.

Ověřený postup: `node server.js`; HTTP požadavky na `/` a čtyři JSON soubory vracejí obsah projektu, neexistující cesta 404. Ověřeno i spuštění absolutní cestou z `/tmp` (neservíruje pracovní adresář). `node --test tests/*.test.js`: 44/44 prošlo (6 server, 4 Pages, 14 načítání, 20 kvalita dat); žádné přeskočené testy. `node --check server.js` a `git diff --check` prošly. Browser smoke s reálným Chart.js: titul, všechny záložky a změna stanice bez page errors; externí data a volitelný MQTT CDN byly v tomto testu záměrně blokovány, aby test izoloval změnu serveru. Chromium používá důvěryhodné CA prostředí v dočasné NSS databázi, nikoli vypnuté TLS ověřování. Živá data/UV ani skutečné MQTT připojení tím nejsou ověřeny.

## B. ARCHITECTURE MAP

Všechny následující funkce jsou v `index.html` (hledat názvy, čísla řádků se mění):

1. `STATION_DEFAULTS`, načtení localStorage a migrace → `stations`, `activeIdx`, `CFG`.
2. `switchStation` → `cancelStationWork`/`resetStationStore` → `loadStationConfig` → `tryLoadConfigJson` → `_applyCfgObject` → `startAll`.
3. `startAll` spouští Sheets interval, případně MQTT a UV; `fetchAllOv` samostatně aktualizuje přehled ostatních stanic.
4. `fetchSheets` sdílí rozpracovanou operaci v relaci, full požadavek případně počká na quick. `loadSheets` volí quick/full/incremental a přímé/proxy URL; awaituje `parseAndStore`, který uvolní UI přes 10ms timer a znovu ověří relaci.
5. `splitCSV`, `stripQ`, `pf`, `parseCSDateTime` převádějí hodnoty na záznamy `{date,time,ts,temp,pressure,hum,rainInc,rain,tank,voltage,note}`.
6. `store.rows` má nejnovější záznam na indexu 0; `refreshUI` aktualizuje společné karty a `ovStores[activeIdx]`.
7. `markAllTabsDirty` / `refreshTab` omezují render na aktivní záložku. `ensureFullData` řídí jednorázové načtení historie a čekající callbacky.
8. `buildCharts`, `buildAgg`, `buildExplorer`, `_drawExplorerPts`, `buildCompare`, `buildTempOverview`, `buildYearlyStats`, `buildNotesTable` vytvářejí jednotlivé pohledy.
9. `fetchUVData` → sdílený `uvStore` → `updateSunBar` a canvas; astronomické výpočty jsou lokální odhady.

Rizikové vazby: změna stanice musí zneplatnit všechna stará asynchronní dokončení; parser/řazení ovlivňuje grafy i přehled; změna CSV sloupců zasáhne hlavní i overview parser; barvy grafů jsou pevné a ne všechny sledují CSS téma.

Kontrakt relace: `stationContext()` zachytí index, kopii CFG a signál konkrétního AbortControlleru. `isCurrentStation` ověřuje identitu signálu i index, tedy i A → B → A. `stationText` kombinuje zrušení a timeout (quick 8s, check 5s, overview 10s, jinak 30s). `cancelStationWork` ruší síť, aktivní intervaly a MQTT; staré dokončení nesmí měnit data, příznaky, stav ani spouštět fallback/reconnect. `resetStationStore` zahodí historii/callbacky a skryje staré panely do přijetí nových dat; nezmění nastavení jiných stanic.

### B.1 Souvislosti s auditem celého systému

Prostudovaný zdroj: [ANALYZA_CELEHO_WORKSPACE.md, revize 29ecf56](https://github.com/Michaltymm/Meteo_webovky/blob/29ecf56edaac99560ab48d47e12bec439154393f/ANALYZA_CELEHO_WORKSPACE.md), audit z 20. 10. 2026. Tato revize na GitHubu oproti výchozímu `fbb9659` přidává pouze dokument. Načteno přes Git fetch/show bez merge pracovních souborů. Následující informace o ESP/Apps Script jsou převzaté závěry tohoto dokumentu, nikoli nové ověření jejich zdrojů nebo živého provozu v tomto checkoutu.

- Celý tok: ESP32/BME280/Hall/ADC → NVS fronta → HTTPS GET → Apps Script → `Prijem_dat` (dokumentovaně také `Hlavni_datovna`) → veřejné CSV → tento web. Nový příjem do `Raw_Data` a souhrnů je alternativní větev, její skutečné nasazení není doložené.
- Sjednocený firmware posílá aktivně 9 středníkem oddělených položek; historický formát má 8, rozšířených 16 je připraveno. Nové `Raw_Data` má 18 sloupců. Tři webové profily nelze automaticky mapovat na čtyři firmware profily podle pořadí.
- Kontrakt sloupce J: hlavní web očekává poznámku, starý příjem rezervuje solár, nové `Raw_Data` má rosný bod a poznámku až v R. Nový MASTER navíc může exportovat B jako celé datum a čas. Budoucí migrace vyžaduje adaptéry schémat a fixture testy, nikoli jen změnu `sheetName`.
- Starý příjem vkládá data na řádek 3 po dvou hlavičkách; nová větev používá append-only pořadí. U AUD-008 proto nestačí opravit druhý otazník: rozsah `1:2` může sledovat hlavičky a nejnovější řádek závisí na schématu.
- MQTT publisher nebyl v auditovaných ESP sketchích doložen. Webový MQTT režim není důkazem existujícího přenosu z těchto stanic.
- Širší audit hlásí riziko ztráty pulzů před potvrzeným NVS zápisem (F01), falešně věrohodné náhrady při chybě BME (F03), neověřované TLS (S01), chybnou deduplikaci MASTER (G01), chybějící souběhové zámky/obnovu agregací (G02/G03) a špatné zpracování nul a datumových klíčů (G04). Webová oprava sama integritu celého řetězce nezajistí.
- Před změnami příjmu nebo migrací určit skutečné nasazení: stanice → firmware/build → hardware → endpoint → tabulka/schéma → webový profil (D01). Zachovat stack ESP32 + Sheets + statický web; nejprve spolehlivost dat, následně výkon a nové funkce.

Mapování existujících nálezů (nevytvářet duplicitní TODO): W01 = AUD-002; W02 = AUD-008; W03 = AUD-004; W05 = AUD-010; W06 se překrývá s AUD-006; W07 = AUD-009; W08 se překrývá s IMP-002/003/007. S02 zahrnuje AUD-001, ale je širší (také veřejný adresář a síťové vystavení); lokální oprava AUD-001 neznamená dokončení všech doporučení S02 ani její publikování na GitHub.

### B.2 Aktualizovaný audit Opusu

`Navrhy_Vylepseni.md` byl uživatelem aktualizován v `f2706b5`; nyní obsahuje podrobný audit místo původního seznamu návrhů. Jeho W01 = AUD-002, W02 = AUD-008, W03/W09 = AUD-004, W05/W12 = AUD-006, W06 = AUD-010 a část W08 = AUD-009. **Číslování Wxx se liší od celkového workspace auditu v B.1**; při citaci vždy uvést zdrojový dokument. Stav implementace se udržuje i v úvodní tabulce nového `Navrhy_Vylepseni.md`.

## C. CONFIRMED ISSUES

Priority: P0 = bezprostředně kritické; P1 = bezpečnost/funkční spolehlivost; P2 = správnost okrajových případů/údržba; P3 = volitelné. Žádný doložený P0; skutečné veřejné nasazení serveru není potvrzeno.

| ID / priorita / stav | Místo a důkaz | Dopad a doporučení |
| --- | --- | --- |
| AUD-001 / P1 / DONE | Původní `server.js`: `path.join(process.cwd(), req.url…)` bez omezení cest. Raw HTTP `GET /../<dočasný-sentinel>` vrátil 200 a obsah neškodného souboru mimo checkout; `/.git/HEAD` také 200. Po opravě raw/encoded traversal a metadata vrací 403, neplatné URL 400. | Opraveno v `server.js`: dekódovat a ověřit segmenty, `realpath` + kontrola relativní cesty včetně skrytých cílů symlinků, pouze běžné soubory, kořen u skriptu místo cwd. `tests/server.test.js`: 6/6 prošlo; HTTP smoke na skutečném projektu zachoval všechny konfigurace a index. |
| AUD-002 / P1 / DONE | Před opravou opožděný konfig A přepsal B. Nový regresní test reprodukoval `sheet-0` místo `sheet-1` na původním zdroji. | Opraveno generační identitou + AbortControllerem pro konfig, CSV, odložený parser, UV a overview; také import FileReader a změna zdroje na stejném indexu. Staré fallbacky a callbacky se ignorují. Ověřeno Node testy i browserem s odloženou konfigurací. |
| AUD-003 / P1 / DONE | Původně se raw date/time vkládaly do innerHTML a parser přijímal HTML suffix. | `escapeHTML` chrání datum, čas i poznámku (také staré/cachované řádky); aktuální parser suffix odmítá. Browser s vloženým img/svg ověřil nulový počet takových DOM uzlů a nespustil handler; literal HTML entity zůstávají textem. |
| AUD-004 / P1 / DONE | Původní fullLoaded/OK/callbacky předbíhaly odložený parser; full fetch neměl timeout. | Parser nyní vrací Promise + boolean, volající awaituje commit validních řádků a platnost relace; poté nastaví fullLoaded a spustí aktuální callbacky. Neplatná CSV/HTML nepotvrdí úspěch; při selhání se uvolní pending i callbacky, full request má 30s timeout. Ruční refresh už nenastavuje fullLoaded před stažením. Testováno úspěšné pořadí i chyby všech fallbacků. CSV/datum parser doplněn v AUD-006; adaptér Raw_Data zůstává FUT-008. |
| AUD-005 / P1 / DONE | Původní Array(-1) při chybějícím napětí reprodukován novým regresním testem nad předchozím HTML. | Sdílená `voltageSeries` pro hlavní graf i explorer: filtr konečných hodnot, platná 0, prázdné řady bez pádu, predikce až pro dvě různá nedávná časová měření. Testy null/0/1/více/duplicitní/staré vzorky a reálný Chart.js bez napěťového senzoru prošly. |
| AUD-006 / P2 / DONE | Původní CSV ztrácelo dvojité uvozovky/víceřádkové buňky, datum/čas se normalizovaly místo chyby. | `parseCSV` rozumí BOM/CRLF/uvozovkám/prázdným buňkám/víceřádkovým poznámkám; malformed quoting odmítá. `parseCSDateTime` ověřuje celý formát, kalendář a hodiny/minuty/sekundy; aktualizuje yearState jen pro platné datum. `pf` vrací null pro nekonečno; `dewPoint` ošetřuje neplatnou vlhkost/NaN. Rok bez roku zůstává odhad dle stávajícího sestupného kontraktu, ne nová jistota. |
| AUD-007 / P2 / DONE | Původně se stejný den/měsíc různých let zprůměroval do jedné položky. | `buildAgg` používá denní klíč `fmtDateShort` včetně roku. Test rozlišuje 20.10.2025/2026 a zachovává průměr platné nuly i chybějící vlhkosti. |
| AUD-008 / P2 / DONE | Původní preflight skládal dvojitý otazník a mohl porovnávat hlavičky; otisk měnil před úspěchem. | Nespolehlivý preflight odstraněn. Celý úspěšně zparsovaný CSV export se uloží jako `store._lastFullCsv`; identická odpověď ušetří parse/render. Změny starších řádků/poznámek i při stejných hlavičkách a posledním timestampu se projeví. Po chybě otisk zůstává původní; ruční refresh parsuje znovu. Cena: plný přenos při periodické obnově; optimalizace až podle ověřeného datového kontraktu/revize, viz FUT-010. |
| AUD-009 / P1 / DONE | Původní lokální klienti/reconnecty zůstávali aktivní po změně stanice. | `mqttClient` a `mqttReconnectTimer` mají jednoho vlastníka; `stopMQTT` je zruší. Callbacky ověřují relaci i identitu klienta, pozdní onSuccess se odpojí bez subscribe, staré zprávy/chyby/retry se ignorují. Ověřeno fake klientem v regresních testech, nikoli reálným brokerem. Limit historie/backoff zůstávají FUT-009. |
| AUD-010 / P2 / DONE (v0.2.1) | Původní UTC klíče přesouvaly místní půlnoční měření do sousedního dne. Nový regresní test na 3e236bc vrátil null místo 10; další vynechal konec dne. | localDateKey + kalendářní posuny + meze další půlnoci; porovnání, vstupy, dnešní statistiky a datum UV cache sjednoceny v dosavadní zóně prohlížeče. 80 testů, pět zón a skutečné datumové vstupy 23/25h. Explicitní zóna stanice/CSV offset a UV hourly kontrakt zůstávají METEO-048; viz docs/CAS_A_KALENDAR.md. |
| AUD-011 / P2 / DONE | Volba Vše (0) původně spadla do výchozího limitu 500. | Rozlišena platná nula a neplatný/negativní limit; test s 501 řádky ověřuje Vše i limity. Stránkování velkých historií zůstává návrh, nikoli nezbytná součást této opravy. |
| AUD-012 / P2 / DONE | Staré panely při přepnutí již řešil předchozí balík; zbýval prázdný rozsah ve stejné stanici. | `_drawExplorerPts([])` vyčistí labely/datasety/statistiky a ukáže prázdný stav. Ověřeno jednotkově i skutečným prázdným datem v browseru. |
| AUD-013 / P0 dle nového zadání / DONE | Browser reprodukoval ztrátu extrému i počet pouze 800 místo 100k ve statistikách. | METEO-033: min/max redukce až při kreslení, statistiky/regrese z úplných dat, slider řeže plné řádky. 54 Node testů a Chromium/Chart.js ověření; původní chyba reprodukována také regresním testem. |

## D. IMPROVEMENT IDEAS

| ID / priorita | Návrh, přínos | Náročnost / soubory |
| --- | --- | --- |
| IMP-001 / P1 | Automatické deterministické testy pro server a datový lifecycle, poté CI; odhalí regrese AUD-001–005 bez závislosti na síti. | Střední; `tests/`, později `.github/workflows/` a testovatelná rozhraní JS |
| IMP-002 / P2 | Cache po stanici a identitě zdroje s TTL a omezením velikosti; méně stahování při návratu na stanici. Až po AUD-002/004. | Střední; `index.html`: store/fetch/switch |
| IMP-003 / P0–P1 / ČÁSTEČNĚ | METEO-001/002/033 hotové: viditelné grafy, cache rozsahu a min/max. Sdílené denní/hodinové agregace zbývají METEO-038. | Střední; výsledky viz docs/performance, hlavní data zůstávají plná |
| IMP-004 / P2 | Schema konfigurace: rozsahy lat/lon/port/interval/source a přesně tři stanice; bezpečný wrapper localStorage. | Střední; init, _applyCfgObject, applyConfig. Např. pole >3 v storage přistoupí k neexistujícím STATION_DEFAULTS[i]. |
| IMP-005 / P2 | Jasně označit lokální heslo nastavení jako UX zámek; bezpečnost vyžaduje serverovou autentizaci pouze pokud bude potřeba chráněný zápis. | Nízká pro dokumentaci; toggleFullCfg/_pwConfirm. Hash na klientu nechrání veřejné konfigurace. |
| IMP-006 / P2 | Lepší UI stavy, a11y záložek/dialogů (klávesnice/ARIA/focus), touch plochy, mobilní orientace a světlé grafy. | Střední; HTML/CSS a inicializace Chart.js; měřit v prohlížeči |
| IMP-007 / P2 | Důvěryhodnost externích knihoven a dat: ověřené SRI + crossorigin nebo lokální verzované soubory; dokumentovat únik URL/tabulek přes veřejné proxy. | Střední; `<head>`, fetchSheets/fetchOvStation. Nezaměňovat CSP za validaci vstupů. |
| IMP-008 / P3 | Postupné vyčlenění čistých parserů/agregací, pak data/UI modulů. Začít testovatelnými hranicemi místo hromadného přepisu HTML. | Vysoká; `index.html`, nové JS moduly; ověřit statický hosting a file: režim |

Oprava historických předpokladů z `Navrhy_Vylepseni.md` (soubor zatím ponechán): poslední stanice už se ukládá (`meteoActiveIdx`); light/dark témata a překryv dní už existují (`setTheme`, `buildCompare`); explorer už redukuje na nejvýše 800 bodů. Cache, PWA a modularizace jsou stále návrhy. Orientační mobilní chyby ze starého dokumentu nebyly nezávisle reprodukovány.

## E. FUTURE IDEAS / BACKLOG

| ID / typ / stav | Nápad nebo otázka |
| --- | --- |
| FUT-001 / budoucí nápad / TODO | PWA/offline shell a poslední známá data, se zřetelným časem/stářím. Vyžaduje cache verze a bezpečnou aktualizaci service workeru. |
| FUT-002 / hypotéza / TODO | Ověřit účel `Git/MQTT_webovky/index.html`, `config.json`, `remote_parse.txt`; teprve poté navrhnout archivaci. Bez souhlasu nemazat. |
| FUT-003 / ČÁSTEČNĚ | METEO-056: reprodukovatelné browser měření se syntetickými 1k/10k/100k a mobile viewportem hotové. Reálná CSV/síť, RAM a Web Vitals zbývají; data v docs/performance. |
| FUT-004 / ověřená chyba / DONE | RangeError reprodukován v původním refreshUI při 250k syntetických záznamech. METEO-039 používá iterativní numericSummary pro neomezená pole; test 250k i plné statistiky prošly. Jediný zbývající spread je pevná 24h UV předpověď. |
| FUT-005 / hypotéza / TODO | Quick dotaz ORDER BY A/B nemusí chronologicky řadit textová česká data; ověřit skutečné typy sloupců v Google Sheets. |
| FUT-006 / budoucí nápad / TODO | Export filtrovaných dat, indikace výpadků a stáří senzoru; zobrazovat neúplnost historie i ve statistikách. |
| FUT-007 / hypotéza / TODO | Ověřit denní/kumulativní sémantiku `rain` a `rainInc` pro každou stanici před změnou srážkových výpočtů. Současný max/den předpokládá denní reset. |
| FUT-008 / návrh podložený širším auditem W04 / TODO | Před přechodem na `Raw_Data` zavést explicitní adaptér `legacy` / `raw_v2` a testovací exporty ze skutečného schématu; zachovat poznámky, timestamp, jednotky a kvalitu. Cílově verzovaný kontrakt se `station_id`, `measurement_id` a UTC časem. Vazby viz B.1; migrace nyní není schválenou ani provedenou změnou. |
| FUT-009 / konkrétní zbývající problém / TODO | Spravovaný MQTT lifecycle je hotový (AUD-009); zbývá omezit počet zpráv, určit deduplikaci a sémantiku Sheets/MQTT overlay a doplnit backoff (Opus W08/W10). Neobnovovat vyřešený nález o neodpojování klienta. |
| FUT-010 / ověřený návrh / TODO | Optimalizovat pravidelný plný CSV přenos až po ověření typů/pořadí/hlaviček nebo zavedení spolehlivé revize dat. Aktuální raw export cache ušetří parse/render, nikoli přenos, a drží jednu kopii CSV v paměti aktivní relace. Nepoužívat statické hlavičky ani pouze počet/poslední řádek jako důkaz shody celé historie. |

## F. PRIORITIZED ROADMAP

Aktuální rozvojové priority jsou v [centrální roadmapě](docs/NAPADY_A_ROADMAP.md). Následující tabulka zachovává historii stabilizační etapy; P0 výkon nyní doložen benchmarkem (METEO-001/002/033/039 hotové, METEO-004/005 další):

| Pořadí / priorita | ID / stav | Proč teď / závislost |
| --- | --- | --- |
| 1 / P1 | AUD-001 DONE | Uzavřeno a regresně ověřeno; před změnou reprodukované zpřístupnění souborů, bez přepisu UI. |
| 2 / P1 | AUD-002 DONE | Izolace relací včetně A → B → A, importu a změny zdroje ověřena. |
| 3 / P1 | AUD-003 DONE | Bezpečné vykreslování a přísná validace ověřeny i v browseru. |
| 4 / P1 | AUD-005 DONE | Grafy i navazující agregace fungují bez napětí, bez vymyšlené predikce. |
| 5 / P1 | AUD-004 DONE | Úspěch potvrzen až po parseru; úklid po selhání a timeout doplněny. |
| 6 / P1 | AUD-009 DONE | Jeden spravovaný klient a rušitelný reconnect, testováno mockem. Další MQTT práce FUT-009. |
| 7 / P2 | AUD-006 DONE | CSV/datum fixture testy i víceřádkové poznámky v browseru prošly. |
| 8 / P2 | AUD-007/010 DONE | Roky i denní klíče sjednocené v zóně prohlížeče; vlastní zóna stanice a UTC kontrakt zdroje dále METEO-048. |
| 9 / P2 | AUD-008 DONE | Spolehlivé porovnání celého exportu; přenosovou optimalizaci vést samostatně jako FUT-010. |
| 10 / P2 | AUD-012 + AUD-011 DONE | Prázdné stavy a Vše opraveny; přístupnost/cache zůstávají samostatné návrhy. |

IMP-001 je průběžná podmínka každé opravy; testy serveru, sestavení a načítání stanic jsou hotové a běží v Pages CI; další domény testovat při jejich změnách. AUD-010/013 a METEO-005 jsou hotové. METEO-038 má společné hlavní souhrny, denní/měsíční T/RH a hodinové T/RH/P s podklady; pokračovat sdílením ročních statistik a vymezením pozorovaného času oproti dostupnosti dle plánu. Časový kontrakt zdroje/stanice dále METEO-048, METEO-004 cache stanic vyžaduje paměťový limit. P3: FUT-001, IMP-008 až po stabilizaci dat. Žádné návrhy nebyly označeny REJECTED; dokončení musí mít důkaz v H.

## G. RISKS AND DEPENDENCIES

- CORS proxy vidí URL veřejných tabulek a vracená data; nikdy jimi neposílat privátní klíče. Přímé načtení Sheets preferovat.
- CDN výpadek Chart.js zastaví inicializaci před startAll; MQTT klient může být nedostupný i když Sheets fungují.
- Líné renderování respektuje aktivní tab (METEO-001). Instance Chart.js stále vznikají všechny při startu; lazy konstrukce je samostatné METEO-007. Zachovat dirty tracking.
- Změny časových klíčů musí sjednotit parser, overview, compare, date inputy, UV cache a kalendářní agregace.
- Historie bez roku a předpokládané sestupné řazení jsou skrytý datový kontrakt; změna GViz dotazu může ovlivnit odvozování let.
- Formulář/JSON se ukládá pouze do prohlížeče a po startu může být přepsán dodaným JSON; hash hesla není serverová ochrana.
- Vývojový server není plnohodnotný produkční hosting. Ani omezení cest nezavádí autentizaci či ochranu před škodlivým lokálním procesem měnícím soubory/symlinky během požadavku.
- Bez živých dat nelze potvrdit reálné Sheets schéma, aktualizační intervaly, broker ani reálný objem historie. Lokální reprodukce závad jsou na síti nezávislé.

## H. AI DEVELOPMENT MEMORY

- Aktivní zdroj je kořenový `index.html`; neduplikovat opravy automaticky do `Git/MQTT_webovky/`.
- `store.rows[0]` je nejnovější záznam. Grafy řadí vlastní kopii vzestupně; chybějící senzor je `null`, ne 0.
- Veškerý text z CSV/konfigurace je nedůvěryhodný včetně data/času; preferovat textContent. Denní klíče musí mít rok a jasnou zónu.
- Životní cyklus stanice patří `stationSession`: nestačí porovnat index (A → B → A). Po await i před odloženým zápisem musí platit `isCurrentStation`; kopie CFG drží původní parametry žádosti.
- `fetchSheets` sdílí aktivní operaci; full čeká na quick a teprve pak případně stahuje historii. Úspěch, příznaky a callbacky nastávají po parsování, ne po přijetí HTTP. Po chybě se pending/callbacky uvolní.
- `startAll` ruší předchozí relaci; `resetStationStore` navíc zahazuje data a skryje staré panely. Automatický config je vázaný na původní kontext, import souboru též. Nemíchat reset každého periodického fetch s resetem stanice.
- MQTT má právě jednoho klienta a reconnect timer. Kontrolovat relaci **i** identitu klienta; pozdní onSuccess se musí odpojit. Reálný broker zatím nebyl testován; backoff/limit historie jsou FUT-009.
- 2026-10-20: AUD-001 opraveno v `fa72a4f` včetně AGENTS/auditu/HTTP testů. Zachován port/MIME/CORS, import neotevře port, root je __dirname. Nevracet na string-prefix nebo cwd, ověřovat reálné cíle symlinků. Před tím tento kód a paměť zůstávaly pouze lokální.
- 2026-10-20: AUD-002/004/009 dokončeny. Regresní test konfigu na starém HTML selhal skutečnou záměnou sheet-0/sheet-1; po opravě prošlo všech 24 testů. Browser s reálným Chart.js a mock Sheets/UV ověřil startup, odložený A config, B/C měření, skrytí starých panelů, full historii, ruční refresh a mobilní viewport bez page errors. Síťové služby/broker tím ověřeny nejsou. Workflow prošlo actionlint a spouští všechny testy.
- Zdrojové audity: workspace `ANALYZA_CELEHO_WORKSPACE.md` v `29ecf56` (B.1) a novější Opus `Navrhy_Vylepseni.md` v `f2706b5` (B.2). Firmware/Apps Script jsou zde převzatý kontext; skutečné nasazení a schéma je nutné ověřit před migracemi.
- VIS-001 DONE: test fialového pozadí `c197717` odeslán na `codex/test-background-color`, následně převzat do codex-dev; hlavní web ponechává původní barvu do schváleného merge.
- DEPLOY-001 DONE dle potvrzení uživatele „už to funguje“. Publikační commit `a024441`, merge PR #2 do main `2405c5d`; vývojová větev codex-dev. Workflow sestavuje obě verze současně z allowlistu pěti veřejných souborů, preview má banner a prefix nastavení meteoDev:. Stejný origin není bezpečnostní izolace.
- Git fetch/push funguje; čtení/správa Pages a PR/Actions přes API i HTTP na veřejné weby byly v tomto prostředí blokovány 403. Z toho nelze dovozovat chybu nasazení. Při změně dostupnosti ověřit nově, nepožadovat token jen kvůli CLI.
- Aktualizace dostupnosti: veřejné HTML github.com/actions lze číst přes curl bez API; seznam běhů a anotace dostupné bez přihlášení, podrobné logy vyžadují přihlášení. Pro ověření CI použít tento podporovaný read-only přístup, nikoli extrahování přihlašovacích údajů.
- Publikované opravy: `fa72a4f` (server/paměť) a `f43d599` (izolace/parser/MQTT/testy) odeslány na codex-dev, vzdálené SHA ověřeny; main zůstává `2405c5d`. Run [39467402153](https://github.com/Michaltymm/Meteo_webovky/actions/runs/39467402153) vytvořil Pages artefakt a build prošel; **deploy selhal** za 2 s s hláškou `Branch "codex-dev" is not allowed to deploy to github-pages due to environment protection rules`. AUD-002/004/009 jsou ověřené opravy kódu, nikoli důkaz jejich nasazení.
- Historický stav 20. 10. — DEPLOY-001 / IN PROGRESS pro automatické aktualizace vývoje (vyřešeno úspěšným během 21. 10., viz etapa 2): uživatel musí v Settings → Environments → github-pages povolit codex-dev vedle main (ostatní ochrany zachovat) a v uvedeném běhu zvolit Re-run all jobs. Neobcházet ochranu deployem z jiné větve. Dřívější uživatelské potvrzení se týká dostupnosti stránek; nové nasazení zatím potvrzené není. Postup přidán do docs/PAGES.md.
- Vývoj a push na codex-dev; do main slučovat až po schválení uživatelem. Před prací fetch a zachovat změny Opusu/uživatele; f2706b5 byl načten fast-forward. Další priority: AUD-010, AUD-013, výkon velkých historií (IMP-003).

- Další balík 2026-10-20: AUD-003/005/006/007/008/011/012 DONE. 44/44 Node testů, inline syntax check a diff check prošly; dřívější RangeError reprodukován před opravou stejným testem. Browser ověřil všechny záložky nad 61 řádky bez napětí, odmítnutí neplatného data, neproveditelné HTML v notes/historii, přesný obsah víceřádkové poznámky s uvozovkami, Vše, změnu starého řádku při neměnných hlavičkách, nezměněný export, chybu/retry a prázdný explorer včetně mobilu. Použit reálný Chart.js a fixture Sheets/UV; reálná síť/broker neověřeny.
- CSV parser vrací již dekódované buňky; neodstraňovat z poznámek uvozovky/apostrofy přes stripQ. Overview používá omezení na 6 **logických** záznamů; nesplitovat text na fyzické řádky. Čas parseru nově zachovává sekundy. Neplatný kalendář musí vracet null a neměnit yearState.
- `_lastFullCsv` aktualizovat jen po úspěšném zparsování celé odpovědi; při resetu relace zahodit, nepersistovat do localStorage. Vyšší přenos je vědomá cena odstranění falešného beze změn; optimalizace pouze FUT-010 s ověřeným protokolem. Raw_Data adaptér se tím neimplementoval.

- Následný okrajový případ: overview nyní přeskočí neplatný kalendářní řádek a hledá další validní měření v prvních šesti logických záznamech, případně zkusí fallback. Samostatný regresní test nejprve selhal (overview zůstalo prázdné), po opravě prošel; celkem 44/44 testů. Balík kvality odeslán v `3244df3`; jeho GitHub run [39477407012](https://github.com/Michaltymm/Meteo_webovky/actions/runs/39477407012) měl úspěšný build a Pages artefakt, ale deploy znovu odmítlo pravidlo github-pages pro codex-dev. Živá verze oprav tím není potvrzená.

### Etapa výkonu a roadmapy (20. 10. 2026)

- Nové uživatelské zadání chce etapový rozvoj, P0 výkon, pak baterii/porovnání/metriky. `docs/NAPADY_A_ROADMAP.md` je centrální živý backlog (59 unikátních ID, 13 kategorií, zdroje/závislosti, návrh analytiky a přijímací kritéria). README/AGENTS na něj odkazují; starší audity zachovány.
- METEO-001/002/003/033/039 DONE: 1 místo 6 chart update na přehledu, binární výběr rozsahu + cache jednoho pole referencí, quick CSV shoda šetří parse/render, min/max výběr nejvýše 800 pozorovaných bodů, plné statistiky/slider/regrese a iterativní min/max bez argument limitu. Range cache neukládá všechny stanice, nepersistuje a nešetří síť; je třeba ji invalidovat při každé mutaci dat. Volat `invalidateDerivedData` po CSV/MQTT/resetu.
- `voltageSeries` má volitelný třetí argument pro úplná data regrese; vizuální body nesmí měnit výsledek výpočtu. Prognóza stále jednoduchá extrapolace; ne SOC ani AI. Cache quick i full CSV se ruší po MQTT overlay, aby totožný export neponechal nekonzistentní smíšený store.
- 54/54 Node testů prošlo (10 nových performance); nové testy na `c0bfddf` selhaly pro 800 místo 100k a RangeError při 250k. Finální skutečné Chromium 154 / Chart.js 4.4.0: 1k/10k/100k, všechny záložky a 8 metrik exploreru, mobil390 bez pageErrors/přetečení. Směrování sítě je fixture; živé služby tím neověřeny.
- Benchmark medián 5 běhů při100k: refreshUI 148,6→53,8 ms (6→1 chart update), explorer 43,2→14,8 ms, slider 18,2→10,8 ms. Originální data se nemění, extrém85°C z fixture zůstává. Údaje/omezení/metodika a surové JSON v docs/performance; skript scripts/benchmark-browser.py. RAM/LCP/INP/CLS/skutečná síť neměřeny; neuvádět zlepšení těchto metrik jako fakt.
- Další práce: METEO-004/005 (omezená cache mezi stanicemi a neaktivní karta); AUD-010/METEO-048 (jednotný čas) před novou analytikou. Raw_Data, srážkové jednotky/reset a procentuální dostupnost potřebují skutečný kontrakt. Nic z návrhů firmware/HW neprezentovat jako dostupné měření.
- Publikováno v commitu `0c80c9d770cb85818c050fedd45a7448b8bb8546` na codex-dev; SHA ověřeno přes `git ls-remote`, main stále `2405c5d`. [Actions run #8](https://github.com/Michaltymm/Meteo_webovky/actions/runs/39482044092): build 14 s vytvořil artefakt, deploy 2 s odmítnut: `Branch "codex-dev" is not allowed to deploy to github-pages due to environment protection rules.` Povolení codex-dev v nastavení prostředí a opakování workflow zůstává nutné. Zrychlení je měřeno lokálně, nikoli na nově nasazeném webu.

### Verze a přehled změn (20. 10. 2026)

- METEO-060 DONE: první evidovaná verze 0.1.0 je přímo v HTML pod názvem Meteostanice. Viditelná bez dat i bez dalšího fetch; odkaz vede do sdílených RELEASE_NOTES.md na codex-dev, přímo na kotvu v010. Soubor obsahuje pouze čísla verzí a stručné změny; první záznam shrnuje existující stabilizaci/výkon a novou indikaci verze, nepřiřazuje zpětně neexistující vydání.
- Další změna webu zvýší X.Y.Z a přidá záznam nahoru; zachovat historii a aktualizovat kotvu odkazu. Dokumentační změny ani merge stejného HTML do main samy číslo nemění. Verze označuje skutečně načtený soubor; není to potvrzení deploymentu. main bude mít štítek až po schváleném merge.
- 54/54 stávajících testů a diff check prošly. Chromium ověřilo viditelnost/klikatelnost a nulové přetečení při 320/390/1280 px, cestě root i /dev/ a tématech darkblue/light; žádné pageErrors. Release notes jsou na GitHubu, Pages allowlist se nemění.

### Etapa 2: nové podněty, měření a v0.2.0 (21. 10. 2026)

- Roadmapa rozšířena o 15 samostatných METEO-061–075 (celkem 75). Původní ID/stavy/historie zachovány, baterie/lagy/události/mobil/export rozpracovány pod existujícími ID. `Navrhy_Vylepseni.md` je historická reference, v této etapě neměněn. Každý nový návrh obsahuje vstupy/proveditelnost, techniku, náklady, prioritu, omezení, závislosti a test; měření/výpočet/odhad jsou rozlišeny.
- Právě tři změny aplikace: METEO-061 porovnání krajních originálních měření exploreru; METEO-002 binární historické protějšky místo čtyř skenů + žádný shodný innerHTML; METEO-001 zápis textů společného přehledu jen při změně. Žádné nové fetch/deps, konfigurace a main beze změn. Verze 0.2.0 + release notes.
- `nearestHistoryRow` předpokládá sestupné řazení; ostrá tolerance <30 min, při stejné vzdálenosti novější čas a při duplicitě první řádek. Porovnáno s původní lineární referencí. `renderedHistoryMarkup` uchovává pouze malý string, nikoli historii; korekce hodnot se projeví.
- `intervalComparison` bere vzestupné **úplné** řádky výběru před samplingem, ne chart points. Null na kraji nenahradí vnitřním vzorkem; RH Δ v procentních bodech, žádná rychlost, srážkový úhrn/SOC. Dva časy/offsety, Δt a varování o mezerách; v současné zóně prohlížeče. Nejde o opravu AUD-010. Invalidace/změna stanice skryje panel, metriky rain/rainInc/dew nejsou podporované.
- Ověření: 63/63 Node testů (9 nových), nové DOM regrese selhaly na baseline 1473437. Reálný Chromium/Chart.js: všechny záložky/metriky, startup tří konfigurací s fixture CSV +250 ms, souběžné full load → jeden request, slider20/80, prázdná data, témata/mobil390, DST fold +02/+01 správně 1h. Syntax/diff check prošly. Skripty `profile-history.py` a `check-interval-browser.py` jsou volitelné dev nástroje, CI stále Node.
- Výkon: [docs/performance/ETAPA2.md](docs/performance/ETAPA2.md), kompletní raw před/po. 1k/10k/100k/250k, CPU×4, JS heap po GC a 30 cyklů, osm Chart instancí. Historické protějšky při250k 17,3→0,1 ms; stejné refresh texty 46→0 childList/characterData mutací. Celkový refresh kolísá, v první100k sérii i zpomalil; neuvádět plošné procento zrychlení. Při250k ~56 MiB JS heap, raw CSV a procesní RAM zde nezměřeny. Žádný důkaz několikadenní stability nebo fyzického mobilu.
- Zbylá úzká místa: O(n) statistiky/dešťové agregace v refreshUI, více samostatných agregací, plné CSV přenosy včetně overview, polling na pozadí. Nejbližší etapa AUD-010/METEO-048 + METEO-038; cache stanic004 až s limitem paměti. Vyžádat kontrakt času/srážek, umístění a specifikace senzorů před pokročilou interpretací.
- Aktualizace nasazení: veřejné Actions HTML potvrzuje [39483058506](https://github.com/Michaltymm/Meteo_webovky/actions/runs/39483058506), commit1473437, **Success**, 49s, jeden artefakt. Dřívější chyby environment policy jsou historické, nepovažovat je znovu za aktivní blocker. Přímé Pages HTTP v prostředí není povoleno; workflow úspěch není vizuální kontrola live webu.

- Kód v0.2.0 uložen v [14af6c8](https://github.com/Michaltymm/Meteo_webovky/commit/14af6c8084716811b9ff6514168a2107740974c7); úspěch nasazení ověřovat samostatně podle nového Actions běhu, ne podle čísla verze.

- Publikace této etapy: aplikační commit `14af6c8` a analytická dokumentace `c5fe1bf50c196eb4b62bd88a7cb5e72c8cc3b0fb` odeslány na codex-dev; vzdálené SHA ověřeno. [Actions #10](https://github.com/Michaltymm/Meteo_webovky/actions/runs/39589555415) pro c5fe1bf skončilo **Success**, 27s, build8s/deploy9s, jeden Pages artefakt. Workflow sestavilo stávající main + vývoj v0.2.0. Větev main zůstala `2405c5d7326909a24c41e7066bfdc4a9d1622208`. To potvrzuje deployment workflow; načtení živé stránky a skutečné widgety zde nebyly přímo vizuálně ověřeny. Následná aktualizace této paměti mění pouze dokumentaci a nový deployment nevyžaduje. Anotace Node20 action runtime/ubuntu-latest jsou varování, ne neúspěch běhu; modernizaci workflow řešit samostatně v METEO-055.

### Etapa 3: kalendářní dny a DST, v0.2.1 (21. 10. 2026)

- AUD-010 DONE, METEO-048 rozpracované. [Časový model a testy](docs/CAS_A_KALENDAR.md) popisují přesnou hranici změny. Legacy CSV se nadále parsuje v zóně prohlížeče, nic se nepřevádí podle domnělé zóny stanice. Uživatel v jiné zóně a nerozlišená podzimní CSV hodina potřebují následný datový kontrakt.
- `localDateKey` pro denní YYYY-MM-DD, `localCalendarDay` pro rychlé volby, `localDayBounds` pro inkluzivní rozsah do příští půlnoci minus1ms. Nepřidávat 86400s k počátku kalendářního dne; pevné 24h/7d intervaly v exploreru zůstávají klouzavé doby. Porovnání používá lokální den i hodinu, opakovanou hodinu průměruje ve stejné hodinové skupině a UI uvádí zónu.
- Dnešní karty/denní panel vylučují sousední dny; při chybějícím dnešku či veličině se starý text vyčistí na „–“, nula zůstává platná. UV cache používá lokální datum, hodinový polling/počet zdrojových requestů se nemění. UV timezone=auto vs browser hodinový index a DST pole 23/25 zůstávají nevyřešené v METEO-048; tato oprava samotná nezaručuje správnost UV v jiné zóně.
- `tests/calendar-days.test.js`: 17 nových testů v oddělených TZ procesech; celkem 80/80. Na původním 3e236bc stejné dvě regrese selhaly (půlnoc null místo10, konec dne2 místo3 řádků). Prague/NY 23/25h, UTC, UTC+14, São Paulo posun o půlnoci, přelom roku/leap day, neplatné/obrácené datum, chybějící data a UV datum cache.
- Browser skript rozšířen o --at (pevný Date), kontrolu init vstupů/kalendářních voleb a skutečné filtry 23/25h; fixture čas počítá přes UTC, aby nevytvářel neexistující jarní hodinu. Dva běhy se třemi konfiguracemi, reálný Chart.js, mobil390, zpožděné CSV/UV fixture. Výsledky docs/testing/calendar-*.json. Skutečné externí služby/firmware tím ověřeny nejsou; výkon není předmětem této opravy.
- Další implementační krok METEO-038: revizní cache souhrnů s invalidací po CSV/MQTT/resetu i změně dne, srovnání proti plným statistikám a měření před/po. METEO-005 pozastavení pollingu na pozadí poté; bez bezlimitní cache tří velkých historií. Main/konfigurace/workflow/archiv se v této etapě nemění.

- Publikace v0.2.1: [076bc08](https://github.com/Michaltymm/Meteo_webovky/commit/076bc0865a34961ebef4cd14e98062976c3ef956) odeslán na codex-dev, vzdálené SHA ověřeno. [Actions #11](https://github.com/Michaltymm/Meteo_webovky/actions/runs/39593972552) **Success**, 44s, build12s/deploy24s, jeden artefakt. Workflow deployment potvrzen, živá data/browser Pages přímo neověřeny; lokální browser používá řízený transport. Main stále `2405c5d7326909a24c41e7066bfdc4a9d1622208`. Následující commit aktualizuje pouze dokumentaci a nový deploy nevyžaduje.

### Etapa 4: sdílené souhrny a pozadí, v0.2.2 (21. 10. 2026)

- METEO-005 DONE, METEO-038 rozpracované. `dataAggregates` je jediný snapshot aktuálního zdroje: globální teplotní extrémy s řádky, denní maximum rain, denní/měsíční součty a validní počty T/RH a dnešní T/RH/P/rain/poslední V. Bez kopií raw historie a bez cache tří stanic. Sdílejí refreshUI/buildDailyGrid/buildAgg/srážkový graf. Pořadí součtů i řazení zachovány; žádná statistika z min/max vizuální redukce. Hodinové agregace/procentuální pokrytí a roční statistiky mají další etapu, neoznačovat celý METEO-038 DONE.
- Cache se ruší v invalidateDerivedData po CSV/MQTT/resetu. Ověření source/length + místního dne a jeho mezí zajišťuje také výměnu pole/půlnoc; in-place změny stále vyžadují explicitní invalidaci. Při neplatných číslech se počítají jen konečné hodnoty, nulové hodnoty se neztrácejí. Chybějící globální extrémy v UI se vyčistí. U sousedních měření stejného dne/měsíce se znovu netvoří textový klíč a nehledá skupina v Map.
- PeriodicRefresh kontroluje document.hidden, generaci relace a poslední pokus dle intervalu. Konfiguraci nesmí předběhnout pollingContext=null. Návrat obnoví jen zastaralé Sheets/UV/overview, také přepočítá UI po změně dne. UV/overview nově sdílí pending Promise, Sheets již sdílení měly. Pokus nikdy neznamená úspěšnou synchronizaci; nové UV chyby nemají retry na každý visibility event. Staré timery zrušené relace zůstávají neplatné. MQTT se při skrytí/návratu neodpojuje ani nereconnectuje; zprávy a již běžící síť se neruší. Ruční refresh/start zůstávají explicitní akce, intervaly ve skrytí neprovádějí periodické dotazy.
- 96/96 Node testů (7 souhrny, 9 pozadí nových); nezávislá reference plných dat, 250k bez dalšího čtení řádků pro další konzumenty, in-place oprava/delete/CSV/MQTT/reset, půlnoc, null/nula, reentrance, pending full, staré timery, ruční refresh, both/MQTT-only bez dalšího klienta. Sdílený VM helper nově zachytává intervaly a visibility listener; původní in-place test doplnil již povinné invalidateDerivedData.
- Výkon a surová data: [ETAPA4](docs/performance/ETAPA4.md). Při 250k refresh po invalidaci89,4→46,3ms, opakovaný79,1→23,1ms, denní karty33,0→0,2ms, denní graf35,4→3,3ms, měsíční27,2→2,4ms. Při 1k malé kolísání i zpomalení, neuvádět univerzální procento. CPU×4/100k cold213,3→136,4ms. JS heap250k56,36→56,48MiB; osm Chart instancí. Není to celá RAM, Web Vitals ani fyzický telefon.
- Browser skutečný Chart/DOM/timery: skryto10min/24h →0 periodických HTTP; návrat10min→3 požadavky (aktivní Sheets + dvě ostatní), další den→4 s UV. Rychlé přepínání nic nepřidalo, oprava starého extrému85→99 zachovala1000originálů, půlnoc vyčistila dnešek. Viditelnost je řízený document.hidden + event, nejde o nativní uspávání OS. Další browser běh ověřil všechny tři konfigurace, 23/25h, mobil390 a všechny taby/metriky. Živý broker/služby/několikadenní soak neověřeny.
- Navrhy_Vylepseni.md zůstává historický audit; aktualizovaná pouze úvodní evidence W06/W14 a odkaz na současné výsledky. Backlog jedině docs/NAPADY_A_ROADMAP.md. Konfigurace, workflow, archiv a main neměněny.

- Publikace v0.2.2: [83da84c](https://github.com/Michaltymm/Meteo_webovky/commit/83da84ca3eb2a335407c4a9c3b9c011af76e9b83) odeslán na codex-dev, SHA ověřeno. [Actions #12](https://github.com/Michaltymm/Meteo_webovky/actions/runs/39598503481) **Success**, 33s, build 12s/deploy 12s, jeden artefakt. Main zůstává `2405c5d7326909a24c41e7066bfdc4a9d1622208`. Workflow deployment potvrzen, přímé živé widgety Pages neověřeny. Následující aktualizace paměti je pouze dokumentace a nový deployment nevyžaduje.

### Etapa 5: hodinové souhrny a podklady, v0.3.0 (21. 10. 2026)

- METEO-038 pokračuje, žádné nové ID. `dataAggregates` přidává indexy start/end každého dne, `hourlyDay` projde jen jeho originální řádky. Nejvýše osm dnů v LRU mapě aktuálního snapshotu; ne všechny hodiny celé historie. Invalidace CSV/MQTT/reset/oprava/půlnoc zahodí i hodiny a vyčistí cmpDataQuality.
- Vzestupné timestampy s původním pořadím uvnitř duplicit zachovávají součty původního stable sortu. Průměry nad plnými konečnými T/RH/P, nula platná, null/nekonečno nezastupovat nulou. Žádné automatické odstranění duplicit. Dataset má sampleCounts/uniqueCounts pro tooltip, porovnání již používá spanGaps=false (dílčí METEO-036). Stejná původní hodina s dvěma offsety stále jeden průměr, ale dvě pozorované hodinové skupiny.
- Rozbalovací „Podklady hodinových průměrů“: záznamy vs různé interpretované časy, číselné hodnoty metriky, skupiny místní hodiny+offsetu s daty / existující skupiny dne, délka dne, span časů a nejdelší rozdíl sousedních různých časů. Jmenovatel na minutové mřížce, testované současné 23/25h a půlhodinové DST. Nejde o procento dostupnosti, souvislé pozorování ani automaticky výpadek. Legacy CSV bez offsetu nerozliší dvojí podzimní timestamp; METEO-048 zůstává otevřené. Panel rozlišuje částečnou/celou dostupnou načtenou historii a používá textContent.
- 110/110 Node testů, 14 nových. Reference původního algoritmu, floating-point pořadí duplicit, 0/null/nonfinite, sparse endpoints, empty day, LRU, warm čtení bez scan250k, historická oprava/reset, tooltip/partial, Prague/NY/UTC+14/Lord Howe včetně 24,5/23,5h a dvou podzimních offsetů. Původní spojení chybějící hodiny reprodukováno na c37227f (null + spanGaps=true), nyní null + false.
- Chromium/Chart.js s řízenými CSV/UV: všechny tři konfigurace, hodinový průměr a n, details/tooltip, dva tématy a mobil390; 2/25 a 2/23 hodinových skupin, skutečný rozdíl1h, prázdná jarní hodina, žádné pageErrors/overflow. Screenshot vizuálně zkontrolován. Smoke všech tabů/metrik a pozadí prošly; živé služby/firmware/broker tím ověřeny nejsou.
- [Výkon a surová data ETAPA5](docs/performance/ETAPA5.md): 250k cold compare35,3→28,4ms, opakované32,7→5,1ms; CPU×4/100k cold98,0→53,5ms a warm91,3→21,8ms. Malé1k první porovnání7,3→9,2ms kvůli novým podkladům; neuvádět univerzální zrychlení. Heap250k56,31→56,53MiB a osm Chart instancí i po30cyklech. LRU limit není omezení počtu uživatelem vybraných grafových řad; JIT/CSV/síť/Web Vitals/multiday nejsou měřené.
- METEO-038 zůstává rozpracované kvůli ročním konzumentům a vymezení pozorovaného času/dostupnosti podle ověřeného měřicího plánu. HTTP CFG.interval není měřicí interval senzoru. Poté bateriový modul METEO-019/020/031 bez SOC/energie jen z V; explicitní zóna/UV v METEO-048 samostatně. Konfigurace, workflow, archiv a main neměněny.

- Publikace v0.3.0: [07e63b1](https://github.com/Michaltymm/Meteo_webovky/commit/07e63b1f1808d9dfe97529e6e6f8139f64d6a494) odeslán na codex-dev, vzdálené SHA ověřeno. [Actions #13](https://github.com/Michaltymm/Meteo_webovky/actions/runs/39602279948) **Success**, 30s, build 12s/deploy 10s, jeden Pages artefakt. Main stále `2405c5d7326909a24c41e7066bfdc4a9d1622208`. Úspěšný deployment workflow není přímá kontrola živých widgetů; lokální browser měl řízené CSV/UV. Následující commit mění pouze dokumentaci.

### Etapa 6: sdílené roční statistiky, v0.3.1 (21. 10. 2026)

- METEO-038: `dataAggregates.years` obsahuje indexové meze v sestupných originálech. Lazy `annualStats(year,snapshot)` cachuje jen skutečně vyžádané roky aktuálního datasetu; měsíční průměry sdílejí původní součty/počty. Roční součty v původním pořadí, rekordové shody vybírají nejnovější řádek a stejné měsíční hodnoty kalendářní pořadí. Žádná statistika z redukovaných grafů. Dočasné odkazy rain pro stable sort se neuchovávají, pouze výsledky; nejde o cache historie dalších stanic.
- Invalidace přes původní CSV/MQTT/reset/opravy/datum. Opakovaný render nepřepisuje možnosti filtru; zaniklý rok i prázdná historie přejdou na dostupnou volbu. Nonfinite hodnoty se do ročních výsledků nezapočítají, nula zůstává validní.
- METEO-017/049: potvrzené nepřesné popisky „Max srážky/h“ a „Max za24h“ opraveny při zachování čísel. První je maximum rainInc jednoho záznamu, druhý legacy rozdíl čítače mezi začátkem a koncem okna do 24h v jednom roce. Neřeší reset a není prokázaným úhrnem. Maximum denních rain není roční součet. Skutečné úhrny/intenzity nadále vyžadují ověřený význam rain/rainInc, jednotky, reset a interval měření; CFG.interval je HTTP polling.
- 119/119 Node testů, devět nových: nezávislá reference ročních hodnot a osmi žebříčků přes několik let, floating-point pořadí, rekordové shody/0/null/nonfinite, lazy výběr roku, 250k bez opakovaného čtení, CSV/MQTT/reset/oprava/delete, filtr/empty, duplicitní rain/reset a lokální hranice roku Prague/Los Angeles. Syntax inline JS/Python, evidence JSON/verze a diff kontrola prošly.
- Skutečný browser DOM/Chart.js, tři původní konfigurace a řízené CSV/UV: 1000 řádků/tři roky, všechny tabulky a čísla shodné s bf31182 i po opravě starého záznamu. Přepínání roku bez requestů, filtr/empty/removed year, tooltip, dvě témata a 390/1280px bez přetečení/page errors. Mobilní screenshot prohlédnut. Živé služby, firmware, broker a dlouhý provoz tím ověřeny nejsou.
- [ETAPA6 — metodika a surové JSON](docs/performance/ETAPA6.md): 1k/10k/100k/250k, sekvenční běhy; při 250k roční po invalidaci 177,2→98,9ms a opakované 160,7→1,2ms. CPU×4/100k 384,9→204,3ms a 368,6→3,7ms. Cold refresh250k 54,1→54,2ms (bez zrychlení), heap po GC 56,88→56,83MiB (malý rozdíl), DOM 3307→3307 a Chart 8→8 po 30 cyklech. Měří synchronní volání a DOM, ne pozdější paint, celou RAM, Web Vitals, síť/parser nebo fyzický mobil. První výpočet stále může blokovat hlavní vlákno.
- METEO-038 má dokončené sdílení hodin/denních/měsíčních/ročních výsledků a rozlišení pozorovaných časů/počtů. Celé ID zůstává rozpracované: dostupnost potřebuje ověřený plán senzoru. Následuje METEO-019/020/031 teplota×napětí s kvalitou párování; před fyzikální interpretací ověřit umístění čidla, bez SOC/kapacity/energie jen z V. Zóna/UV METEO-048 a omezená cache004 samostatně. Konfigurace, workflow, archiv a main nezměněny; Navrhy_Vylepseni pouze aktuální úvodní evidence.

- Publikace v0.3.1: [f807173](https://github.com/Michaltymm/Meteo_webovky/commit/f807173f77a033a4648ab4af1667798649941d10) odeslán na codex-dev, vzdálené SHA ověřeno. [Actions #14](https://github.com/Michaltymm/Meteo_webovky/actions/runs/39606840157) **Success**, build 16s/deploy 9s, celkem 33s, jeden Pages artefakt. Main stále `2405c5d7326909a24c41e7066bfdc4a9d1622208`. To potvrzuje deployment workflow; přímé widgety živých Pages zde nejsou ověřeny. Následující commit mění pouze dokumentaci.

### Etapa 7: analýza nad75 a první T/V + AH/VPD, v0.4.0 (21. 10. 2026)

- Analýza v centrální roadmapě:8 nových076–083, nikoliv umělé doplnění do15duplicit. Plán měření076, vliv vzorku/denní skupiny077, rozklad změny RH078, informativní mezery079, společná tlaková komponenta080, experiment před/po s kontrolou081, empirický sezónní kalendář082, podpis původu083. Každý má vstupy/proveditelnost/nové požadavky/řešení/výkon/prioritu/obtížnost/vazby/omezení/test; žádný nový návrh není vydáván za implementovaný. Dvanáct starších ID rozšířeno, historický audit zachován.
- Realizovány právě tři změny: METEO-019/031 základní explorativní analýza, METEO-013/012 AH/VPD, METEO-010 omezení pohybu. Welford z úplných původních T/V, cache jednoho rozsahu a XY biny24×24 se skutečnými reprezentanty+extrémy; timestamp tooltip, count/unique/days, obě grafické osy s jednotkami, žádná statistika z vizuální redukce. Nuly platné, žádné doplňování senzorů; r/sklon při n<3 či nulovém rozptylu nedostupné. Základní r není statistická průkaznost, nezaměnit za teplotní koeficient článku.
- Rozsahy7/30 × 24 h končí nejnovějším měřením, all je načtená historie. Full historie se načte jen při explicitním otevření standardním ensureFullData (jeden požadavek); přepnutí rozsahu nic nepřenáší. Callback po full označí pohled dirty a vykreslí ho jen když zůstal aktivní; řeší pravdivý partial/full text a nevytváří skryté grafy při odchodu jinam. Generační guardy původní.
- AH/VPD ze stejného T/RH, vodní reference/obor/vzorce v details, pouze konečné hodnoty v platném oboru; původní Td nezměněn. Aktuální dvě karty a dvě explorer volby, statistiky z plných hodnot, zaokrouhlení až při zobrazení. Výpočty nejsou teplota listu/povrchu ani doporučení zálivky.
- Motion preference čtená při konstrukci a za běhu, omezuje Chart/CSS/scroll. Při vypnutí omezení původní malé grafy obnoví300 ms, explorer a nové velké grafy zůstanou false. Ostatní ARIA/fokus/touch nadále METEO-010, nikoliv DONE.
- 132/132 Node testů,13 nových, skutečný inline kód v rozšířené VM (motion event). Reference fyzikálních veličin, stabilní dvouprůchodová Pearson/regrese, velký offset, null/0/duplicitní časy,250k plných párů/původní extrémy/omezené grafy, cache/rozsah, CSV/MQTT/reset, živá preference. Browser skutečné tři konfigurace+řízené CSV/UV:924 párů/r≈1, bez V0 párů, 0 V platné/konstantní r null; bez skrytých grafů při full, metadata plné historie, oprava starého CSV V0 → 0,02 při 1000 originálech. Dvě témata, 390px, motion/CSS/start/live, AH/VPD historie, žádný overflow/page error. Screenshot prohlédnut, smoke všech tabů/deseti explorer voleb prošel; jeho časy kvůli souběhu s Node nejsou srovnávány.
- [ETAPA7 a surové důkazy](docs/performance/ETAPA7.md): sekvenční 1k/10k/100k/250k před/po běžných pohledů; rozdíly oběma směry, ne plošné zrychlení. Při 250k cold refresh61,5 → 54,2 ms, explorer40,4 → 43,5 ms; CPU×4/100k cold130,9 → 139,6 ms. Nová analýza250k cold55,7 ms/warm6,1 ms, VPD29,2 ms; CPU×4/100k141,4/28,8/66,4 ms. Zavřený heap56,72 → 56,68 MiB a8 Chart; otevřená analýza57,55 MiB a10 Chart i po 30 cyklech. Nejde o celou RAM/OS mobil/paint/Web Vitals/síť/parser nebo vícedenní soak. HTML bez komprese+12514 bajtů.
- Další etapa: potvrdit metadata čidel/epoch a skutečný kontrakt času, potom METEO-019/020/031 podmíněná srovnání a077 vliv dnů, případně malý078 rozklad RH nad061. Planner076 až s ověřenou referenční četností, sezónní082 až s dostatečně dlouhou homogenní historií. Dostupnost027 a srážky017/049 stále mají datové blokery, SOC024 zůstává zamítnuté. Konfigurace, workflow, server, archiv a main nezměněny. Firmware, broker a živé služby zde neověřeny.

- Publikace v0.4.0: analýza [d6e343c](https://github.com/Michaltymm/Meteo_webovky/commit/d6e343c472f8cf291c2d191161b763cb1226a7df), implementace a důkazy [25b7048](https://github.com/Michaltymm/Meteo_webovky/commit/25b7048eba1b806b55b2b195cf70ec402dc69618), obojí na codex-dev se SHA ověřeným proti origin. [Actions #15](https://github.com/Michaltymm/Meteo_webovky/actions/runs/39614305462) **Success**, build16s/deploy30s, celkem57s, jeden Pages artefakt. Main stále `2405c5d7326909a24c41e7066bfdc4a9d1622208`. Ověřený workflow deployment není přímé načtení živých widgetů. Následující commit mění pouze dokumentaci, HTML stále v0.4.0.

### Etapa 8: METEO-078 rozklad RH v úseku, v0.5.0 (21. 10. 2026)

- Po kontrole čistého `7aa843e` a shody s origin zvolen navazující P1/nízká 078. Hotové souhrny, T/V, AH/VPD a motion neopakovány. METEO-078 nyní DONE: matematický rozklad dvou stavů nad013/061 bez potřebných nových FW/HW/dat. Žádné nové ID ani plošné dokončení dalších rozpracovaných funkcí. Údaj „12“ v předchozí etapě znamená12skupin rozpracování, ne12unikátních starších ID.
- `humidityChange(start,end)` sdílí saturationPressure (kapalná voda včetně pod 0 °C, −45..60°C a 0<RH≤100%). e=es·RH/100; RH2/RH1=(es1/es2)·(e2/e1), Δln(RH)=Δln(e)−Δln(es). Vše v plné přesnosti, formátování až v UI. Původní RH/T se nemění, rozdíly nejsou procentní body; neprokazuje zdroj/odtok vody ani příčinu. Při nulové RH, chybějícím/mimooborovém vstupu, shodném/neplatném čase a číselném podtečení vrací důvod nedostupnosti. Kontrolní RH při stejném e nad 100% se označí jako formální překročení nasycení, ne měření či možný setrvalý stav bez kondenzace.
- Native details v průzkumníku pro temp/hum/temp_hum/dew/absHum/vpd, reaguje na celé původní endpointy slideru. Vstupy i časy s UTC offsetem, faktory a zaokrouhlené logaritmické příspěvky. Platnost kalibrace/umístění mezi body vždy označena neověřená, epoch metadata071 nejsou odhadována. Průběh mezi body ani nepozorované mezery se nehodnotí. Nekompatibilní metrika, prázdný/jednobodový rozsah či invalidace vyčistí/skryje panel.
- 142/142 Node testů (10 nových): konstantní e/ohřev, izotermická změna páry,400 kombinací v oboru s nezávislým poměrem RH, identické stavy/RH100, nasycení,0/null/NaN/out-of-domain, podtečení/malé číslo, shodný/neplatný čas, DST fold,2 čtení250k, skutečné endpointy slideru/clear/reset. Zaokrouhlená nezávislá es reference vyžaduje 1e−9 toleranci RH, nikoli absolutní 1e−12; samotná algebraická identita testována 1e−12.
- Skutečný browser/Chart.js se třemi původními konfiguracemi a řízeným CSV/UV: správné faktory při stejném RH a různém T, UTC offsety, slider, žádné další požadavky;0/missing/nasycení, unrelated/empty clear, dvě témata a320/390 px bez trvalého přetečení/page errors. Screenshot prohlédnut. Po změně viewportu test čeká 100 ms na existující Chart ResizeObserver; okamžitý scrollWidth během resize není ustálený layout. Zachována i integrační kontrola T/V/motion a opravy starého CSV.
- [ETAPA8 — cílené měření a JSON](docs/performance/ETAPA8.md): před/po 1k a 250k,5 vzorků, sekvenčně bez souběžných testů. Slider1k5,4 → 5,7 ms,250k 23,5 → 20,3 ms; explorer 1k 6,0 → 6,9 ms,250k 47,7 → 39,5 ms. Nejde o tvrzení zrychlení grafů; nový výpočet O(1) nemění staré O(n) statistiky/sampling. Opakovaný široký audit ani čtyři velikosti/CPU×4 z etapy 7 neprováděny. Síť/parser/OS mobil/živé Pages tím neověřeny.
- Konfigurace, workflow, závislosti, server, archiv, původní měření i main nezměněny. Další vhodná etapa077 vliv jednotlivých dnů na T/V vztah;071 metadata a048 zóna dále, bez slibů o kapacitě baterie nebo srážkových úhrnech017/049.

- Uložení v0.5.0: [1003743](https://github.com/Michaltymm/Meteo_webovky/commit/100374322a4b675c74c904afe56831ca7a8ff724) odeslán do codex-dev, ověřeno přes ls-remote i veřejnou stránku commitu. Main stále `2405c5d7326909a24c41e7066bfdc4a9d1622208`. Veřejné Actions i konkrétní pages.yml při závěrečné kontrole zobrazovaly jako nejnovější run #15 pro25b7048/v0.4.0, nový běh pro1003743 nebyl nalezen. To není potvrzení chyby CI ani důkaz deploymentu v0.5.0; důvod z read-only veřejných podkladů nezjištěn. Místní142testy a browser prošly, deployment zatím NEOVĚŘENÝ. Další dokumentační commit toto pouze zaznamenává, kód neopakovat ani netestovat znovu jen kvůli kontrole publikace.

### Etapa 9: METEO-077 denní citlivost T/V, v0.6.0 (21. 10. 2026)

- Po fetch ověřen čistý21e0f3f = origin/codex-dev; origin/main stále2405c5d. Zvolen navazující P1 úkol077, rozdělen na hotovou denní analytiku a budoucí přímé dohledání párů063. Žádné nové ID ani falešné globální DONE; předchozí078 zůstává DONE.
- `batteryAnalysis` zachovává původní plný Welford průchod a grafické reprezentanty; navíc po místních dnech vytváří centrované souhrny. `mergePairMoments` skládá dva souhrny bez odečítání velkých téměř stejných čtverců; `batteryDaySensitivity` prefix/suffix O(n+d), žádné d kopií/skenů historie. Do výsledku jediné battery cache pouze meze/počty amax3příklady dnů; dočasné souhrny se uvolní. Zůstávají null/0/duplicity i úplné páry ze stejného řádku.
- Panel potřebuje≥3 místní dny, po vynechání≥3páry a nenulový rozptyl T/V; neplatný číselný rozsah také nedostupný. Rozsah je jen přes dostupné výsledky, neplatné vynechání se nezamlčí. Vlivný den zvlášť absolutníΔr aΔsklonu, při přesné shodě novější den. Nejde o interval spolehlivosti nebo důkaz chyby čidla. Kalibrace/umístění neověřeny, dny mají nestejné N, časová závislost trvá; žádné SOC/kapacita/energie.
- Native details + tři tlačítka (r/sklon/nedostupný zbytek), přechod do existujícího průzkumníku celého místního dne, napětí s možností přepnout T. Žádný fetch nebo konstrukce grafu, nové datum dostane fokus. UI výslovně uvádí případné řádky mimo okraj analytického rozsahu. Nejde o přímý výpis všech T/V párů; ten zbývá s063 a platností reference po refreshi. Invalidace/reset vyčistí texty i akce.
- 153/153 Node testů,11 nových v battery-sensitivity: nezávislý dvouprůchodový přepočet každého vynechání, lineární±, jediná vlivná dvojice, posunutý celý den (nikoli ověřená epocha), konstantní zbytek/malé N, null/0/duplicity, velké offsety a numerický rozsah,250k s jediným čtením zdroje/cache,7d/reset, přesné shody, DST Europe/Prague. Browser tři původní konfigurace+řízené CSV/UV/Chart: všechny nové stavy, přechod dne bez requestů, původní AH/VPD/078/motion/oprava starého CSV zachovány,320/390px/obě témata, žádný page error; screenshot nové analýzy prohlédnut.
- [ETAPA9](docs/performance/ETAPA9.md): skutečný sekvenční profil před/po1k/10k/100k/250k,5vzorků/medián. První otevření250k57,2→71,1ms (nová práce navíc), opakované6,6→6,3ms. Stále10grafů po30cyklech; přibližně+56KiB heapu v teplém250k scénáři, nikoli měření celé RAM/vícedenního úniku. Pozorovatel opakovaného battery buildu0změn uzlů/textu (atributy nesleduje), přidány stálé prvky panelu. HTML+7392bajtů. Nové API/worker/knihovna se nepřidávají; reálný slabý mobil by bylo třeba změřit před dalším offloadem.
- Změněny jen index, test077, browser dev script, release notes, roadmapa/audit a výkonové důkazy. Konfigurace, server, workflow, archiv, původní data a main nezměněny. Neověřeny živé služby/broker/HW/firmware/OS mobil ani widgety Pages. Deployment dokládat samostatně.

- Uložení a publikace etapy9: [8457fde](https://github.com/Michaltymm/Meteo_webovky/commit/8457fdeb6ca8e6ecfdad22f4ae823c9f43361f9d) odeslán do codex-dev, vzdálené SHA ověřeno. [Actions #17](https://github.com/Michaltymm/Meteo_webovky/actions/runs/39638764748) pro tento commit **Success**, build14s/deploy10s/celkem34s, jeden Pages artefakt. Main stále2405c5d. Nově viditelný i předchozí [#16](https://github.com/Michaltymm/Meteo_webovky/actions/runs/39627880077) pro1003743/v0.5.0, Success44s — nejistota etapy8 o deploymentu je tím uzavřena, tehdejší popis kontroly zachován jako historie. Následující commit pouze ukládá tuto paměť, kód/testy neopakuje a verzi nezvyšuje. Přímé živé widgety neověřeny.

### Etapa 10: METEO-063/077 původní záznamy dne, v0.7.0 (21. 10. 2026)

- Čistý9c017bb ověřen fetch/ls-remote; main stále2405c5d. Navázáno na hotovou denní analytiku, bez nového auditu/backlogu. METEO-077 DONE pro plánované vynechávání dnů + dohledání podkladů; METEO-063 má hotové T/V dny, širší maxima/hodinové/odvozené vstupy zůstávají rozpracované. Žádné nové ID.
- Native details v citlivosti T/V. Volba byR/bySlope/undefinedDay jen podle dostupných výsledků; nejvýše50původních záznamů na stránku. Průnik dne a přesného původního7/30/all rozsahu včetně hraničních/missing řádků, ne jen párové nebo grafické reprezentace. UTC offset rozlišuje opakované místní časy; plné String(number) hodnoty, pořadí v této historii, důvod vynechání chybějící/nečíselné T/V, plný/zbylý počet/r/sklon, vzorce a verze. Pořadí není backendové ID; zdrojový CSV text se neuchovává. Celý den dále původními tlačítky exploreru.
- `historyRangeBounds` vytažena z původní binární funkce exploreru; vrací jen indexové meze bez řezání/skenu historie. Explorer používá stále svou původní jedinou cache. `batteryRecordView` drží snapshot/analysis identity, stanici, rozsah, druh výsledku, meze a stránku; žádné pole řádků. Otevření O(log n+p), stránkování O(p), p≤50; zavřený výpis nenačítá zdroj. Původní plný Welford/sensitivity/sampling ani statistiky se nemění.
- `invalidateDerivedData` výpis smaže/zavře/skryje a uvolní referenci. Stejně změna analytického rozsahu a zavření details; před stránkováním kontrola identity zdroje i jeho délky, snapshotu/analýzy, stanice, rozsahu, dne cache a volby. Mutace pole in-place nadále MUSÍ invalidovat jako dříve. HTML buňky escapované, info přes textContent, žádné vložení poznámek do markup. Přístupná nativní tabulka/hlavičky/region posunu, klávesnice a stav stránky; mobil bez celostránkového přetečení.
- 165/165 Node testů,12nových v battery-records.test.js; originální páry/missing/0/duplicitní časy/plné číselné hodnoty, kompletní stránkování a stejné statistiky, hraniční7d,250k (<100čtení otevření, přesně50další), snapshot/rozsah/delece/station/CSV/MQTT/reset/close, nedostupný zbytek, missing/constant V, escapování a25h den se dvěma02:30/UTCoffsety. Browser skutečné tři konfigurace+řízené CSV/UV/Chart: Enter/stránky/výběr/rozsah a reset, původní AH/VPD/078/motion i oprava starého CSV zachovány;0V platný i ve výpisu. Obě témata320/390px, žádné page errors/extra fetch/Chart; screenshot prohlédnut.
- [ETAPA10](docs/performance/ETAPA10.md): cílené sekvenční před/po1k/250k, ne opakování celého dřívějšího auditu. Nový výpis1,5ms, stránka0,6ms v obou velikostech, DOM50řádků. Rozdíly původních grafů nejsou tvrzením zrychlení. Konfigurace/server/workflow/archiv/původní měření/main nezměněny; žádná závislost, síťový požadavek nebo nový graf. Živé služby/broker/HW/firmware/OS mobil/Pages widgety neověřeny.
- Další vhodná etapa063: podklady hodinového průměru v Porovnání dnů s počty, originály a důvody vyloučení; opět líně/po stránkách/pro aktuální snapshot, bez opakování hotové077 analýzy. Metadata071 a explicitní časový kontrakt048 zůstávají vlastními úkoly.

- Uložení/publikace etapy10: [d1e42e3](https://github.com/Michaltymm/Meteo_webovky/commit/d1e42e3f9edb47cf39375b7a893c93a003498509) odeslán na codex-dev a SHA ověřeno proti origin. [Actions #18](https://github.com/Michaltymm/Meteo_webovky/actions/runs/39677857017) **Success**, build17s/deploy10s/celkem36s, jeden Pages artefakt. Main stále2405c5d. Následující commit pouze zaznamenává ověřené nasazení, nemění HTML ani verzi0.7.0; hotové testy/analýzu neopakovat. Přímá kontrola živých widgetů tím není provedena.

### Etapa 11: METEO-063 podklady hodinových průměrů, v0.8.0 (21.–22. 10. 2026)

- Navázáno na čistý `26af1c1` = origin/codex-dev, main stále `2405c5d`. Hotové077 a předchozí analýzy zachovány. Dílčí063 pro hodinové průměry DONE; celé063 dál rozpracováno pro maxima a další odvozené hodnoty. Žádné nové ID.
- Porovnání dnů: kliknutí na bod grafu nese původní den/veličinu/hodinu; stejné volby dostupné klávesnicí v nativním details. T/RH/P používají nezávislou validitu. Výpis všech původních řádků hodiny včetně missing/0/duplicit, hodnoty bez tabulkového zaokrouhlení, čas/UTC offset, důvod vynechání, součet/počet/podíl i jedno desetinné místo grafu, vzorec/verze. Průměr není vážen časem; částečná historie přiznána. Prázdná hodina nedostane řádek ani průměr. Pořadí není trvalé ID, zdrojový CSV text se neuchovává; zobrazení času dosud po sekundách, interní milisekundy zachovány.
- `hourlyDay` v původním průchodu navíc skládá pro24hodin jen souvislé indexové rozsahy; podporuje rozdělenou hodinu při větším posunu času. Součty ve stejném stabilním vzestupném pořadí jako dříve. Tabulka O(s+p), s počet úseků hodiny, p≤50, bez pole všech řádků/indexů. LRU osmi dnů zachována; otevřený výpis smí držet jeden malý souhrn do zavření/invalidace, i když je vytěsněn z LRU.
- CSV/MQTT/reset/oprava/delece/stanice nebo změna porovnání výpis zavře, vyprázdní a zahodí referenci. Před stránkou kontrola identity snapshotu, pole/délky, stanice, dne a výběrů. In-place mutace nadále musí invalidovat. Escapované buňky, přístupné hlavičky/status/region posunu; žádný další request, graf ani závislost. Konfigurace/server/workflow/archiv/main neměněny.
- **180/180 Node testů**,15nových: celé původní stránky/hodnoty, nezávislé senzory,0/null/duplicity, stabilní součet, prázdno,250k se čtením pouze stránky, LRU, všechny životní cykly, XSS, kliknutí do správného datasetu a DST Praha/Lord Howe/Troll (dvě oddělené části stejné hodiny).
- Browser s reálným DOM/Chart.js a třemi původními konfiguracemi/řízeným CSV/UV: nezávislý úplný součet/počet/průměr, tři veličiny, missing i nuly,480původních záznamů vs50DOMřádků, Enter/stránky/prázdné hodiny/kliknutí na skutečný bod, skutečná CSV oprava zavře starý výpis. Obě témata320/390px, horizontální posun klávesnicí, žádné page errors/extra HTTP/Chart; screenshot prohlédnut. První harness kontroloval šířku před dokončením Chart resize; přidána150ms stabilizace testu, produktová chyba nezjištěna.
- [ETAPA11](docs/performance/ETAPA11.md): sekvenční1k/250k před/po,5vzorků/medián. První porovnání250k23,3→25,0ms, opakované4,7→5,3ms; nová funkce má režii, nejde o optimalizační tvrzení. Hustá samostatná250k hodina: otevření1,4ms/stránka0,6ms,50DOMřádků,po20cyklech prázdné tělo/nullreference, stejný počet uzlů a8grafů. CDP paměť neklesá ihned po zavření, žádný příslib vícedenního soak. Živé služby/broker/HW/firmware/fyzický mobil a přímé Pages widgety neověřeny.
- Další vhodná etapa063: dohledání původních teplotních extrémů, s přesným pravidlem shod a platností reference. Explicitní zóna048/revize zdroje a metadata071 zůstávají samostatně; nezavádět srážkovou interpretaci bez017/049.

- Uložení etapy11: [5d0a427](https://github.com/Michaltymm/Meteo_webovky/commit/5d0a4279a7c7adfc65db99955f80a8a2fa811547) odeslán na codex-dev. [Actions #19](https://github.com/Michaltymm/Meteo_webovky/actions/runs/39733500427) Failure ve fázi testů, build16s/celkem20s, žádné nasazení. Po změně reálného dne na22.10. místní179/180 odhalilo starou fixture chybu background-refresh: `visibleDay` z dne vyhodnocení skriptu oproti později instalovanému fixnímu21.10. Date. Stejný pád reprodukován na výchozím HTML26af1c1. Test po instalaci mockDate synchronizuje počáteční snapshot; produktové HTML/verze beze změny, browser/výkon se neopakuje. Po opravě22.10. opět **180/180** (7,64s),0fail/skip. Následující výsledek publikace zaznamenat samostatně.

- Závěrečné ověření publikace etapy11: oprava fixture v[566e12c](https://github.com/Michaltymm/Meteo_webovky/commit/566e12cbfdce00db7e02e30ccd059b0a524c61d5) odeslána na codex-dev; [Actions #20](https://github.com/Michaltymm/Meteo_webovky/actions/runs/39733762145) **Success**, build22s/deploy10s/celkem42s, jeden artefakt. Nasazené HTML odpovídá funkčnímu commitu5d0a427, verze0.8.0. Main stále2405c5d. Další dokumentační commit pouze ukládá tento stav; testy/browser/měření se kvůli němu neopakují. Přímá kontrola widgetů Pages zůstává neprovedená.

### Etapa 12: METEO-063 původní globální teplotní extrémy, v0.9.0 (22. 10. 2026)

- Čistý `08e531a` = origin/codex-dev, main stále `2405c5d`. Navázáno podle existujícího063 bez nového auditu/backlogu. Dílčí podklady globálních extrémů DONE; celé063 dál rozpracované pro roční/denní extrémy a odvozené metriky. Hotové077/078/hodinové podklady zachovány.
- Ve společné kartě Statistika dvě nativní tlačítka + details/volba min/max. Původní vybraný řádek, přesná T a původní doprovodné RH/P/V, čas se sekundami/UTC offsetem, pořadí aktuální historie, validní/vynechané teploty a přesné shody, verze/pravidlo. Rozsah všech načtených záznamů včetně chybějících T; quick400 označen částečný, full celá dostupná načtená historie. Není to denní/roční filtr ani ověřený klimatický rekord. Pořadí není ID backendu, kalibrace/umístění071/zóna048 nejsou předstírány.
- `dataAggregates.temperature` přidává count,minIndex/maxIndex,minTies/maxTies v původním jediném průchodu. Číselné nuly i duplicity platí, shody přesně před zaokrouhlením. Přísná porovnání a původní minRow/maxRow identity zachovány: první v sestupném zdroji, při shodném čase původní pořadí. Bez seznamů shod/kopií historie a bez statistik z vizuální redukce. Otevření nad hotovým souhrnem max3čtení vybraného/prvního/posledního řádku i při250k shodách; jeden DOMřádek.
- Stav jen snapshot/kind/index/stanice/fullLoaded. Invalidace i změna identity/délky/denní cache/stanice/fullLoaded nebo zavření zahodí ref a HTML. In-place mutace musí nadále invalidovat. Buňky escapované, kontext textContent; žádný další request/graf/závislost. Konfigurace/server/workflow/archiv/main neměněny.
- **193/193 Node testů**,13nových v temperature-record: přesné výhry/shody/indexy, rozdílné hodnoty stejně zaokrouhlené v kartě, min=max0, null/nefinite/řetězec a nezávislé RH/P/V, quick/full,250k max3čtení a žádné seznamy, všechny zdrojové/CSV/MQTT/in-place/stanice/reset/den/fullLoaded/close cesty, XSS, nezávislost ročních/porovnávacích filtrů, oba UTC offsety při DST02:30. Původní souhrny a výsledky zachovány.
- Browser reálný DOM/Chart/start/parser, tři původní konfigurace s řízeným CSV/UV: quick400→full1000 zavře staré podklady, úplné nezávislé počty/shody/řádek, Enter/volby,0T/allmissingT, skutečná oprava starého CSV a změna stanice. Obě témata320/390px bez overflow, horizontální posun klávesnicí;0pageerrors/extraHTTP/grafů. Screenshot prohlédnut; pevná hlavička na elementovém snímku překrývá horní část při posunu kvůli screenshotu.
- [ETAPA12](docs/performance/ETAPA12.md): cílené sekvenční1k/250k před/po,5vzorků. Cold refresh250k48,4→45,7ms, opakovaný21,0→21,2ms; nejde o optimalizační tvrzení. Podklady maxima0,5ms/minima0,3ms, po20cyklech prázdné tělo/nullref,8grafů. CDP paměť se neuvolní okamžitě, žádný příslib vícedenního provozu. HTML+7414B. Živé služby/broker/HW/firmware/fyzický mobil a přímé Pages widgety neověřeny, nasazení doložit samostatně.
- Další vhodná malá etapa063: dohledání původních vstupů pro odvozené Td/AH/VPD, s platným oborem a jasným rozlišením vypočtených hodnot. Roční/denní extrémy a další rozsahy zachovat jako samostatné dílčí pokračování063, nevydávat globální podklady za úplné DONE celéhoID.

- Uložení a publikace etapy12: [d16acdb](https://github.com/Michaltymm/Meteo_webovky/commit/d16acdb4b093d2fa8f4c18824bb8f4817919900a) odeslán do codex-dev, [Actions #21](https://github.com/Michaltymm/Meteo_webovky/actions/runs/39735320314) **Success**, build19s/deploy14s/celkem42s, jeden artefakt. Main stále2405c5d. Následující commit jen ukládá tento stav; HTML0.9.0, testy/browser/profily se kvůli dokumentaci neopakují. Workflow je důkaz deploymentu, nikoli přímé kontroly živých widgetů.

### Etapa 13: Analytické grafy, v0.10.0 (22. 10. 2026)

- Explicitní nové zadání uživatele nahrazuje dřívější další krok063. Výchozí čistý `df1beb5`, main2405c5d. Práce na codex-dev, hotové063/077/078 a všech83ID zachovány. Nové ID nevzniká; konkrétní dílčí004/007/019/020/025/028/029/030/032/034/036/037 jsou doplněné v roadmapě, nikoli falešné obecné DONE.
- [ANALYTICKE_GRAFY](docs/ANALYTICKE_GRAFY.md): devět karet T/min/max, RH/Td/T, P, raincounter, T/V, V/mVh/denníVextrémy/nočníúsek, XY T/V/r/regrese/den-noc, T všech3stanic/ΔT a vlastní T/RH heatmapa. Období24h/7/30/90/365/all/custom, vlastní datum v localDayBounds,3/2/1sloupce, společný/samostatný výřez+kurzor, zoom/pan, nativní legenda, rozšíření/Escape a PNG. Canvas dotyk/klávesnice, ovládání44px. Stávající vzhled/témata zachované.
- Historie aktivní stanice nadále store/relace/ensureFullData, i po změně stanice. Čistý parseHistoryCSV vytažen z původního parseAndStore, stejné řazení/rok/null/0/uvozovky. Cizí stanice získávají actual cfg a export až pro porovnání, sekvenčně, dedup/abort/identityguard, nikdy switchStation ani commit do aktivního store. Cache T Float64Array16B/validní řádek,8MiB/stanice a16MiB/LRUcelkem; neuchovává cizí CSV/ostatní senzory. Ruční obnova, stáří a chyba/starácache viditelné; nejde o obecný TTL návrh004.
- Plné Welford a statistiky předsamplingem. Model sdílí jeden rozsah a memo pro vyhlazení/noční text/porovnání. Časový minmax≤600 včetně nulových značek velkých mezer, XY≤580 skutečných24×24 reprezentantů+extrémy, derivative≤396minmax bodů z plných sousedních párů pro0<Δt≤3h. Smoothing5měření není časově vážené. Porovnání jen původní časy, nejbližší nepoužitý do10min, při shodě dřívější/firstduplicate; O(nlogm), exact rychlá větev O(n), ne globální optimum. Počty/odchylky uvedené.
- Lazy nové grafy u viewportu, překreslení jen viditelné. Max8nových Chart+heatcanvas, po odchodu destroy/disconnect/abort a model=null, hlavní dashboard stále8grafů a bez nových analytických výpočtů/requestů. Heatmapa stránkuje14dnů se záznamy,24místních hodin, skutečné n/min/max/průměr; vlastníResizeObserver, dotyk/šipky/detail/legenda. DST opakovaná hodina společně, bez procent dostupnosti.
- Fyzikální meze explicitní: rain/rainInc reset/jednotky neověřeny017/049, takže diagnostika čítače/maxpřírůstku, ne skutečné úhrny/intenzita. V je napětí, mV/h není I/SOC/energie; nabíjení není potvrzené. T je vzduch, ne článek; r není kauzalita/p-value. Časy dál browserzone/CSV bez offsetu,048/071 a firmware metadata zůstávají. Není nová produkční knihovna/framework/build/server/konfigurace/workflow.
- **226/226 Node testů**,33nových:22datových v analytics-data (parser/obory/plné summary/Welford/derivative/sampling/compact/range/DST+400referencí párování),11lifecycle (cizísource/dedup/abort/A→B→A/sourcechange/failure/stalecache/budget/destroy/gap/250k cache). Původních193zachováno. Opraven skutečný párovací bug za duplicitními dřívějšími B; reference a asymptotika uvedené.
- Browser reálný Chart/DOM/start/parser a3actualcfg s řízeným CSV/UV:9karet, quick400→full3000, všechny rozsahy/prázdno, nezávislá plná reference85°C v čase i XYose, missing/0V,3stanice, legendy/zoom/pan/reset/sync/expand/Escape/PNG, heatdetail, chyba obnovy a pozdní cizí odpověď, opakované enter/exitbezChartleaku.1440/800/390/320obě témata bez overflow, touch-enabled mobile tooltip/cell/keyboard/lazy,0pageerrors. Screenshot prohlédnut. XY `parsing:false` neplatné pro nesetříděnéX způsobovalo oříznutí extrému; scatter nyní standardně parsuje Chart, actualaxis regression chrání.
- [ETAPA13](docs/performance/ETAPA13.md): sekvenční1k/10k/100k/250k před/po,5vzorků. Warm250k dashboard24,8→22,0ms, nejde o speedup claim; všech9karet cold393,7/warm21,6ms. CPU×4/100k984,1/120,8ms. Hlavní start8Chart, po10návštěvách znovu8, uzly stabilní; compactcizí250k×2cache8MB zachována. HTML+62087B. První velký O(n) model stále blokuje, navazující008 může rozdělit práci/worker dle měření. Fyzický iPhone/WebKit/živé služby/HW/firmware ani přímé Pages widgety neověřeny.
- Kontrola GitHubu: explicitní ls-remote ukázalo stále df1beb5; lokální origin/codex-dev byl jen zastaralý tracking ref586025c, aktualizován explicitním fetchrefspec. Nebyly žádné nové cizí commity k přepisování/slučování. Další krok po této etapě: dělená příprava velkého modelu008, pak025/029/030nastavitelné veličiny/tolerance. Publikaci doložit samostatně.

- Uložení a publikace etapy13: [da16a8d](https://github.com/Michaltymm/Meteo_webovky/commit/da16a8d5381d4ef0712154dda0838af82cd24924) odeslán na codex-dev; [Actions #22](https://github.com/Michaltymm/Meteo_webovky/actions/runs/39742818313) **Success**, build22s/deploy20s/celkem50s, jeden Pages artefakt. Main stále2405c5d. Následující dokumentační commit pouze zaznamenává výsledek; HTML0.10.0, hotové testy/browser/profily se kvůli dokumentaci neopakují. Workflow potvrzuje deployment, nikoli přímou kontrolu živých widgetů.

### Etapa 14: Samostatná stránka analytiky, v0.11.0 (22. 10. 2026)

- Výchozí7bc2b0e, čistýcodex-dev; main2405c5d. Výslovné zadání mění umístění hotové analytiky, neopakuje analýzu všech83návrhů. METEO-030 rozšířen, širší návrh zůstává rozpracovaný.
- `page-main` a `tab-analytics` jsou sourozenecké hlavní obsahy. Horní sticky navigace má skutečné odkazy #prehled/#analytika a aria-current. Původní dashboard/sticky lišty jsou skryté v analytice; stanice/nastavení/status společné. Přesun původních9karet, nikoliv nová implementace grafů/parseru.
- `showAppPage`/`appPageFromHash` řídí přímé otevření i browser Zpět/Vpřed. Opakovaná událost téže stránky nevytváří historii ani znovu model. Modifikovaný klik používá nativní chování odkazu. Po změně stránky scroll nahoru, hlavní dolní tab zůstává vybraný. Obnova aktualizuje pouze aktivní hlavní obsah; skrytý callback nemůže přepočítat dashboard grafy.
- Prázdný/resetovaný store neschová horní navigaci. Analytická mřížka a staré údaje jsou skryté, stav uvádí právě vybranou stanici. Otevření bez dat nevyvolá ensureFullData se starou konfigurací. Příjem původním transportem ukáže grafy, návrat ničí jejich instance a ruší cizí požadavky; cache měření se zachová.
- Původních226 Node testů a4nové v `tests/page-navigation.test.js` prošly: viditelnost/obnova záložky, uchování dat a cache, destroy, URL bez duplicit, refresh jen aktivní stránky, pozdní callback a prázdný/resetovaný store bez fetch. `scripts/check-analytics-grid-browser.py` nyní používá horní odkazy a ověřuje sourozenecké stránky, Back/Forward, klávesnicový návrat, mobilní přímý odkaz a původní9grafové regrese.1440/800/390/320px a obě témata bez overflow,0pageerrors, screenshot desktop/mobil prohlédnut, žádný refetch při přepnutí již úplné historie. Fyzický Safari/iOS ani živé externí služby tím ověřené nejsou.
- Profilovací `showTab` rozumí nové horní stránce a zachovává kompatibilitu se starší HTML referencí. Smoke `--counts 1000 --grid` prošel:0pageerrors,8základních/16otevřených/8po10návratech Chart instancí; nejde o nové srovnávací měření výkonu. Žádná změna výpočtů/redukce/konfigurací/závislostí/workflow. Bez nového výkonnostního tvrzení se velké profily etapy13 neopakují. Další prioritou zůstává008 příprava modelu.


- Uložení a nasazení etapy14: [ef23a26](https://github.com/Michaltymm/Meteo_webovky/commit/ef23a266ddac00ee5f4b16bd3b8b8edc3b9100dd) odeslán na codex-dev; [Actions #23](https://github.com/Michaltymm/Meteo_webovky/actions/runs/39745845016) **Success**, build17s/deploy12s/celkem37s, jeden Pages artefakt. Main stále2405c5d. Vývojová analytika: https://michaltymm.github.io/Meteo_webovky/dev/#analytika. Deployment potvrzuje workflow; přímé živé widgety ani fyzický iOS nebyly kontrolovány. Tento následný dokumentační záznam nemění HTML0.11.0 a neopakuje hotové testy.

### Etapa 15: Rozbalovací popisky analytických grafů, v0.11.1 (22. 10. 2026)

- Ověřeno230/230 Node testů (8,01s) a skutečný Chromium/Chart.js s řízeným CSV/UV všech3konfigurací. Aktualizovaný browser harness ověřuje9zavřených panelů, zachování textu, kliknutí/Enter/mezerník/dotyk, žádný další request ani novou Chart instanci po rozbalení, samostatné Možnosti, viditelnou heatlegend/detail a původní grafové/navigační regrese.1440/800/390/320px v obou tématech bez overflow,0pageerrors; desktop/mobil screenshoty prohlédnuté. Živé zdroje ani fyzický Safari tím ověřené nejsou.

- Výchozí b80169c na codex-dev. V devíti kartách jsou původní popisy a dynamické anaNote0–8 přesunuté do nativních zavřených details.ana-info; samostatná šipka „Podrobnosti grafu“. Oba texty zachované, ID poznámek a jejich aktualizace beze změny. Kliknutí/dotyk/Enter/mezerník bez vlastního JS, 44px řádek a viditelný fokus.
- Graf, jednotky/legendy, prázdný stav, ovládání a heatmapová legenda/detail zůstávají mimo popisky. Není změna parseru, dat, statistik, stanic, transportů, cache nebo Chart instancí. METEO-030 doplněno, obecné030/010 nejsou DONE. Změna je pouze zobrazení, bez nových výkonových tvrzení a opakování velkých profilů.


- Publikace etapy15: [666b487](https://github.com/Michaltymm/Meteo_webovky/commit/666b4871aaa2ddfff7d0002d8eaffd0962cd534b), [Actions #24](https://github.com/Michaltymm/Meteo_webovky/actions/runs/39747969927) **Success** (build16s/deploy8s/celkem33s). Nasazení potvrzené workflow, přímé živé widgety neověřeny; main stále2405c5d. Tento dokumentační záznam nemění HTML0.11.1.

## INSTRUCTIONS FOR FUTURE AI AGENTS

1. Nejprve přečti QUICK CONTEXT; potom jen sekce relevantní k zadání.
2. Audit není vždy aktuální: ověř důležité skutečnosti ve zdrojovém kódu a zkontroluj související ID/rizika.
3. Po změně aktualizuj dotčené záznamy a ověřené příkazy; DONE až po skutečném ověření, s jeho výsledkem.
4. Nové problémy/nápady přidej se stabilním ID; nevytvářej duplicity ani zbytečný backlog.
5. Nedělej celý audit znovu, pokud to úkol nevyžaduje. Zachovej důležitá rozhodnutí a oprav rozpor dokumentace/kódu.
6. Použij existující izolovaný checkout; bez výslovné žádosti nevytvářej Git worktree. Zachovej cizí změny.
7. Odděluj fakta, hypotézy a návrhy i prošlé, selhané a neprovedené testy. Chybu sítě nevydávej za chybu aplikace.

## Bezpečnostní dávka B — v0.11.3

SEC-003/005: limity stream/CSV/MQTT před mutací historie; nepřijímají se prázdné MQTT záznamy. HTTPS vždy WSS. 8 nových regresí a45 souvisejících testů prošlo, Chromium harness s3 skutečnými konfiguracemi a řízenými zdroji prošel. Limity a srovnání výkonu: docs/performance/SECURITY.md. Živý broker/ACL neověřeny.

## Bezpečnostní dávka C — v0.11.4

METEO-055: SRI Chart4.4.0/Paho1.1.0, Actions stejné major připnuté na SHA a všechnycheckouty persist-credentials:false. Dependabot připraven pouze na codex-dev; automatický běh nepotvrzen (vyžaduje defaultbranch). SEC-006 preventivně: preview implicitně127.0.0.1, GET/HEAD, bezwildcardCORS, nosniff/CORP/XFO; Pages těmito hlavičkami nejsou ovlivněny. Server/Pages11testů a Chromium SRI (originál přijme/pozměněný skript odmítne) prošly. Viz scripts/check-security-browser.py.

## Bezpečnostní doplnění při finální kontrole

SEC-007: historický vstup mimo Pages měl samostatný potvrzený nález; vzhledem k výslovnému zadání auditu celého projektu opraveno pouze bezpečné vykreslení textu v obou tabulkách, bez migrace/záměny aplikace. Skutečný Chromium test původního parseru a rendererů prošel; soukromá reprodukce před opravou byla pozitivní. Úplná modernizace archivní aplikace není provedena, pro nasazení stále nutné další ověření.

Bezpečnostní publikace: [Actions #25](https://github.com/Michaltymm/Meteo_webovky/actions/runs/39824209785), c19e246, **Success38s/build17s/deploy11s**. v0.11.4, main2405c5d bezezměny. Následná změna pouze dokumentace. Přímý Pages host podle politiky prostředí neověřen.

## Nový design dashboardu — v0.12.0

Výchozí revize3e2d2cd, výhradněcodex-dev. Nová virtuální stránka#moderni má vlastní horní odkaz a zcela přepracované responzivní rozložení/barvy/typografii/karty. Zachována jediná implementace komponent a originální měření, theme/state synchronizace i bezpečné názvy.8původních grafů před/po,0nových requestů při změně vzhledu. Node251/251 + moderní browser8layoutů a původní analytický browser prošly,0pageerror. Screenshot desktop/mobil prohlédnut. Konfigurace/workflow/main/archiv neměněny. Fyzický Safari/iOS a živý Pages host neověřeny.

Publikování ověřeno: [Actions #26](https://github.com/Michaltymm/Meteo_webovky/actions/runs/39832057768) pro [acfa3ba](https://github.com/Michaltymm/Meteo_webovky/commit/acfa3ba) **Success** (build24s/deploy9s/celkem42s), jeden Pages artefakt. Vývojové HTML v0.12.0, main zůstává2405c5d7326909a24c41e7066bfdc4a9d1622208. Přímý živý Pages host není v síťové politice prostředí povolen, potvrzení nasazení vychází z workflow. Následný commit mění pouze dokumentaci.


## Sjednocení nápovědy — 2026-10-22, v0.13.0

Dílčí UI etapa METEO-010/011/012/030/063 podle zadání: ⓘ u teplotních extrémů, vlhkostních metrik, analytických grafů a dalších vysvětlujících sekcí. Text není trvale rozbalený; myš otevře při najetí a zavře po odjetí, dotyk přepíná, klávesnice má fokus/Enter/Tab/Escape. Interaktivní tabulky, stránkování a výběry zůstávají skutečným DOM, přesouvá se pouze obsah do jednoho panelu v body. Tím se nevytvářejí duplicitní ID a panel není oříznut kartou. Datové/statistické výpočty, původní hodnoty a nabídky skutečných akcí grafů zůstávají zachované.

Ověření: 251/251 Node regresí; `scripts/check-info-browser.cjs` v Chromium 153 se skutečnými SRI-matching Chart.js/Paho a řízeným CSV/UV. Ověřeno minimum/maximum a návrat obsahu, hover přechod na panel, odjetí, klávesnice/fokus, dotykové otevření/druhé klepnutí/mimo, 1440/390/320px, obě témata a oba přehledy, živé poznámky analytiky, dynamické srážkové ikony, programové otevření podkladů z grafu a invalidace při změně dat/stanice. Nápověda nevyvolá fetch ani konstrukci Chart; 0 pageerror. Desktop i mobilní screenshoty prohlédnuty. Ověření běželo s aktivními bezpečnostními kontrolami knihoven a prohlížeče.

Fyzický Safari/iPhone a živé meteorologické zdroje nejsou tímto testem ověřeny. Širší přístupnost, personalizace karet, další odvozené veličiny a původ dalších výpočtů zůstávají původními otevřenými úkoly. Nasazení se dokládá samostatně výsledkem Pages workflow.


## Prodleva nápovědy — 2026-10-22, v0.13.1

Dílčí METEO-010/011: nápověda na hover čeká 1500 ms souvislého pobytu myši nad stejnou ikonou. Při odjetí nebo změně ikony se čekání ruší; nová ikona má vlastní celou prodlevu. Časovač se ruší také při Escape, navigaci, scrollu mimo panel, resize, skrytí stránky a invalidaci dat. Skrytý/odpojený prvek se dodatečně neotevře. Kliknutí, dotyk a klávesnice zůstávají okamžité. Jediný čekající časovač; žádná příprava obsahu, načtení dat nebo nový graf před jeho dokončením.

Ověřeno:254/254Node testů (3 nové regrese čekání/záměny/zrušení/neplatného cíle) a rozšířený `scripts/check-info-browser.cjs` vChromium153 s původními Chart.js/Paho a řízeným CSV/UV. Krátké přejetí po1000ms zůstalo zavřené i po původním termínu, přechod po850ms začal celé čekání znovu; ověřeno i přepnutí zotevřeného panelu, Escape během čekání, okamžitý dotyk, navigace/invalidation a původní všechny scénáře.0pageerror. Předchozí v0.13.0 byla nasazena v89bf6d3, Actions#27Success; nové nasazení se ověřuje zvlášť. Fyzický Safari/iPhone neověřen.

## Personalizace moderního přehledu — v0.14.0

Před zahájením načteny cizí změny89bf6d3 a4a88d7e fast-forwardem; následná úprava navazuje na jejich ovladač nápovědy, neopakuje audit. Karty sID sensorCard-* a checkboxy modernShow-* zůstávají ve společném DOM; zobrazení řídí pouze moderní preference. Ostatní stavy obnovují všech7karet. Temperatura/RH/Td a statistika jsou pevné. Nativní details není data-info a nepřevádí se na hover tooltip; panel se zavírá Hotovo/Escape/kliknutím mimo nebo změnou stránky/stanice. Pořadí klíčů je pevné, unknown/poškozené/velké preference se bezpečně normalizují. Při skrývání se zavře i živý portál nápovědy; bez kopírování obsahu či statických klonů.

Ověřeno263/263Node (9nových) a Chromium154 s původními configs a řízenými CSV/UV: reload/per-station izolace/klasika/empty/reset/keyboard/Hotovo,8layoutů2témata,0pageerror, Chart8→8 a0nových fetch při nastavení. Původní info harness prošel včetně1500ms/touch. Screenshotdesktop+mobil prohlédnut. Browser test nyní zaznamenává fetch přímo ve chvíli volání s currentPage: legitimní cizí historie analytiky se nesměšuje s přepnutím vzhledu; návrat nevytváří žádné další volání. Syntetický VM benchmark1k/10k/100k/250k řádků je v performance/MODERNI_KARTY.md; neměří DOM layout ani živý mobil.

Další vhodná etapa: METEO-009 — jasně rozlišit stáří měření, poslední synchronizaci a neúplnou historii; stav ověřovat proti načítacímu kontextu bez nových požadavků. Konfigurace/workflow/main/archiv vtéto etapě neměněny.

Publikování v0.14.0 ověřeno: [Actions #29](https://github.com/Michaltymm/Meteo_webovky/actions/runs/39915420587) pro [e0a8ba4](https://github.com/Michaltymm/Meteo_webovky/commit/e0a8ba445a7fcbc8dfd5f661e272a7904ea1570c) **Success** — build 17 s, deploy 11 s, celkem 36 s. Odesláno pouze do `codex-dev`; `main` zůstává `2405c5d7326909a24c41e7066bfdc4a9d1622208`. Přímý živý Pages host není podle síťové politiky tohoto prostředí dostupný; nasazení potvrzuje workflow. Následující commit mění pouze dokumentaci.


## Stav a stáří dat — v0.15.0, METEO-009

Evidence transportu je samostatná od pollAttempts (pokusy pouze omezují
frekvenci opakování). recordSheetsSuccess se volá až po přijetí platného exportu
nebo shodě s již ověřeným exportem, ve všech čtyřech quick/full větvích.
Neúspěch zachová předchozí successAt, původní store i fullLoaded. MQTT připojení
není měření; čas receivedAt se nastaví teprve při platném senzorovém payloadu.
Kombinovaný zdroj vede oba časy odděleně a provenance nejnovějšího řádku se
obnoví při přijetí CSV. Metadata nepřidávají pole do každého měření.

Vše chrání existující stationContext generace. Reset vymaže předchozí časy i
stavové texty a renderDataStatus používá jen první řádek/délku. Aktualizace přes
stávající minutový timer se ve skrytí neprovádí, po návratu ano. Nezměněný obsah
nezapisuje DOM; žádné nové requesty, Chart, změny schémat/config/statistik.
273/273 Node, 10 cílených regresí a 3 Chromium harnessy prošly; přehled důkazů,
výkladu časů a rozsahu historie v docs/STAV_DAT.md. Browser testy nyní před
kontrolou rozložení/dotykových souřadnic čekají na asynchronní resize/stabilitu.

Následující etapa METEO-050 má získat počty a důvody odmítnutí přímo při parseru;
nesmí veřejně vypisovat celé měření či citlivý obsah. METEO-048 (výslovná zóna)
a METEO-027/045 (měřicí plán, výpadky) nejsou touto etapou dokončeny.
Produkční větev, konfigurace, publikační workflow a archiv se nemění.


Publikování v0.15.0 ověřeno: [Actions #30](https://github.com/Michaltymm/Meteo_webovky/actions/runs/39942543568)
pro [f45d1cf](https://github.com/Michaltymm/Meteo_webovky/commit/f45d1cf6765a7bba478e0c64f64f484263449d8f)
**Success** — build 17 s, deploy 15 s, celkem 40 s. Odesláno pouze do codex-dev;
main stále `2405c5d7326909a24c41e7066bfdc4a9d1622208`. Přímý živý Pages host
není podle síťové politiky prostředí dostupný; nasazení potvrzuje workflow,
nikoli přímá návštěva. Existující upozornění na runtime Actions a ubuntu-latest
přetrvávají, workflow se v této etapě neměnilo. Následující commit je jen evidence.


## CSV diagnostika — v0.16.0, první část METEO-050

parseHistoryCSV má volitelný lokální collector. Původní pole řádků vrací beze
změny; čistý parser cizí historie dál nepublikuje metadata. Aktivní parseAndStore
vytvoří jediný omezený report a publikuje jej pod generační kontrolou, i při
nulovém výsledku nebo syntaktické/limitní chybě. Při chybě se původní store ani
čas úspěšného transportu nemění. Report obsahuje jen počty, enumy, čas/rozsah
a nejvýše osm pořadí; ne původní data, poznámky, URL nebo zprávy výjimek.

Pořadí eviduje existující CSV lexer jako logické záznamy včetně prázdných,
nikoli fyzické řádky s newline v poznámce. Dočasné pole čísel zanikne po parsování;
ve store zůstává jen původní měření a vedle něj malý report. Čítače senzorů jsou
v původním průchodu. Vykreslení ⓘ čte pouze report se 7 senzory / 8 ukázkami,
nikdy znovu celou historii; nepřidává fetch, Chart ani timer. Null/nula,
půlnoc při prázdném čase, tolerantní pf a duplicity beze změny. Úvodní čtyři
záznamy zůstávají heuristikou, nejsou nově považovány za ověřenou hlavičku.

283/283 Node včetně 10 nových regresí; rozšířený check-data-status-browser.py
(3 konfigurace, všechny pohledy, 24 layoutů, chybné CSV a obnova) a info harness
prošly. Viz docs/VALIDACE_CSV.md a měření parseru v docs/performance/VALIDACE_CSV.md.
METEO-050 dále časování transport/parser/render a MQTT čítače; METEO-047/048
stále samostatně. Main, konfigurace, archiv a publikační workflow nezměněny.


Doplnění v0.16.1: pokud po neúspěšném rozboru přijde dříve přijatý nezměněný
export, recordSheetsSuccess obnoví jeho acceptedValidation místo ponechání
neúspěšného reportu. Čas původního rozboru, reference store, cache a počet renderů
se nezmění; nepřidává se další parse/fetch. Na chybu se navíc uchovává pouze
odkaz na poslední přijatý report, nikoli další historie. Jedna nová regrese
ověřuje quick i full větev a browser i obnovený obsah ⓘ. **284/284 Node**;
11 nových testů CSV diagnostiky. Výsledná verze etapy je 0.16.1, původní
283/283 výše označuje první krok v0.16.0. Příští krok METEO-050: časování.


Publikování výsledné v0.16.1 ověřeno 2026-10-23: [Actions #32](https://github.com/Michaltymm/Meteo_webovky/actions/runs/39948737532)
pro [a26b55f](https://github.com/Michaltymm/Meteo_webovky/commit/a26b55ffb4d6a1443f7db6dba218c46a124447f5)
**Success** — build 23 s, deploy 10 s, celkem 40 s. První část v0.16.0 je
[7844995](https://github.com/Michaltymm/Meteo_webovky/commit/7844995d5f51bfddbc50ef836e3c683345968940),
[Actions #31](https://github.com/Michaltymm/Meteo_webovky/actions/runs/39948346233) také Success.
284/284 lokálních Node regresí a finální Chromium ověření prošly. Odesláno jen
do codex-dev; main zůstává `2405c5d7326909a24c41e7066bfdc4a9d1622208`.
Živý Pages host nelze z tohoto prostředí kvůli síťové politice přímo navštívit;
nasazení potvrzuje workflow. Známá upozornění runtime Actions/ubuntu-latest
přetrvávají, workflow se neměnilo. Následující commit ukládá pouze tento záznam.
Další pokračování: METEO-050, rozlišit dobu přenosu / parseru / renderu;
CSV čítače a jejich testy se bez související změny znovu neimplementují.


## Časování obnovy — v0.17.0, další část METEO-050

fetchSheets vytváří request-local newSheetsTiming a monotónní počátek pouze
pro skutečně nový požadavek. timedSheetsText měří stationText včetně readLimitedText
a neúspěchů; measureSheetsWork měří parser a synchronní UI v oddělených finally.
První UI blok obsahuje commit/invalidation/refresh, druhý případné full-load
callbacky. Celkový čas zahrnuje yield/retry/další obsluhu a končí před zveřejněním
reportu. Nelze jej ztotožnit s čistým RTT, frame paint nebo asynchronním lazy grafem.

Snapshot dataStatus.sheets.timing: scope, completedAt, outcome, unchanged,
totalMs a tři dvojice runs/ms. Jen poslední dokončená obnova, bez user dat,
URL či chybových zpráv, žádný storage/export. V finally se zveřejní jen při
isCurrentStation; staré návraty jej nepřepíší. Chybějící/neplatné performance.now
neblokuje načítání, pouze nedodá dobu. Kalendářní hodiny délky neovlivňují.
Nezměněný export nevyvolá parse/UI; starý acceptedValidation report zůstává
oddělený od nového přenosu. Generační kontext a pravidla původního loaderu zachovány.

296/296 Node včetně 12 deterministických regresí (tělo odpovědi, fallback,
chyba/obnova, callbacky, coalescing/upgrade, reset, clock failure, jiné zdroje,
bezpečné metadata). Rozšířený check-data-status-browser.py prošel ve všech
3 konfiguracích/pohledech a 24 layoutech; nový popup má sbalené vysvětlení
a po native details toggle se přepozicuje. Živý host/Safari tím neověřeny.
Viz docs/CASOVANI_OBNOVY.md a docs/performance/CASOVANI_OBNOVY.md.

Dále METEO-050: MQTT počty/důvody odmítnutí, bez kopírování payloadu. Velké
synchronní parsingové časy z předchozích profilů trvají (METEO-008). Main,
archiv, konfigurace a workflow zůstávají beze změny.


Publikování v0.17.0 ověřeno 2026-10-23: [Actions #33](https://github.com/Michaltymm/Meteo_webovky/actions/runs/39957537357)
pro [4ae2a09](https://github.com/Michaltymm/Meteo_webovky/commit/4ae2a091bb6707f7c818a0187997a9816764d522)
**Success** — build 17 s, deploy 9 s, celkem 35 s. 296/296 lokálních Node testů
a finální řízený Chromium browser prošly. Odesláno pouze do codex-dev; main
stále `2405c5d7326909a24c41e7066bfdc4a9d1622208`. Přímý živý Pages host není
podle síťové politiky prostředí dostupný, nasazení potvrzuje workflow.
Existující upozornění na runtime Actions/ubuntu-latest přetrvávají; workflow
se v této etapě neměnilo. Následující commit mění pouze tuto evidenci.
Další pokračování: METEO-050 — lokální čítače/důvody odmítnutí MQTT bez raw
payloadu; znovu neimplementovat dokončené CSV čítače a časování.

## MQTT diagnostika — v0.18.0, dokončení METEO-050

Navázáno na ověřený bod068db56 bez opakování CSV analýzy. Dosavadní první
kontroly onMessageArrived dostaly pevné čítače důvodů. Platné měření se počítá
v okamžiku původního unshift; následující chyba aplikace nezpůsobí druhé
odmítnutí nebo nepravdivý INVALID_JSON. Limity20/s,65536UTF-8B,300křádků,
jejich pořadí i původní převod/aliasy/čas/duplicity zachovány.

emptyDataStatus nově vytváří diagnostics se scope aktivní datové relace;
reconnect jej nemění, reset ano. Pouze čítače/pevné kódy/časy, bez obsahu,
topicu/hostu nebo výjimek a bez persistence. O(1), žádná nová kopie historie.
refreshMQTTDiagnostics nepracuje s DOM mimo otevřenou rozbalenou diagnostiku.
Přijímací invalidace zachovává jen aktivní dataValidationTrigger, aby bylo
možné sledovat součty; CSV/reset/stanice a podklady původních měření nadále
zavírají nápovědu. Zbytek společného hover/touch/keyboard chování zachován.

308/308 Node,12nových v tests/mqtt-diagnostics.test.js. Rozšířený skutečný
Chromium154 harness:24původních a12MQTTlayoutů v obou tématech/třech pohledech,
320/1440px; stejný DOM čítačů, živé hodnoty, izolace CSV/timing, reconnect,
size-limit bez reconnectu, reset a ochrana starých klientů, bez pageerror.
Původní info harness prošel také, včetně1500ms hoveru, klávesnice a dotyku.
Žádný broker/socket kontaktován, Client náhrada; původní konfiguraceSheets.
Fyzický iOS/Safari, ACL/certy/firmware a živé MQTT nejsou touto etapou ověřeny.

Sekvenční před/po handleru s1k–250k: zachováno pořadí/reference a nuly/převody;
250k 100přijetí8,47→8,52ms,1000odmítnutí8,86→7,83ms. Metadata310BJSON;
neprokazuje to zrychlení, cenu celého UI ani nulový memory leak. Viz
docs/MQTT_DIAGNOSTIKA.md a docs/performance/MQTT_DIAGNOSTIKA.md.

METEO-050 DONE v rozsahu provozního panelu; log/export dál METEO-064,
fyzikální kvalita METEO-047, zóny048. Další METEO-008 podle existujícího
profilu etapy13: rozdělit první tvorbu velkého analytického modelu a ověřit
nezměněné plné výpočty. Main/archiv/config/workflow se zde neupravují.

Publikování v0.18.0 ověřeno 2026-10-23: [Actions #34](https://github.com/Michaltymm/Meteo_webovky/actions/runs/39973854413)
pro [17e46ba](https://github.com/Michaltymm/Meteo_webovky/commit/17e46badf8697b084336dc93c952f28484cc57a5)
**Success**, build20s/deploy10s/celkem39s,1artefakt. Implementace i ověření
308/308 Node a oba browser harnessy dokončené; nasazení potvrzené workflow.
Přímý živý Pages host je mimo síťovou politiku, skutečné MQTT/neřízené zdroje
neověřeny. Vzdálený codex-dev potvrzen na17e46ba, main stále
`2405c5d7326909a24c41e7066bfdc4a9d1622208`. Existující varování runtime
Actions/ubuntu-latest bez změny workflow. Následující commit je jen tato evidence;
příští etapa METEO-008 podle výše uvedeného checkpointu.

## Dávkovaný analytický model — v0.18.1, první část METEO-008

Výchozífcdcbba, bez opakování hotové diagnostiky050. analyticsModelSteps,
analyticsSummarySteps a sampleExtremaSteps nesou původní pořadí operací,
synchronní API je dokončí přes finishSteps. UI od10k vybraných řádků, při
Sheets a společném výřezu, sdílí jednu analyticsState.job. Žádná kopie řádků,
jen jedno předalokované pole odkazů; O(n) výpočty a původní statistiky zachovány.
Kontrolní body1024položek, rozpočet~8ms/max64kroků na setTimeout(0) callback;
časovač sheetsNow sdílen jako bezpečné čtení performance.now. Rozpočet je měkký.

analyticsInvalidate/Stop, všechny změny výřezu/dat/stanice a visibility zavřou
generátor a zruší timer; current kontroluje identitu, context, zdroj/délku,
doménu a aktivní/viditelnou stránku/zdroj. Zveřejnění až po dokončení, potom
jen viditelné karty. Stará plátna/heat detail se během přípravy nepoužijí,
aria-busy a stav jsou viditelné; PNG má disabled i guard do překreslení karty.
Pád úlohy má obecný stav a čeká na uživatelskou invalidaci bez auto retry.
Malé a nezávislé rozsahy i streamingmqtt/both ponechány synchronní, aby
opakované appendy nezpůsobily hladovění stále rušeného modelu.

321/321 Node (13nových; doplněná streaming větev znovu cíleně13/13).
Nový reálný Chromium154 harness, všechny3konfigurace,100kmodel/9grafů,
zoom/reset/PNG,320/1440px a obě témata, zrušení přes skutečné ovládání
s pozastavenými hranicemi callbacků; bez pageerror nebo socketů. Původní
info harness také prošel. Skutečný broker/živé CSV a fyzické iOS neověřeny.

Sekvenční před/po1k–250k aCPU×4/100k, SHAcelých souhrnů/samples/XY shodné.
250k nejdelší blok389,6→10,7ms, celek389,6→685,6ms, heap poGC43 324 124→
43 361 896B. CPU×4/100k blok834,4→20,1ms, celek834,4→925,2ms. Menší bloky
za delší celkové čekání, nikoli důkaz zrychlení/INP/paměťové úspory. Profil
izoluje model, další synchronní práce a Charts zůstávají otevřené.
Viz docs/performance/ANALYTICKY_MODEL.md, reprodukovatelné oba nové Python
skripty a13testů; žádná produkční závislost, změna configů/workflow/archivu.

METEO-008 Rozpracováno; příště nejprve změřit přípravu porovnání a rozdělit
nejdražší průchod podle výsledků. Velký parser, smoothing/night/heatmapa,
nezávislé výřezy a streaming snapshot samostatné zbývající části.

Publikování v0.18.1 ověřeno 2026-10-23: [Actions #35](https://github.com/Michaltymm/Meteo_webovky/actions/runs/40012622055)
pro [3314c6c](https://github.com/Michaltymm/Meteo_webovky/commit/3314c6cbd5b241897655421e671efbc6ecb78244)
**Success** (build25s,deploy9s,celkem43s,1artefakt).321/321lokálních Node,
13/13cílené po závěrečné ochraně použití starých XY os a oba browser harnessy
prošly. Implementované/otestované a workflow-nasazené se rozlišuje; přímý živý
Pages host je mimo síťovou politiku, skutečné zdroje/broker/fyzické iOS neověřeny.
Vzdálený codex-dev3314c6c, main stále
`2405c5d7326909a24c41e7066bfdc4a9d1622208`. Původní upozornění Actions runtime/
ubuntu-latest trvají, bez změny workflow. Následující commit je pouze evidence;
další checkpoint008: profil navazujícího porovnání, nikoli opakování hotového modelu.

## Dávkované porovnání stanic — v0.18.2, druhá část METEO-008

Výchozí9fd455b. Profil pouze comparison nad připraveným modelem/cache:
250k/+5s149,5ms, matcher140,5ms (~94 %). CPU×4/100k266ms. Důvod rozdělení,
bez opakování modelového profilu nebo CSV auditu. Matcher a typed min/max
sampler dostaly resumable generátory; synchronní API je dokončí finishSteps.
Stejná pořadí porovnání/součtů a pravidla10min/earlier/one-to-one/duplicity,
žádný výpočet statistik z vizuálních bodů. Zachovány všechny3konfigurace.

analyticsComparison má volitelný cooperative UI režim; Sheets+sync a10k
vybraných řádků aktivního nebo cizího zdroje. comparisonJob je jen pro kartu8,
workSlice sdílený s modelem (~8ms/max64kroků; matcher512,ostatní1024).
Metadata snapshotu: context,model,domain,entry refs/loading/errors. Guard před
dávkou/commitem; změna zdroje/cache/modelu/mezi/relace zahazuje starý výsledek,
viditelná karta začne aktuální. analyticsInvalidate/Stop/visibility ruší,
ale samostatný foreign abort/network/cache se tím nemění. Busy pouzecard8,
staré plátno/PNG nejsou dostupné do překreslení; ostatní karty/model zachovány.
Chyba bez raw textu a bez nekonečného retry stejného podpisu; další změna/obnova
dovolí nový pokus. Memo drží jeden hotový výsledek na modelu; transientní
cache reference nepředstavují celkový RAM limit16MiB.

332/332Node,11nových targeted, původní matcher oracle400historií zachovaný.
Rozšířený reálný Chromium154 harness100k/9grafů/3konfigurace/0/nullV/zoom/PNG,
busy jen8, výměna cache/pozdní callback/navcancel a oba režimy320/1440px,
bez pageerror nebo socketů. Původní info harness také prošel. Vzdálené služby,
skutečné MQTT a fyzický Safari/iOS tím ověřeny nejsou.

Před/po1k–250k shodných/+5s timestampů aCPU×4/100k, sekvenčně.
Podpis celých výsledků a raw match statistik přesně shodný.250k/+5s blok
149,5→8,5ms, celek149,5→281,8ms; CPU×4/100k blok266→9,6ms a celek266→445,2ms.
Heap poGC250k/+5s31 817 752→31 902 908B; není peak/RSS nebo důkaz úspory/
nulového úniku. Profil izoluje přípravu, ne síť/CSV/Chart/paint/INP. Žádná nová
produkční závislost nebo změna config/workflow/main/archivu.
Viz docs/performance/POROVNANI_STANIC.md, reprodukční script/profileJSON a testy.

METEO-008 Rozpracováno. Dále profil heatmapových buněk/vyhlazení/noční analýzy,
pak nejdražší malý průchod. Velký parser/worker/persistence, nezávislé výřezy
a konzistentní streaming snapshot zůstávají dalšími částmi.

Publikování v0.18.2 ověřeno 2026-10-23: [Actions #36](https://github.com/Michaltymm/Meteo_webovky/actions/runs/40016084617)
pro [cebf40a](https://github.com/Michaltymm/Meteo_webovky/commit/cebf40ac4f0e9aae63bd307857f0429376018f76)
**Success** (build28s,deploy46s,celkem82s,1artefakt).332/332lokálních Node,
rozšířený skutečný100k browser i info harness prošly; implementaci/ověření
a workflow-nasazení rozlišovat od přímé kontroly živého Pages hostu, který
není v síťové politice. Živé služby/MQTT/fyzické iOS neověřeny. Vzdálený
codex-devcebf40a, main stále `2405c5d7326909a24c41e7066bfdc4a9d1622208`.
Původní upozornění Actions runtime/ubuntu-latest trvají; bez změny workflow.
Následující commit jen evidence, další checkpoint008: profil heatmapových
buněk/vyhlazení/noční analýzy; nevracet se k dokončenému modelu a porovnání.

## METEO-008 — výběr nočního intervalu, v0.18.3 (2026-10-24)

Třetí malá část je implementovaná a ověřená; celé ID zůstává **Rozpracováno**.
Výchozí0f2ad15. Dokončené model/párování ani METEO-050 se neopakují. Nový
profil zbývající heatmapy/vyhlazení/noci na1k/10k/100k/250k ukázal zbytečný
průchod celé historie při výpočtu jediného nočního úseku v kartě6. Heatmapa
pravidelné historie už omezuje14dní, vyhlazení je volitelné. Opravena pouze noc.

Dvě binární meze ve vzestupném původním modelu vyberou západ≤čas≤východ,
včetně všech duplicit. Následuje stejný výpočet se stejným pořadím a kontrolou
V/mezery>3h. O(log n+k), pomocně O(1), žádná redukce pro statistiky, nový
plánovač/cache/request nebo změna konfigurací. Astronomie, místní zóna/DST,
pozorovaný rozdíl mV a délka částečného úseku zůstávají. Není odhad energie,
kapacity ani potvrzené nabíjení; METEO-020 není touto optimalizací celé hotové.

Sekvenční před/po:250k regular32,7→0,1ms, dense68,6→12,0ms, night85,9→36,3ms;
CPU×4/100k regular63,6→0,8ms, dense109,9→0,2ms, night156,1→61,9ms. SHAcelého
textu nočního výsledku, všech heatmapových buněk a bodů vyhlazení se na všech
12scénářích přesně shoduje. Hustá noc stále znamená O(k) synchronního průchodu,
nikoli záruku16ms nebo INP. Vyhlazení/heatmapa se neměnily; jejich kolísání
není vydáváno za přínos změny. Paměť, síť a celý paint se touto etapou neměřily.
[Metodika, výsledky a surová data](performance/NOCNI_ANALYZA.md).

342/342 Node,10nových v analytics-night.test.js: nezávislá původní lineární
reference, hranice/duplicity/0/null/nonfinite, mezery, prázdná a částečná noc,
předvýchodový fallback, skutečná astronomie přes DST ve3zónách,100náhodných
historií, dense20k a250k Proxy s<200přístupy, neměnnost dat. Starší test
minutového stavu dat selhal i na výchozím HTML kvůli kalendářnímu snapshotu
z data stroje. Fixture nově srovná visibleDay se svými hodinami; produkční
visibility se nemění, opravená fixture10/10 prošla i s výchozím HTML.

Další checkpoint008: využít již změřené volitelné vyhlazení a omezit/rozdělit
jeho plné dočasné pole bodů při zachování přesného pořadí průměrů a vzorkování.
Hustá noc, heatmapa, velký parser, nezávislé rozsahy a streaming snapshot
zůstávají samostatně. Worker/persistence až podle měření. Jen codex-dev,
žádná změna main, původních konfigurací, archivu nebo workflow.

Skutečný Chromium154 browser po změně prošel:100k původních řádků, všech9grafů,
3původní konfigurace (včetně0/nullV), přesná noční poznámka/memo v kartě6 bez
nových requestů, zoom/reset/2PNG, rušení modelu i porovnání a320/1440px ×2témata.
Bez pageerror a bez otevřených socketů. Data jsou lokální řízené CSV/UV,
živé služby/broker a fyzický Safari/iOS se neověřovaly. Sada342/342 Node
zahrnuje původní Pages sestavení/server a regresní funkce všech stanic.

Publikování v0.18.3 ověřeno 2026-10-24: [Actions #37](https://github.com/Michaltymm/Meteo_webovky/actions/runs/40072329934)
pro [a9cfa0a](https://github.com/Michaltymm/Meteo_webovky/commit/a9cfa0a02e319aa24e70bfb96b07b2104a11febc)
**Success**, build33s/deploy11s/celkem52s,1artefakt.342/342 lokálních Node,
rozšířený skutečný100k browser i všech12přesných profilových porovnání prošly.
Implementované a lokálně ověřené změny jsou podle workflow také nasazené.
Přímý Pages host není v síťové politice prostředí; jeho živé widgety,
skutečné služby/MQTT a fyzický Safari/iOS tím ověřeny nejsou. Odesláno pouze
do codex-dev, main stále `2405c5d7326909a24c41e7066bfdc4a9d1622208`.
Původní upozornění Actions runtime/ubuntu-latest přetrvávají; workflow se
neměnilo. Následující commit zapisuje pouze tuto evidenci. Další checkpoint:
METEO-008, volitelné vyhlazení podle již hotového profilu NOCNI_ANALYZA.md;
neopakovat model, porovnání ani binární výběr nočního úseku.

## METEO-008 — jednoprůchodové vyhlazení, v0.18.4 (2026-10-24)

Další malá část je hotová; celé ID zůstává **Rozpracováno**. Výchozíf47c9d2,
navazuje na profil NOCNI_ANALYZA. Neopakovány hotové analýzy/model/párování/noc.
Původní analyticsMoving vytvářelo n bodů a pak je znovu procházelo samplerem.
Nový průchod počítá každý původní průměr a zároveň zachovává pouze kandidáty
stejných199košů: první min/max/neplatnou hodnotu a oba konce, nakonec pořadí
indexů. Do600řádků všechny body jako dříve. Obecný sampler se neměnil.

Přesné pořadí součtů/odečtů/fronty5hodnot, nuly/null/nonfinite, duplicity,
reset na mezeře>3h a původní numerické přetečení zachované. Živá pomocná
paměť O(limit) místo O(n), neukládá n bodů. Čas stále O(n) a synchronní,
žádný příslib16ms nebo nulové režie. Statistiky z plných dat a memo modelu
beze změny; žádný request/timer/cache navíc nebo změna konfigurací.

Sekvenční před/po1k/10k/100k/250k, po5min a100ms, T i tlak; CPU×4/100k.
250kT regular36,3→28,8ms, dense53,6→24,0ms; tlak32,4→22,3 a37,6→20,9ms.
CPU×4 T64,3→59,4 a73→54,4ms. Malé T/10k1,8→1,9 a1,7→2,1ms: obecné
zrychlení malých rozsahů doloženo není. Samostatný vzorkovaný odhad alokací
250kT29 282 448→16 301 940B a25 753 380→16 733 468B (~44/~35 % méně),
nikoli peak/RSS nebo celková úspora RAM. Heap na návratu/poGC zůstává podobný.
SHA všechT/tlakových bodů na10časových i2alokačních scénářích přesně shodný.
[Metodika, omezení a surové výsledky](performance/VYHLAZENI.md).

350/350 Node,8nových v analytics-moving.test.js: původní dvouprůchodový
algoritmus+nezměněný sampler jako reference,150náhodných historií proT/tlak,
hranice600/601/602, mezery/extrémy/shody/duplicity/null/0/nonfinite/-0,
250kProxy právěnčtení, zmrazený původní zdroj/cache a žádné requesty/timery.
Skutečný Chromium154 prošel100k/9grafů/3původní konfigurace/zoom/reset/PNG,
320/1440px ×2témata. Nově oba smoothing ovladače zap/vyp/zap, stejné memo,
nezměněné plné souhrny a žádné requesty. Bez pageerror/socketů. Data řízená
CSV/UV, lokální skutečné SRI knihovny; živé služby/MQTT/fyzické iOS neověřeny.

Další checkpoint008: heatmapové buňky husté historie podle již uloženého
profilu NOCNI_ANALYZA, podle potřeby oddělit agregaci a cenu plátna. Neopakovat
hotový model/porovnání/noční meze/vyhlazení. Velký parser, dávkování další
synchronní práce, nezávislé výřezy a konzistentní streaming snapshot dále.
Worker/persistence až s měřením. Žádná změna main/configů/archivu/workflow.

Publikování v0.18.4 ověřeno 2026-10-24: [Actions #38](https://github.com/Michaltymm/Meteo_webovky/actions/runs/40100574221)
pro [1aff09c](https://github.com/Michaltymm/Meteo_webovky/commit/1aff09c7d6d167318a3986be1c09c3ad259eab0e)
**Success**, build30s/deploy30s/celkem67s,1artefakt.350/350 lokálních Node,
rozšířený skutečný100k browser a10časových+2alokační přesná porovnání prošly.
Kód je implementovaný, lokálně ověřený a podle workflow také nasazený.
Přímý Pages host není v síťové politice prostředí, jeho živé widgety ani
skutečné externí služby/MQTT a fyzický Safari/iOS tím ověřeny nejsou.
Odesláno pouze do codex-dev; main stále
`2405c5d7326909a24c41e7066bfdc4a9d1622208`. Původní upozornění Actions
runtime/ubuntu-latest přetrvávají, workflow se neměnilo. Následující commit
obsahuje pouze tuto evidenci. Další checkpoint METEO-008: heatmapové buňky
nad hustou historií podle existujícího profilu, případně oddělit cenu
agregace a plátna; neopakovat hotové model/párování/noční meze/vyhlazení.

## METEO-008 — denní výběr heatmapových buněk, v0.18.5 (2026-10-25)

Další malá část je hotová, celé ID zůstává **Rozpracováno**. Výchozí8e23702;
navazuje na uložený profil NOCNI_ANALYZA bez opakování hotových etap. Nově
oddělená cena cold-cache agregace250k dense42,1ms z celých42,7ms. Hlavní
cena je řádkový průchod, nikoli samotné plátno; jiná knihovna není potřeba.

analyticsHeatCells používá existující místní kalendářní meze a binární
výběr historie pro každý z≤14dnů stránky, s průnikem přesného výřezu.
Dny i řádky nejstarší první, stejný pořádek součtů každé buňky, hodina
jednou pro T/RH. Bez formátování data/map lookup pro každý záznam.
O(d log n+k), stejné omezené buňky O(24d), žádná kopie vybraných řádků,
nová cache/request/závislost/timer. Původní průměry/count/min/max/duplicity,
platné nuly a oddělená validita senzorů zachované. Inkluzivní částečné dny,
přeskočená/opakovaná hodina i půlhodinové DST beze změny. Stále zóna
prohlížeče, METEO-048 se tím neřeší. Cache/invalidace/detail/škála/metrika/
stránkování beze změny. METEO-034 se funkčně nerozšiřuje.

Sekvenčně1k/10k/100k/250k regular5min/dense100ms aCPU×4/100k,5vzorků.
250k dense agregace42,1→23,6ms, celé volání42,7→24,3ms; regular2,4→0,8ms
agregace a4→2ms celek. CPU×4/100k dense79,1→38,2ms agregace a81,8→43,3ms
celek. Teplá cesta se neměnila, obecné zrychlení se netvrdí. SHA všech
T/RH buněk a klíčů přesně shodné ve všech10scénářích. Bez tvrzení16ms,
rychlejší sítě/INP/úspory RAM; hustá stránka stále synchronní O(k).
[Metodika a surová měření](performance/HEATMAPA.md).

357/357Node,7nových v analytics-heat-cells.test.js. Původní inline algoritmus
jako reference, přesné součty/extrémy/count, hranice/duplicity/0/null/nonfinite,
částečné výřezy, řídké klíče,100náhodných vícedenních historií,250kProxy:
pouze denní výřezy a jejich binární meze, hodina jednou na vybraný záznam,
zmrazený zdroj/cache a žádné requesty/timery. DST2026 v Europe/Prague
(včetně dne25.10.), America/New_York, Australia/Lord_Howe aUTC.

Další checkpoint008: velký CSV parser podle již existujících měření
CASOVANI_OBNOVY (~1,7s synchronního JS250k). Rozdělit úkol na malou ověřitelnou
část při zachování všech měření, limitů, validačních čítačů a generačních
guardů. Hotové model/párování/noční meze/vyhlazení/denní výběr heatmapy
neopakovat. Případné další dávkování hustých grafů, nezávislé výřezy,
konzistentní streaming snapshot a worker/persistence samostatně. Beze změny
main, tří konfigurací, archivu nebo workflow; pouze codex-dev.

Skutečný Chromium154 browser prošel:100k původních řádků,9grafů a3původní
konfigurace včetně0/nullV, zoom/reset/PNG a320/1440px ×2témata. Nově přesná
kontrola vybrané heatmapové buňky z původních měření, šipka klávesnice,
přepnutí T/RH se stejnou cache, starší/novější stránka a detail bez requestů.
Bez pageerror/socketů; řízené CSV/UV a lokální skutečné SRI knihovny.
Živé služby/MQTT a fyzický Safari/iOS nejsou tímto ověřeny.

Publikování v0.18.5 ověřeno 2026-10-25: [Actions #39](https://github.com/Michaltymm/Meteo_webovky/actions/runs/40146173307)
pro [a05fb8b](https://github.com/Michaltymm/Meteo_webovky/commit/a05fb8bc1509e311d1d341205d02d4293e4f3332)
**Success**, build28s/deploy11s/celkem47s,1artefakt.357/357 lokálních Node,
rozšířený skutečný100k browser a všech10přesných profilových porovnání prošly.
Implementované a lokálně ověřené změny jsou podle workflow také nasazené.
Přímý Pages host není v síťové politice prostředí, jeho živé widgety ani
skutečné služby/MQTT nebo fyzický Safari/iOS tím ověřeny nejsou. Pouze
codex-dev; main stále `2405c5d7326909a24c41e7066bfdc4a9d1622208`.
Původní upozornění Actions runtime/ubuntu-latest přetrvávají, workflow se
neměnilo. Následující commit zapisuje pouze tuto evidenci. Další checkpoint
METEO-008: velký CSV parser podle uloženého profilu CASOVANI_OBNOVY,
malá ověřitelná část při zachování limitů/čítačů/generačních guardů.
Neopakovat hotový model/párování/noční meze/vyhlazení/denní výběr heatmapy.

## METEO-008 — první část velkého CSV: lexer, v0.18.6 (2026-10-25)

Výchozíef75168. Malá samostatná etapa rozděluje pouze lexikální čtení polí
velké aktivní Sheets obnovy (timing a≥262144UTF-16jednotek). Původní
stavový automat je parseCSVSteps s kontrolním bodem po8192průchodech znaky;
synchronní API dokončuje stejný generátor. Sdílený existující workSlice
~8ms/max64kroků a setTimeout(0), žádné další requesty nebo závislosti.
Malé/přímé/cizí parsery aMQTT/both zůstávají synchronní.

Nové parseHistoryRows obsahuje původní filtraci/validaci/převod/čítače/sort,
zatím beze změny a souvisle. Měření nejsou redukovaná, původní uvozovky,
multiline/CRLF/Unicode, logické pozice a všechny limity zachované. Do úplného
ověření se nemění store, validační report, fullLoaded/cache ani callbacky.
Abort relace ruší timer/generátor/listener a settle null; guard před/po dávce
i poawait brání opožděnému commitu. Navigace mezi pohledy načítání neruší.
Parse.ms sčítá skutečnou práci bez čekání, runs stále1naexport i při lexchybě;
celková obnova obsahuje frontu. Neplatný čas dává null, konečný rozpočet kroků.

367/367Node,10nových v csv-cooperative: přesná data/reporty, atomickýcommit,
small/direct/stream synchronně, abort/timer/latecallback/A→B→A včetně mezery
po dekódování před pokračováním, pozdní syntaxe/limity, quote/Unicode/CRLF
na8192hranici, časování bez fronty/no-clock/coalescing a callback až po commitu.
Původní bezpečnostní a CSV testy zůstávají,3konfigurace se neměnily.

VM skutečný fetchSheets pipeline před/po1k/10k/100k/250k, pět vzorků po
zahřátí/GC. SHA všech řádků a celého reportu (jen checkedAt normalizován)
přesně shodné ve všech4objemech.250k nejdelší instrumentované synchronní
volání2036,78→1878,69ms, celé dokončení2039,23→2033,67ms, medián maxima
lexdávky8,52ms. Jde o volání, nikoli měření celého browser tasku/INP;
poslední lexer a validace mohou navázat přes microtask. Celý parser stále
blokuje přibližně1,9s ve validaci/sortu; obecné zrychlení ani plynulost celé
obnovy se netvrdí. Malé cesty jsou v profilu i pomalejší. VM timer fronta
ručně obsloužená, síť/UI náhrady, žádné měření RAMúspory/peak/fyzickéhoiOS.
[Metodika a surové výsledky](performance/CSV_LEXER.md).

Další checkpoint008: kooperativní filter/validace/převod parseHistoryRows,
zachovat logické pozice odmítnutí/yearState/senzorové počty, atomickýcommit
iactivní generační guard. Nativní sort změřit odděleně a řešit podle nákladů.
Dokončený lexer ani grafové etapy neopakovat. Celé008 Rozpracováno, jen
codex-dev; main/configy/archiv/workflow beze změny.

Nový skutečný Chromium154 harness prošel12kexporty/3původní konfigurace,
V/0/null, atomické zachování starých dat/reportu, sdílení požadavku,
přechod do moderního pohledu během pozastaveného čtení, zrušení při změně
stanice a pozdní starý iterator,320/1440px po responzivním přepočtu grafů.
Bez pageerror/socketů; řízené CSV/UV a lokální skutečné SRI knihovny,
žádný živý broker/služba nebo fyzický Safari/iOS.

Publikování v0.18.6 ověřeno 2026-10-25: [Actions #40](https://github.com/Michaltymm/Meteo_webovky/actions/runs/40190011963)
pro [b952b31](https://github.com/Michaltymm/Meteo_webovky/commit/b952b31738dd345febb3d7cf4adaebc8809bbfe8)
**Success**, build30s/deploy25s/celkem62s,1artefakt.367/367 lokálních Node,
nový skutečný12k browser/3konfigurace a4přesná profilová porovnání prošly.
Implementováno, lokálně ověřeno a podle workflow nasazeno. Přímý Pages host
není v síťové politice prostředí, jeho živé widgety ani skutečné služby/MQTT
nebo fyzický Safari/iOS tím ověřeny nejsou. Jen codex-dev; main stále
`2405c5d7326909a24c41e7066bfdc4a9d1622208`. Původní upozornění Actions
runtime/ubuntu-latest přetrvávají, workflow se neměnilo. Následující commit
zapisuje pouze tuto evidenci. Pokračovat parseHistoryRows (filter/validace/
převod) podle výše uvedeného checkpointu; stále přibližně1,9s souvislé práce
250k. Dokončený lexer a grafové etapy neopakovat, celé008 Rozpracováno.

## METEO-008 — dávkované filtrování a validace, v0.18.7 (2026-10-25)

Výchozí b6e84e6, další malá část008 hotová; celé ID **Rozpracováno**.
parseHistoryRowSteps sdílí původní pravidla filtrování/převodu/validace,
kontrolní body po256řádcích, stejná kompakce logických pozic, yearState,
senzorové čítače a pořadí. Sync API dokončuje tentýž generátor. Aktivní
Sheets obnova≥262144UTF16 s timing sdílí runCSVStepsAsync pro obě fáze,
stejný workSlice~8ms/max64kroků a0msfrontu, žádný nový request/cache/závislost.
Malé/přímé/cizí aMQTT/both zůstávají synchronní. Nativní sort se neměnil.

Průběžný report je soukromý. Store/report/cache/fullLoaded/callbacky až po
úplném výsledku a generačním guardu; abort ihned uzavře generátor/timer/
listener a settle bezvýsledku i během validace nebo před finálním commitem.
Chyby a nulový výsledek nepřepíšou staré záznamy. Parse.ms sčítá CPU bez
fronty, jedna parse.runs naexport (i selhání), původní limity zachované.

375/375Node,8nových v csv-rows-cooperative: private report během filtru/
převodu, abort/latecallback/finální výsledek předawaitcommit, logické pozice
blank/header/multiline, yearState přes256hranici, nulový výsledek, chyba
převodu, stabilní sort duplicit. Původních10lexerových assertions zachováno,
testovací drain obsluhuje obě fáze. Skutečný Chromium154/12k/3původní
konfigurace/0/nullV/320–1440px prošel, nově pause/částečnávalidace/starý
reportstore a stationabort vtétofázi; bez pageerror/socketů. ŘízenéCSV/UV,
lokální SRI, skutečné služby/broker/fyzické SafariiOS neověřeny.

Před/po skutečného VM fetchpipeline1k/10k/100k/250k a neuspořádaných100k,
pětvzorků/GC, sekvenčně, všechny5SHA celých řádků/reportů přesně shodné.
250k maxsledované synchronní volání1906,76→40,14ms, celýpipeline2073,35→
2010,67ms, sort33,05→33,71ms. Neuspořádané100k volání997,92→242,61ms,
sort261,56→238ms. Není tvrzeno obecné celkové zrychlení; malé1k a100k
celkem pomalejší, skutečná fronta může čekání prodloužit. Volání není celý
browser task/INP, UI/transport jsou v profilu náhrady. Paměť/peak/úsporaRAM
neprokázány, plná matice zůstává. Nativní sort je nadále souvislá brzda.
[Metodika, samostatný sort a surové výsledky](performance/CSV_VALIDACE.md).

Další checkpoint008: podle neuspořádaného scénáře ověřit numerický
comparator časů a režii převodu Date, zachovat původní měření a stabilitu.
Vlastní sort/worker až s doloženou potřebou. Hotový lexer/validaci ani
grafové etapy neopakovat. UI commit/agregace, cizí parsery a streaming
zůstávají dalšími částmi. Jen codex-dev, main/configy/archiv/workflow beze změny.

Publikování v0.18.7 ověřeno 2026-10-25: [Actions #41](https://github.com/Michaltymm/Meteo_webovky/actions/runs/40224596645)
pro [3a9ebe3](https://github.com/Michaltymm/Meteo_webovky/commit/3a9ebe3b7ae9fdf04228bf7c8dc4b75ea2e89563)
**Success**, build24s/deploy9s/celkem40s,1artefakt.375/375 lokálních Node,
rozšířený skutečný12k browser/3konfigurace a5přesných profilových porovnání
prošly. Kód implementován, lokálně ověřen a podle workflow také nasazen.
Přímý Pages host není v síťové politice prostředí; jeho živé widgety,
skutečné služby/MQTT a fyzický Safari/iOS tím ověřeny nejsou. Pouze codex-dev,
main stále `2405c5d7326909a24c41e7066bfdc4a9d1622208`. Původní upozornění
Actions runtime/ubuntu-latest přetrvávají, workflow se neměnilo. Následující
commit zapisuje pouze tuto evidenci. Další checkpoint008: náklady Date
převodů v nativním comparatoru podle neuspořádaného100k profilu; nejprve
ověřit numerické timestampy a stabilitu, nepsat nový sort bez potřeby.
Hotový lexer/validaci a grafové etapy neopakovat, celé008 Rozpracováno.

## METEO-008 — číselné porovnávání CSV časů, v0.18.8 (2026-10-26)

Výchozí db085ab. Další malá část008 hotová, celé ID **Rozpracováno**.
Stejný nativní stabilní sort porovnává getTime() původních platných Date
místo jejich implicitního převodu. Změna jediného comparatoru ve sdíleném
CSV parseru, včetně synchronních/cizích cest. Původní objekty/časy/pořadí
shod/senzory/reporty zůstávají, žádná druhá kopie/časový sloupec/cache,
nový request/worker/závislost. Scheduler/práh/validace/guardy se neměnily.
Nativní řazení nadále souvislé, další části008 tím nejsou hotové.

381/381Node,6nových csv-sort: původní comparator jako reference, přesná
identita objektů a pořadí, zmrazené řádky/Date, empty/single/ties, roky1000–
9999/epocha/půlnoc/sekundy, odmítnuté neplatné časy a diagnostika,
100náhodných historií, UTC/Prague/NewYork včetně DST. Původní kooperativní
CSV a ostatní regrese zachované.

Nové před/po1k/10k/100k/250k shodných a100k/250k neuspořádaných časů,
pětvzorků/warmup/GC, sekvenčně;6SHA celých řádků a reportu přesně shodných.
Unordered100k sort310,05→51,67ms,250k1072,50→152,93ms. Maxsledovanévolání
316,77→59,28 a1079,77→156,21ms. Equal250k sort35,69→9,92ms, ale celá obnova
2183,24→2580,78ms. Přínos doložen pouze v ceně sortu a blokování velkých
neuspořádaných dat, obecné celkové zrychlení se netvrdí. Volání není celý
browser task,153ms není16ms; síť/UI jsou v profilu náhrady, žádný INP/CPU×4/
fyzický iPhone/peak/RAMúspora nebo dlouhodobá stabilita změřena není.
[Metodika a surové výsledky](performance/CSV_RAZENI.md).

Další checkpoint008: skutečný browser profil commitu/refreshUI velkého CSV,
oddělit DOM/úplné agregace/Chart aktualizace, protože dnešní VMnahrazujeUI.
Použít již hotová parserová měření, neopakovat lexer/validaci/comparator ani
grafové etapy. Další sort/worker až dle potřeby, cizí parsery/streaming
samostatně. Main/configy/archiv/workflow beze změny, jen codex-dev.

Skutečný Chromium154 harness prošel12k neuspořádanými exporty v párech
stejných časů/odlišných poznámek u3původních konfigurací. Ověřena sestupnost,
původní pořadí duplicit, V/0/null, private report/atomickýcommit, rušení
v lexeru i validaci, coalescing/navigace a320/1440px; bez pageerror/socketů.
Řízené CSV/UV a lokální skutečné SRI knihovny, ne živé služby/MQTT/iOS.

Publikování v0.18.8 ověřeno 2026-10-26: [Actions #42](https://github.com/Michaltymm/Meteo_webovky/actions/runs/40342111776)
pro [c32a25c](https://github.com/Michaltymm/Meteo_webovky/commit/c32a25c9b4ed72d31b10c6f5e515c9b34b5ce859)
**Success**, build44s/deploy24s/celkem78s,1artefakt.381/381 lokálních Node,
rozšířený skutečný12k unordered browser/3konfigurace a6přesných profilových
porovnání prošly. Implementováno, lokálně ověřeno a podle workflow nasazeno.
Přímý Pages host není v síťové politice prostředí, jeho živé widgety ani
skutečné služby/MQTT nebo fyzický Safari/iOS tím ověřeny nejsou. Pouze
codex-dev, main stále `2405c5d7326909a24c41e7066bfdc4a9d1622208`.
Původní upozornění Actions runtime/ubuntu-latest přetrvávají; workflow se
neměnilo. Následující commit zapisuje pouze tuto evidenci. Další checkpoint008:
skutečný browser profil commitu/refreshUI velké historie (DOM/agregace/Chart),
protože VMprofil UI nahrazuje. Neopakovat hotový parser/comparator/grafové
etapy; podle nákladů zvolit další malou změnu. Celé008 Rozpracováno.


## Kompaktní stav dat — v0.18.9 (2026-10-28)

Výslovná úprava UX podle mobilního obrázku má přednost před plánovaným
profilováním METEO-008; jeho již uložená měření se neopakovala. Existující
METEO-009 zůstává Dokončeno, obecné METEO-010 Rozpracováno. Nevzniká nové ID
ani konkurenční backlog.

- Velký stále viditelný blok je nyní nativní details/summary **Stav dat**, při
  načtení zavřený. Přesné časy, UTC offset, synchronizace, rozsah a počet řádků
  i diagnostická ⓘ zůstávají uvnitř. Nejsou odstraněny provozní informace.
- Stručný viditelný souhrn rozlišuje měření a příjem MQTT. Načítání, chyba
  přenosu, budoucí a neplatný čas nezmizí při zavření; souběh chyby a budoucího
  času ukáže obojí. Původní měření se neopravují odhadem a stáří neznamená
  automaticky poruchu čidla.
- Nad počasím zůstává Obnovit, načtení celé historie a Nastavení. Stav Sheets/
  MQTT je pod šipkou a nevyužívaný zdroj je skrytý i tam. Celý summary má
  minimálně48px a akce44px, viditelný fokus, nativní Enter/mezerník/dotyk.
  Zavření panelu zavře nápovědu. Obnova ani změna stanice svévolně nemění
  uživatelské rozbalení. Bez úložiště, nových závislostí nebo časovače.
- Původní parser, komunikační cesty, všechny tři konfigurace, pořadí/preciznost
  měření, statistiky, cache a líné grafy zůstaly beze změny. Souhrn O(1) nad
  prvním řádkem a délkou; rozbalení nevyvolá fetch ani nový Chart.

Ověření: **385/385 Node**, čtyři nové regrese v `tests/data-status.test.js`.
Rozšířený `scripts/check-data-status-browser.py` se skutečným Chromium154,
Chart.js/Paho odpovídajícími SRI a řízenými CSV/UV prošel třemi původními
konfiguracemi,24kombinacemi3pohledů×2témat×4šířek(320/390/800/1440px)
a12MQTTrozloženími. Nativní Enter/mezerník/tap, zavření nápovědy, souběh
chyby/budoucího času při zavření, načtení celé historie, nulové/chybějící
napětí a ochrany staré relace prošly. Žádný pageerror ani WebSocket.
Soubory evidence: `/workspace/validation/meteo-compact-status/` (targeted,
node-tests, browser.json a screenshoty). [Význam a omezení](docs/STAV_DAT.md).

Změřená výška panelu v řízeném hlavním přehledu/tmavém tématu: zavřený50px,
rozbalený286,9px na390px a322,9px na320px. Jde o geometrii stejné nové verze,
nikoli srovnání rychlosti se starou verzí. Bez horizontálního přetečení ve všech
24rozloženích. Nebyla měřena CPU/INP/spotřeba RAM a netvrdí se výkonnostní
zrychlení. Živé služby/MQTT broker a fyzický Safari/iPhone neověřeny.

Další checkpoint: vrátit se k METEO-008, samostatně profilovat skutečný browser
commit/refreshUI velkého CSV (DOM/úplné agregace/Chart), navázat na již uložená
parserová měření. Neopakovat dokončený lexer/validaci/comparator ani tuto UX
etapu. `main`, konfigurace, archiv a workflow neměněny; pouze `codex-dev`.


Publikování v0.18.9 ověřeno 2026-10-28: [Actions #43](https://github.com/Michaltymm/Meteo_webovky/actions/runs/40672200823)
pro [1841318](https://github.com/Michaltymm/Meteo_webovky/commit/1841318a898c72ffe7ff198d8a625d3679187e2f)
**Success**, build31s/deploy46s/celkem88s,1artefakt. Implementace,385/385
lokálních Node regresí a rozšířený skutečný browser prošly; nasazení vývojové
verze potvrzuje workflow. Přímý Pages host není povolen síťovou politikou,
živé widgety/externí služby ani fyzický Safari/iOS tím ověřeny nejsou.
Pouze codex-dev, main stále `2405c5d7326909a24c41e7066bfdc4a9d1622208`.
Workflow se neměnilo, jeho dřívější runtime/ubuntu-latest upozornění přetrvávají.
Následující commit ukládá jen tuto evidenci. Další checkpoint METEO-008:
skutečný browser profil commitu/refreshUI velkého CSV, ne opakování hotového
parseru nebo této UI etapy.


## METEO-008 — skutečný profil obnovy a výběr 24h grafu, v0.18.10 (2026-10-28)

Dokončena jedna malá etapa, celé METEO-008 zůstává Rozpracováno. Navázáno
přímo na checkpoint v0.18.9; dokončený parser ani grafové modely se neopakovaly.
Skutečný browser profil CSV/fetch/commitu oddělil DOM, úplné agregace a Chart.
U husté historie převládá kreslení. Odstraněna pouze zbytečná kopie/filter
celé Sheets historie v24h grafu: existující binární meze +slice výřezu,
stabilní číselný comparator. Každý původní bod a pořadí duplicit zůstává;
vzhled, časový význam, statistiky, všechny3konfigurace, requesty/instance/timery
beze změny. MQTT/both používá původní plný predikát, protože jeho příjem může
předcházet budoucímu CSV nebo se mohou posunout hodiny. Řazení živého store se
neměnilo; tento širší problém není označen jako vyřešený.

**392/392 Node**,7nových regresí s původním full-scan oraclem,100náhodnými
historiemi, inkluzivním krajem,250kProxy(<400čtení), frozen vstupem,0/null,
prázdnem/všemi shodami, plnými statistikami mimo24h, DST3zón a skutečným MQTT
handlerem po budoucím CSV i posunu hodin. Rozšířený Chromium154 harness prošel
12k unordered/duplicitními CSV ve3původních konfiguracích; všechny popisky
+tři číselné řady přesně shodné se starým full-scan algoritmem. Zachovány
atomický commit/report, rušení/sdílení/navigace a V0/null;320/1440px bez
přetečení, žádný pageerror/socket. Živé služby/fyzický Safari neověřeny.

Před/po všech10scénářů v reálném prohlížeči (1k–250k regular/dense,
100kCPU×4) má stejné celé SHA řádků, statistik/reportu/DOM i grafu.
Příprava grafu250kregular4,6→0,3ms, dense45,7→22,5ms. UI250kdense
286,3→250,5ms, ale celá obnova250kregular1737,8→1878ms a malé scénáře také
kolísají. Netvrdit obecné zrychlení celé obnovy,16ms/INP/úsporuRAM. DOM mutace
ani počet Chart se nesnižovaly. Podrobné tabulky, raw JSON a reprodukce:
[Obnova přehledu](docs/performance/OBNOVA_PREHLEDU.md).

**Další checkpoint:** líně překreslovat24h kartu podle viditelnosti při
zachování dirty stavu a guardu aktuální stanice/dat. Husté100kCPU×4 stále
kreslí787,1ms, přestože příprava zlevnila. Neopakovat hotový výběr/parser;
sampling a skutečná časová osa navazují na METEO-033/036 samostatně.
METEO-004 cache stanic a konzistentní streaming snapshot dále. Jen codex-dev,
main/configy/archiv/workflow neměněny. Stav publikování bude doložen níže.


Publikování v0.18.10 ověřeno 2026-10-28: [Actions #44](https://github.com/Michaltymm/Meteo_webovky/actions/runs/40689748473)
pro [588c8fa](https://github.com/Michaltymm/Meteo_webovky/commit/588c8fa2f22846b42e12fe5f53efa4bdfe5258e9)
**Success**, build38s/deploy10s/celkem56s,1artefakt.392/392 lokálních Node,
rozšířený skutečný12k browser/3konfigurace a všech10přesných profilových
porovnání prošly. Implementováno, lokálně otestováno a nasazení dev potvrzeno
workflow. Přímý Pages host není v povolené síťové politice; živé služby,
MQTT broker ani fyzický Safari/iOS ověřeny nejsou. Jen codex-dev, main stále
`2405c5d7326909a24c41e7066bfdc4a9d1622208`. Workflow se neměnilo a dřívější
runtime/ubuntu-latest upozornění přetrvávají. Následující commit je jen evidence.
Pokračovat METEO-008: líné překreslení24h karty podle viditelnosti s dirty
stavem a guardem stanice/dat; neopakovat hotový výběr, parser nebo modely.


## Mobilní horní blok — v0.18.11 (2026-10-28)

METEO-010/011: hotová dílčí mobilní etapa podle výslovného zadání. Do767px
mřížka hlavičky/navigace,44px ovladače, jedna řada akcí, nativní rozbalení
Slunce/Měsíc/ostatní stanice, posuvné karty a spodní panely. Doplňkové lišty
odrolují, při malé výšce na šířku i hlavička. Modern-intro se skládá také651–767px.
Obsah/data/stanice/výpočty zachované, bez závislostí nebo dalších requestů.
392/392 Node,66nových browser rozložení,12přesně shodných desktopových
geometrií proti0c48c7b a původní diagnostický harness prošly. Bez pageerror
a přetečení. [Rozsah, měření, testy a omezení](docs/MOBILNI_ROZVRZENI.md).
Obecné010 Rozpracováno,011 zůstává Dokončeno. Dále checkpoint008: líné
kreslení24h grafu podle viditelnosti. Jen codex-dev, main neměněno.


Nasazení v0.18.11: [78a0876](https://github.com/Michaltymm/Meteo_webovky/commit/78a08767f365bd9ae555c04fd75876680ca0c9db),
[Actions #45](https://github.com/Michaltymm/Meteo_webovky/actions/runs/40692186783)
Success, build35s/deploy9s/celkem54s,2026-10-28. Nasazení potvrzuje workflow,
živý Pages host není v povolené síťové politice. Lokální392/392 Node,
66mobilních/desktopových kontrol a původní data-status harness prošly.
main stále2405c5d7326909a24c41e7066bfdc4a9d1622208, jen codex-dev.
Následující commit ukládá pouze tuto evidenci; aplikace je v78a0876.


## METEO-008 — 24h graf podle viditelnosti, v0.18.12 (2026-10-28)

Dokončena plánovaná dílčí etapa, celé008 Rozpracováno. Jeden IO používá
existující canvas a dirty stav. Mimo viewport, při skrytí dokumentu/jiném
tabu/stránce se hlavní graf nepřipravuje. Callback čte aktuální store po
ověření skutečné geometrie/aktivního tabu, nepřenáší starou stanici/datový
snapshot. Invalidace skryje staré plátno a zastaví animaci; teprve úspěšný
build je znovu ukáže. Resume bez IO entry využívá stávající visibility handler.
Motion/ruční resize přeskočí neviditelný graf. Bez/selhaný IO zachová okamžitou
cestu; explicitní synchronní buildCharts API zůstalo.

400/400 Node,8nových regresí; skutečný IO/Chart.js browser se3původními
konfiguracemi/12k exporty prošel dvěma skrytými commity→jedním aktuálním
vykreslením, V/0/null, statistikami, navigací/změnou stanice, resume a fallbackem.
320/767/1440px, obě témata, žádný pageerror/socket. Původní cooperative CSV
harness nyní před ověřením grafu přisune canvas; i data-status harness prošel.

13před/po scénářů (offscreen1k–250k regular/dense, visible100k regular/dense,
offscreenCPU×4/dense100k) má všechna kompletní SHA řádků/statistik/reportů/DOM
a výsledného grafu shodná. Skrytý dense250k UI245,7→21,6ms, CPU×4/dense100k
978,8→44,1ms. Offscreen0Chartupdate, visible1 v každém vzorku; instance8→8.
Přesouvá se cena plného kreslení: následný samostatný kontrolní250k draw231ms,
CPU×4/100k903,9ms. Viditelná větev má dál velkou cenu, drobné scénáře i mírná
zhoršení jsou v tabulce. Žádný claim16ms/INP/RAM nebo univerzálního zrychlení.
[Měření, raw JSON, reprodukce a omezení](docs/performance/LAZY_24H.md).

Další checkpoint: METEO-036 pro24h (lineární epochová osa a detail původního
času; ne nová interpretace legacy CSV zóny). Potom METEO-033 omezené min/max
vykreslení T/RH/rosného bodu. Neopakovat parser,24h výběr ani tuto IO etapu.
Streaming snapshot, cizí parsery,004 cache a obecný worker/persistence zůstávají
samostatné. Jen codex-dev; main/konfigurace/archiv/workflow beze změny.


Publikování v0.18.12 ověřeno 2026-10-28: [Actions #46](https://github.com/Michaltymm/Meteo_webovky/actions/runs/40778961209)
pro [f5603cd](https://github.com/Michaltymm/Meteo_webovky/commit/f5603cdea90548544ae33237163c2602f4303fe9)
**Success**, build27s/deploy25s/celkem60s,1artefakt.400/400 lokálních Node,
nový skutečný IO browser/3konfigurace, původní CSV/data-status harness a všech
13přesných profilových porovnání prošly. Implementováno, lokálně otestováno,
nasazení dev potvrzeno workflow. Přímý Pages host není v povolené síťové politice;
živé služby/broker ani fyzický Safari/iOS nejsou ověřeny. Jen codex-dev,
main stále `2405c5d7326909a24c41e7066bfdc4a9d1622208`. Dřívější runtime/
ubuntu-latest upozornění přetrvávají, workflow se neměnilo. Následující commit
ukládá jen tuto evidenci. Dále036: skutečná časová osa24h a původní tooltip,
potom033 min/max vykreslení. Neopakovat hotovou IO/parser/výběrovou etapu.


## METEO-036 — skutečná časová osa 24h, v0.18.13 (2026-10-29)

Dokončena dílčí etapa checkpointu po v0.18.12. Hlavní i moderní přehled sdílí
původní graf na lineární epochové ose: skutečné rozestupy, původní čas
s datem/sekundami/UTC offsetem a nezaokrouhlené hodnoty T/RH/Td. Samostatné
options, bez date adaptéru či závislosti. Přímé segmenty bez spline překmitů,
null a mezery >3h přerušené; vizuální oddělovač není měření ani výpadek.
Osamocené původní body mají marker z cached segmentů Chart.js (včetně pixelové
regrese). Podrobnosti pod stávající ikonou informací. Všechny původní body,
stabilita duplicit, nuly/null, výběr, líné kreslení a plné statistiky zachovány.
Žádná změna interpretace CSV zóny, konfigurací, requestů/timerů/instancí.

407/407 Node, 7 nových regresí; původní range/visibility oracle zachován
a přizpůsoben pouze epochovému formátu. Skutečný Chromium154/Chart.js/IO:
3 původní konfigurace, 12k exporty, 320/767/1440px, obě témata, přesný
poměr pixelů 1min:1h, mezery/null/izolované body, mouse/touch tooltip,
kliknutá legenda/navigace/resume/fallback, explicitní DST, single/empty.
Původní cooperative CSV browser také prošel, žádný pageerror/socket.

9 před/po profilů viditelného grafu (1k–250k pravidelně/hustě, CPU×4/100k),
plné SHA řádků/statistik/reportu/původních měření shodné. Formát grafu a jeho
celý hash se záměrně mění. Hustých100k UI258,3→98,0ms, CPU×4 936,7→378,7ms;
pravidelných100k UI20,3→21,5ms a load728,6→778,1ms. Žádný obecný claim
16ms/INP/úspory RAM ani rychlejšího loadu. [Reprodukce, raw JSON, výpočty,
testy a omezení](docs/performance/CASOVA_OSA_24H.md).

Celé036 dále Rozpracováno (ostatní category grafy). Průzkumník033 zůstává
hotový; další checkpoint je rozšíření min/max vizualizace033 na24h T/RH/Td
s původními časy, extrémy, null/gap a tooltipy, bez změny podkladů statistik.
Neopakovat hotovou036/24h, parser, výběr ani IO. Explicitní zóna048, streaming
a004 cache samostatně. Pouze codex-dev; main/konfigurace/archiv/workflow
beze změny. Stav publikování bude doložen samostatně.


Publikování v0.18.13 ověřeno 2026-10-29: [Actions #47](https://github.com/Michaltymm/Meteo_webovky/actions/runs/40833390781)
pro [715d96b](https://github.com/Michaltymm/Meteo_webovky/commit/715d96b755502bec78cbbe0abc1bed165922ab04)
**Success**, build40s/deploy9s/celkem58s, 1 artefakt.407/407 lokálních Node,
rozšířený skutečný IO/Chart.js browser a původní cooperative CSV browser
se3konfiguracemi prošly; všech9profilových trojic SHA původních řádků,
statistik/reportu a měření je přesně shodných. Implementováno, lokálně
otestováno a vývojové nasazení potvrzeno workflow. Přímý Pages host není
v povolené síťové politice; živé služby/broker ani fyzický Safari/iOS nejsou
ověřeny. Jen codex-dev; main stále
`2405c5d7326909a24c41e7066bfdc4a9d1622208`. Workflow se neměnilo, přetrvávají
dřívější upozornění na runtime použitých Actions/ubuntu-latest. Následující
commit ukládá jen evidenci. Dále033: min/max vizualizace24h T/RH/Td,
zachovat extrémy/čas/null/gap/původní tooltip a plné statistiky.
Neopakovat dokončenou036/24h, parser, výběr ani IO.


Ověření/publikování první etapy 2026-11-05:412/412 Node,5nových regresí,
Chromium154/3konfigurace/export/reload/10rozložení bez pageerror nebo zápisu.
[a8a7938](https://github.com/Michaltymm/Meteo_webovky/commit/a8a79386d5d483276c90af48f95cadda4ea4c42e),
[Actions #48](https://github.com/Michaltymm/Meteo_webovky/actions/runs/42057761809)
Success, build31s/deploy12s/celkem53s,1artefakt. Jen codex-dev; main stále
2405c5d7326909a24c41e7066bfdc4a9d1622208. Nasazení potvrzuje workflow,
živé ESP/API ani fyzický Safari nejsou otestované. První obrazovka/koncepty
hotové; skutečná komunikace BLOCKED do dodání FW/API, neoznačovat celé084 DONE.


## METEO-033 — min/max vizualizace24h, v0.19.1

Dokončený checkpoint z v0.18.13, odložený nastavením ESP v0.19.0. Bez nových
ID. Původní průzkumník a nyní také hlavní/moderní24h mají hotovou redukci.
Velký výřez vybírá existující sampler: oba kraje + první min/max/null T/RH/Td
v88koších, nejvýše794 původních řádků v rozpočtu800. Malý výřez zůstává celý.
Doplňkový průchod chrání mezery i přes vynechaný null, každou veličinu zvlášť.
Veřejný segment.borderColor skryje nejistá propojení; izolované body marker,
společný původní řádek/čas tooltipu a pořadí duplicit zůstávají. Podrobnosti
počtu/redukce pod existující ikonou, vzhled mimo graf se neměnil.

Zdrojový store, časový výběr, parser, plné statistiky, tři konfigurace, IO/dirty
a původní animační nastavení zachované. Žádné nové requesty/timery/závislosti.
Sampler má jen volitelný indexový režim, výchozí API/generátor beze změny.
419/419 Node,7nových regresí s nezávislým oraclem/100historiemi/250kProxy;
rozšířený skutečný Chromium154/Chart.js/IO se3konfiguracemi/12k/320–1440px,
obě témata, reálné segmenty/null/gap/touch a původní cooperative CSV browser
prošly bez pageerror/socketů. Nejde o živé ESP/API nebo fyzický iOS.

9 čerstvých před/po scénářů (1k–250k regular/dense +CPU×4/100k), stejné
SHA úplných řádků/statistik/reportu a původních měření24h. Nový hash grafu
se záměrně liší; každý zobrazený bod, extrémy i mezery se ověřují zvlášť.
Hustých100k má601 místo86 401 vzorků, Chart44,5→10,6ms, UI86,2→61,6ms.
CPU×4 UI377→223,2ms; ale příprava100k30,8→38,6ms a malé husté1k
UI9,6→13,1ms. Žádný claim obecného zrychlení/16ms/INP/RAM.
[Metoda, raw JSON, přesné limity a rizika](docs/performance/24H_MINMAX.md).

Další checkpoint METEO-008: dávkovaná příprava velkého24h výřezu s dirty,
viditelností a guardem aktuální stanice/dat; stále synchronní O(n) práce
na CPU×4 je měřitelná. Neopakovat hotové033/036, parser ani IO. Ostatní
category grafy036, cache004 a širší worker/persistence samostatně.
METEO-084 pro živé ESP stále BLOCKED do dodání firmware/API. Jen codex-dev,
main/konfigurace/archiv/workflow neměněny. Publikování bude doloženo níže.


Publikování v0.19.1: [95cadd4](https://github.com/Michaltymm/Meteo_webovky/commit/95cadd45340d7398e950db5d36340aa342afa392),
[Actions #49](https://github.com/Michaltymm/Meteo_webovky/actions/runs/43426309964)
**Success**, build40s/deploy9s/celkem58s,1artefakt.419/419 Node, rozšířený
skutečný IO/Chart.js browser a původní CSV browser prošly;9 čerstvých profilů
má shodné podpisy úplných řádků/statistik/reportu/původních měření výřezu.
Implementováno, lokálně otestováno, vývojové nasazení potvrzeno workflow;
přímý živý Pages/ESP/API ani fyzický Safari nebyly ověřeny. Jen codex-dev,
main stále2405c5d7326909a24c41e7066bfdc4a9d1622208. Workflow se neměnilo,
dřívější upozornění runtime Actions/ubuntu-latest přetrvávají. Další checkpoint
008: kooperativní příprava velkého24h výřezu s dirty/visibility/generačními
guardy; nevracet se k hotové redukci033/ose036/parseru/IO.084 pro živé ESP
dál BLOCKED bez FW/API. Následující commit ukládá jen tuto evidenci.


## Moderní přehled 2 — v0.20.0 (METEO-010/011)

Nová čtvrtá karta #moderni2 podle výslovného zadání: samostatný úsporný panel
T/RH/P/V, velká teplota, nativní přepínač stanice, čas a jediný stručný stav.
Bez grafů/tabulek/astronomie a duplicitní diagnostiky. Chyba přenosu, budoucí
nebo neplatný čas zůstávají viditelné i barevně. V0/null rozlišeny, neznámé
hodnoty „–“. Podrobný přehled je dostupný nativním odkazem. Čtyři mobilní
navigační odkazy mají2řady/2sloupce a44px cíle, select16px bez běžného iOS zoomu.

Sdílený store/config/formatter/status; žádný druhý parser, fetch při navigaci,
nový polling nebo Chart. O(1) projekce čte jen poslední řádek i250k historie.
Běžné společné výpočty refreshUI zůstávají. Dirty/Chart guard se týká i
no-IO fallbacku a opožděných callbacků; návrat do původních karet zachová tab,
data i preference. Reset okamžitě vymaže stará čísla/datetime. Router podporuje
přímý odkaz/reload/Zpět/Vpřed. Původní karty a všechna měření zůstávají.

426/426 Node,7nových regresí. Skutečný Chromium154/Chart.js se3původními
konfiguracemi prošel změnou stanice s pozastavenou odpovědí,0/chybějícím V,
shodnými daty bez requestu při přepnutí karty, chybami/časem,27kombinacemi
320–1440px/portrait/landscape/3tématy a vizuálním ověřením snímků. Bez pageerror
a socketů. Původní mobile-layout harness pro hlavní/moderní/analytiku prošel
také po změně společné navigace. Živé služby a fyzický iOS nejsou ověřené.
[Účel, omezení, ověření](docs/MODERNI_PREHLED_2.md).

Obecné010 zůstává Rozpracováno,011 zůstává Dokončeno a získává tuto další
kompaktní variantu. Bez nového ID. Nepřidávat další prvky bez zpětné vazby
uživatele. Obecný výkonový checkpoint008 a blokované řízení ESP084 se nemění.
Pouze codex-dev; main/konfigurace/archiv/workflow beze změny.


Publikování v0.20.0: [013cea6](https://github.com/Michaltymm/Meteo_webovky/commit/013cea62b0725535ecfea0772df4a245257d7a3c),
[Actions #50](https://github.com/Michaltymm/Meteo_webovky/actions/runs/43432871400)
**Success**, build39s/deploy10s/celkem59s,1artefakt.426/426 Node, nový skutečný
Chromium/3stanice/27layoutů a původní mobile-layout/66layoutů prošly.
Implementováno, lokálně otestováno a vývojové nasazení potvrzeno workflow.
Živé služby/Pages widgety ani fyzický Safari/iOS nebyly ověřeny.
Pouze codex-dev; main stále2405c5d7326909a24c41e7066bfdc4a9d1622208.
Přetrvávají dřívější runtime Actions/ubuntu-latest upozornění, workflow
se neměnilo. Další úpravy minimalistické stránky až podle zpětné vazby;
obecný checkpoint008 a blokované živé ESP084 zůstávají. Následující commit
ukládá jen tuto evidenci.

## METEO-008 — v0.20.1, dávkovaná příprava 24h

Dokončen dílčí checkpoint: společný generátor a existující scheduler pro velký
viditelný 24h graf, atomický commit, rušení při invalidaci a guard relace/dat/
stránky/tabu/background/viewportu. Malá a no-IO cesta synchronní. Beze změny
statistik, min/max výběru, konfigurací či síťových požadavků. 430/430 Node,
nový skutečný Chromium harness se třemi konfiguracemi a přesná shoda bodů.
Před/po 1k/10k/100k/250k: u250k nejdelší část103,7→6,3ms, celkem103,7→197,6ms.
Viz [metodika a omezení](docs/performance/KOOPERATIVNI_24H.md).
Celé008 zůstává Rozpracováno. Dále profilovat synchronní výběr/sort, agregace
a závěrečný Chart.update včetně asynchronního dokončení; neopakovat hotový sampler.
ESP084 stále blokované firmware/API. Jen codex-dev, main beze změny.

Nasazení v0.20.1 ověřeno: [d35663f](https://github.com/Michaltymm/Meteo_webovky/commit/d35663f73d26b18f763e5385a1918f5d7fd6c518),
[Actions #51](https://github.com/Michaltymm/Meteo_webovky/actions/runs/43514749728)
Success (build31s/deploy11s/celkem51s),1artefakt. Lokálně430/430Node a oba
Chromium harnessy prošly; workflow ověřilo testy a publikování. Živé externí
integrace/Pages widgety ani fyzický Safari/iOS se netestovaly. Main stále
2405c5d7326909a24c41e7066bfdc4a9d1622208. Existující upozornění runtimeActions/
ubuntu-latest trvají, workflow se neměnilo. Další commit ukládá pouze evidenci.

## METEO-008 — v0.20.2, stabilní výběr 24h bez nového řazení

Dílčí checkpoint dokončen: Sheets výřez z původních binárních mezí se obrátí a
shodné časy si zachovají původní pořadí; stejné objekty a plné zdroje/statistiky.
MQTT/both ponechávají původní predikát a stabilní sort. Žádné další požadavky,
závislosti nebo grafy. 432/432 Node, nové regrese velkých shodných skupin a
omezeného počtu čtení. V izolovaném Chromium profilu dense250k5,10→1,25ms,
ties250k24,45→0,40ms. Celá obnova8scénářů/3běhy před/po zahrnuje asynchronní
job; všechny úplné SHA řádků/statistik/grafu/měření shodné. Celkový čas není
obecně rychlejší (regular250k1702,3→1989,1ms, dense100k984,8→866,0ms).
Metodika/omezení/raw: docs/performance/RAZENI_VYREZU_24H.md.
Celé008 zůstává Rozpracováno. Dále izolovat průchody přesných agregací, poté
zvážit kooperativní přípravu s atomickou cache a guardy; hotový výběr neopakovat.
ESP084 stále blokované firmware/API. Zachovány4přehledy, všechny3konfigurace.

Nasazení v0.20.2: [5e2b870](https://github.com/Michaltymm/Meteo_webovky/commit/5e2b870),
[Actions #52](https://github.com/Michaltymm/Meteo_webovky/actions/runs/44198148793)
Success, build35s/deploy11s/celkem55s/1artefakt.432/432Node, původní skutečný
IO/Chart.js browser harness všech3stanic/12k/320–1440px/témata/touch prošel.
Všechny8páry celých SHA shodné. Publikování potvrzeno workflow; fyzický Safari,
živé integrace a přímé widgety Pages neověřeny. Main stále2405c5d7326909a24c41e7066bfdc4a9d1622208.
Existující runtimeActions/ubuntu-latest upozornění přetrvávají, workflow se neměnilo.
Další pokračování: přesné agregace v METEO-008; tato etapa výběru dokončená.

## METEO-008 — v0.20.3, přesné agregace před commitem po dávkách

Dílčí checkpoint dokončen. Nad soukromými validními CSV řádky Sheets>10k se
původní přesný akumulátor dokončí po dávkách; data a hotová cache se zveřejní
společně. Žádné statistiky z redukce. Guard/abort stanice včetně hotového výsledku,
chyba zachová původní data, local-midnight cache miss zachován. Malá/přímá/MQTT/
both cesta synchronní; žádné fetch/poll/dependency navíc. Diagnostika odděluje
CPU přípravy statistik od parseru a synchronního UI.440/440Node,8nových regresí,
původní Chromium/3konfigurace/12k/mobil/témy/touch prošly.4páry SHA všech
řádků/statistik/reportu/DOM/grafu/měření přesně shodné. UI250k29,4→3,7ms,
celá obnova1730,0→1971,7ms (bez obecného claimu zrychlení). Izolovaná nejdelší
část250k6,8→1,9ms, celkem6,8→86,6ms. Viz docs/performance/AGREGACE_PO_DAVKACH.md.
Celé008 stále Rozpracováno; dále podle profilu zbývající nativní CSV sort a přímé
cache miss/hourly/annual/Chart. Neopakovat hotový parser, výběr24h nebo tyto
agregace. ESP084 nadále blokované firmware/API. Jen codex-dev, main beze změny.

Nasazení v0.20.3 potvrzeno: [ef91c6a](https://github.com/Michaltymm/Meteo_webovky/commit/ef91c6a),
[Actions #53](https://github.com/Michaltymm/Meteo_webovky/actions/runs/44199461973)
Success (build30s/deploy11s/celkem50s),1artefakt.440/440Node a skutečný prohlížeč
všech3konfigurací/12k/témata/mobil/touch prošly; všechny4páry plných SHA shodné.
Implementováno/otestováno a vývojové publikování ověřeno workflow. Přímé Pages
widgety, živé integrace a fyzický Safari/iOS neověřeny. Main stále
2405c5d7326909a24c41e7066bfdc4a9d1622208. Existující runtimeActions/ubuntu-latest
upozornění přetrvávají, workflow se neměnilo. Další krok METEO-008: nativní CSV
sort u nepravidelně seřazených velkých exportů podle dřívějších měření, případně
přímé cache miss/hourly/annual; tuto dokončenou agregační etapu neopakovat.

## METEO-008 — v0.20.4, dávkované stabilní řazení CSV

Dílčí checkpoint dokončen: aktivní velký Sheets parser použije po validaci
stable merge s yield po1024výstupech a descending/equal fastpath. Shodné časy
zachovávají původní pořadí, původní objekty/Date/senzory beze změny. Malý/přímý/
cizí/MQTT/both parser ponechává native API. Jeden dočasný O(n) referenční buffer
pro unordered; bez závislostí/sítě/workeru.446/446Node,6nových regresí; skutečný
Chromium/3konfigurace/12k unordered/320–1440px a nově abort přímo v sortu prošel.
12párů Chromium SHA pořadí a4páry VM plných řádků/reportu shodné. Izolovaný250k
unordered nejdelšíčást92,8→6,4ms, ale celýsort92,8→507,6ms; VM sledovanévolání
140,39→13,01ms, celýpipeline2416,52→2745,86ms. Netvrdit celkové zrychlení.
Metodika/vzorky: docs/performance/CSV_MERGE_PO_DAVKACH.md.
Celé008Rozpracováno. Dále profilovat cache miss ročních/hodinových statistik
a přehledu teplot, pak úprava dle dopadu; hotový sort/parser/agregace neopakovat.
ESP084 zůstává blokované firmware/API;4přehledy a3konfigurace zachované.

Nasazení v0.20.4 potvrzeno: [35c2b15](https://github.com/Michaltymm/Meteo_webovky/commit/35c2b15),
[Actions #54](https://github.com/Michaltymm/Meteo_webovky/actions/runs/44200570832)
Success (build35s/deploy10s/celkem55s),1artefakt.446/446Node a skutečný Chromium
3konfigurace/12k unordered/mobil/abort v sortu prošly; všechny12Chromium/4VM páry
plných podpisů shodné. Vývojové publikování ověřeno workflow, přímé widgety Pages,
živé integrace a fyzický Safari/iOS neověřeny. Main stále
2405c5d7326909a24c41e7066bfdc4a9d1622208. Původní runtimeActions/ubuntu-latest
upozornění trvají, workflow se neměnilo. Další checkpoint: profil konkrétních
cache miss ročních/hodinových statistik a přehledu teplot; hotové řazení neopakovat.

## METEO-008 — v0.20.5, profil statistik a roční aritmetika

Dílčí checkpoint dokončen. Skutečný Chromium cold/warm profil hourly/annual/
overview1k/10k/100k/250k regular/dense odhalil Date coercion v annualStats.
Původní stable sort +24h okno používají getTime bez změny algoritmu/cache/
statistik/Date vítěze.448/448Node,2nové regrese100irregular historií a přesné
24h/+1ms hranice;3konfigurace v actualbrowser ročního tabu prošly. Všech8párů
plných hourly/annual/overview SHA shodné. Annual dense250k208,5→36,6ms,
regular250k39,7→5,4ms. Žádný claim16ms/INP/celé obnovy/RAM. Viz
 docs/performance/ROCNI_CASOVE_PREVODY.md.
Celé008Rozpracováno. Další změřený cíl buildTempOverview regular250k~90ms:
plný průchod+vals pole, využít rozsahy/přesné streamované sumy a zachovat
okrajový den/pořadí/filtr/tlak/null/0. Hotovou roční optimalizaci neopakovat.
Čtyři pohledy/3stanice zachované,084stále blokované firmware/API.

Nasazení v0.20.5: [4866dd5](https://github.com/Michaltymm/Meteo_webovky/commit/4866dd5),
[Actions #55](https://github.com/Michaltymm/Meteo_webovky/actions/runs/44201462776)
Success (build34s/deploy10s/celkem53s),1artefakt.448/448Node a actual Chromium
ročního tabu3konfigurací/12k/mobil prošly;8párů modelových SHA shodné. Implementace
lokálně otestovaná a vývojové publikování potvrzené workflow. Přímé widgety Pages,
živé služby a fyzický Safari/iOS neověřeny. Main stále2405c5d7326909a24c41e7066bfdc4a9d1622208.
Dřívější runtimeActions/ubuntu-latest upozornění trvají, workflow nezměněné.
Další konkrétní etapa: buildTempOverview ~90ms při regular250k, přesné streamované
sumy a časový filtr místo plných vals polí; aktuální roční etapu neopakovat.

## METEO-008 — v0.20.6, přesné denní souhrny přehledu

Dílčí checkpoint dokončen. buildTempOverview používá průběžné min/max/sum/count
místo vals polí; stejná posloupnost původních hodnot, null/0, tlak i zaokrouhlení.
Sheets existující binární meze bez kopie, přesně oříznutý první den; MQTT/both
plný predikát kvůli příjmovým hodinám. Datum se formátuje jen při změně dne.
Lokálně455/455celá sada+8/8cílené včetně nového DST3zón.3stanice actualUI
Přehled/Vše/T/RH/P,12k/mobil a původní načítací/roční/abort regrese prošly.
Všech8párů hourly/annual/overview SHA shodné. Regular250k CPU79,9→27,1ms,
dense250k49,9→4,7ms; bez claimu INP/RAM/16ms/hotového snímku.
Metodika: docs/performance/PREHLED_DENNI_SOUHRNY.md.
Celé008Rozpracováno. Dále oddělit HTML/DOM dlouhé tabulky PřehledVše od Chart
části, teprve pak případné dávkování/stránkování. Hourly/annual cold dense dále.
Hotové souhrny/parser/sort/24h neopakovat,084stále blokované firmware/API.

Nasazení v0.20.6: [00a229e](https://github.com/Michaltymm/Meteo_webovky/commit/00a229e),
[Actions #56](https://github.com/Michaltymm/Meteo_webovky/actions/runs/44202499858)
Success (build35s/deploy23s/celkem68s),1artefakt. CI celá456testová sada prošla;
lokálně455/455 celé sady +8/8cílených včetně nového DST. ActualChromium3konfigurace/
12k/mobil/T/RH/P/Vše a8párů plných SHA modelů prošly. Vývojové publikování ověřené
workflow; přímé widgety Pages/živé služby/fyzický Safari neověřeny. Main stále
2405c5d7326909a24c41e7066bfdc4a9d1622208. Původní runtimeActions/ubuntu-latest
upozornění trvají, workflow beze změny. Dále oddělit cenu dlouhé overview tabulky
a Chart.update; hotové přesné souhrny neopakovat.

## METEO-008 — v0.20.7, locale a DOM přehledu

Dílčí checkpoint dokončen: jeden lazy český Intl.NumberFormat, zachované mezery
v počtech; aktuální DOM tabulky se nepřepíše, když je obsah shodný. Žádná další
markupcache nebo invalidace, hodnoty/metrika/počty/vnější změna DOM se opraví.
459/459Node +11/11focus,3nové regrese; actualChromium3konfigurace/12k/mobil včetně
identity nezměněných řádků s12 000počty prošel.32profilů reálného viditelného
přehledu,16párů kompletních graf/tableSHA shodných. Pevný čas drží30d okraj.
Repeat250k/Vše93,8→24,4ms, změna100k22,2→31,8ms pomalejší, change250k81,1→73,5ms;
bez univerzálního claimu. Viz docs/performance/PREHLED_RENDER.md.
Celé008Rozpracováno. Dále ověřit coalescing stejných Chart.update s daty/jednotkami/
metrikou/legendou/tématem/resize; graf i změněná dlouhá tabulka dále nákladné.
Hotové souhrny/locale/DOM gate neopakovat;4pohledy/3stanice a084blokování zachované.

Nasazení v0.20.7: [1e29e92](https://github.com/Michaltymm/Meteo_webovky/commit/1e29e92),
[Actions #57](https://github.com/Michaltymm/Meteo_webovky/actions/runs/44204089921)
Success (build49s/deploy11s/celkem70s),1artefakt. CI459testová sada prošla,
lokálně459/459 celé sady +11/11cílených po normalizaci mezer. ActualChromium
3konfigurace/12k/mobil/identita tabulky a16párů plných graf/tableSHA prošly.
Implementováno/otestováno a vývojové publikování potvrzeno workflow; přímé widgety
Pages, živé služby a fyzický Safari neověřeny. Main stále
2405c5d7326909a24c41e7066bfdc4a9d1622208. Původní runtimeActions/ubuntu-latest
upozornění trvají, workflow beze změny. Dále ověřit zbytečné stejné Chart.update
se všemi vazbami; hotové locale/DOM souhrny neopakovat.

## METEO-008 — v0.20.8, aktualizace grafu přehledu

Přehled porovnává popisky, vykreslené minimum, maximum a průměr, barvu a jednotku.
Při shodě ponechá existující graf i stav legendy. Po resetu stanice nebo chybě
vykreslení graf sestaví znovu. Přesné denní souhrny a tabulka se počítají dál,
aby se změny počtů zobrazily i při stejných křivkách.

Prošlo 463 testů a Chromium s kontrolovanými daty všech tří stanic. V 16 párech
scénářů byly podpisy grafu i tabulky přesně shodné. U opakovaného přehledu všech
250 000 měření klesl medián z 17,5 na 9,4 ms. Při změně veličiny tentýž scénář
trval 45,2 ms před změnou a 50,9 ms po změně. [Měření a metodika](docs/performance/PREHLED_GRAF_UPDATE.md).

METEO-008 zůstává rozpracované. Další měřený cíl je výpočet hodinové statistiky
u neobvykle hustého dne, který v profilu v0.20.6 dosáhl přibližně 26 ms. ESP084
čeká na firmware a zabezpečené API.

Nasazení v0.20.8 potvrdily GitHub Actions. Běh trval 55 sekund, z toho 34 sekund
sestavení a 12 sekund publikování. CI prošlo 463 testy. Vývojová změna je v
commitu `f9741bf` na `codex-dev`. Produkční větev zůstala na `2405c5d`.
[GitHub Actions #58](https://github.com/Michaltymm/Meteo_webovky/actions/runs/44711811040)

## METEO-008 — v0.20.9, první výpočet hodinových statistik

Místní hodina, posun vůči UTC a evidence zachyceného času se vyhodnotí jednou
pro skupinu se stejnou časovou značkou. Každý řádek má stále vlastní příspěvek
do součtu a počtu. Původní pořadí, vynechání nekonečných či chybějících hodnot,
zaokrouhlení, mezery i dohledání zdrojových řádků se řídí dosavadními pravidly.

Ve 12 porovnáních Chromium vyšly přesně stejné modely. Při 250 000 řádcích se
shodnými časy ve trojicích klesl medián z 27,4 na 13,0 ms. Při jedinečných časech
klesl z 26,8 na 23,8 ms. Prošlo 463 testů včetně duplicit při změně času a
chybějících hodnot uvnitř skupiny. [Metodika a měření](docs/performance/HODINOVE_SKUPINY.md)

METEO-008 zůstává rozpracované. Pro další etapu má smysl prověřit dlouhou
měněnou tabulku přehledu „Vše“, kde už existuje oddělené měření HTML a grafu.
ESP084 čeká na firmware a zabezpečené API.

GitHub Actions potvrdily nasazení v0.20.9 z commitu `6b1499c` na `codex-dev`.
Sestavení a publikování trvaly dohromady 61 sekund včetně čekání. Produkční
větev zůstala na `2405c5d`. [GitHub Actions #59](https://github.com/Michaltymm/Meteo_webovky/actions/runs/45341607939)

## METEO-008 / METEO-010 — v0.21.0, stránkování denních souhrnů

Přehled vykresluje nejvýše 50 dní na stránku. Ovládání Novější a Starší je
přístupné klávesnicí a objeví se u více než 50 dní. Listování používá připravené
souhrny a nemění úplný graf. Ve všech 16 párech Chromium byly shodné všechny
řádky tabulky i grafová data. U změny veličiny a 250 000 měření klesl počet DOM
řádků z 869 na 50 a medián z 47,7 na 17,7 ms. Vložení tabulky kleslo z 10,8 na
0,8 ms. Prošlo 465 testů a Chromium s původními třemi konfiguracemi. Samostatné
kontroly stránkování pokryly šířky 320, 390 a 1440 px.
[Metodika a vzorky](docs/performance/PREHLED_STRANKOVANI.md)

METEO-008 a širší METEO-010 zůstávají rozpracované. Benchmark teď ukazuje, že
po zkrácení tabulky tvoří značnou část velké změny veličiny Chart.js a výpočet
souhrnů. Další případný zásah do jejich vykreslení potřebuje vlastní měření.
ESP084 čeká na firmware a zabezpečené API.

Nasazení v0.21.0 z commitu `86b684c` potvrdil běh GitHub Actions na `codex-dev`.
Celý běh trval 53 sekund. Produkční větev zůstala na `2405c5d`.
[GitHub Actions #60](https://github.com/Michaltymm/Meteo_webovky/actions/runs/45342265903)

## METEO-008 / METEO-010 — v0.21.1, datové řady grafu přehledu

Při změně veličiny nebo období v rámci stejné stanice si Chart.js ponechá tři
datové řady a jejich stav v legendě. Hodnoty, popisky, barvy a jednotka se
aktualizují. Po přepnutí stanice dostane graf nové řady.

Prošlo 466 testů a prohlížečové kontroly všech tří stanic. V 16 hlavních
párech měření Chromium vyšly shodné úplné grafy i tabulky. Při 250 000
měřeních klesl návrat ze 7 dní na Vše ze 17,8 na 13,0 ms. Změna veličiny
ve stejném rozsahu trvala 14,2 a 16,7 ms. Časy mají smíšené výsledky.
[Metodika](docs/performance/PREHLED_DATOVE_RADY.md)

METEO-008 a METEO-010 zůstávají rozpracované. Pro další práci dává smysl
změřit samostatnou cenu přípravy časových klíčů přehledu nebo pokračovat
reprodukovatelnými výkonnostními kontrolami METEO-056. ESP084 čeká na firmware
a zabezpečené API.

Nasazení v0.21.1 z commitu `9e8fa2b` potvrdily GitHub Actions na `codex-dev`.
Běh trval 61 sekund včetně čekání. Produkční `main` zůstal na `2405c5d`.
[GitHub Actions #61](https://github.com/Michaltymm/Meteo_webovky/actions/runs/45342901719)

## METEO-008 — v0.21.2, řazení dní v přehledu

Přehled řadí podle původního místního data a při průchodu stejným dnem používá
jeho souhrn přímo. V osmi porovnáních Chromium byly shodné celé grafy i
všechny stránky tabulek. U rozsahu Vše a 250 000 měření klesl medián řazení
z 1,1 na 0,1 ms a sestavení celého přehledu ze 16,8 na 13,5 ms. Prošlo 467 testů
a kontrola tří původních konfigurací v Chromium.
[Metodika a vzorky](docs/performance/PREHLED_RAZENI_DNU.md)

METEO-008 zůstává rozpracované. Navazující etapa METEO-056 může automaticky
ověřovat shodu výstupů mezi verzemi ze stávajících výkonnostních profilů a
zaznamenat rozdíly v časech bez křehkého limitu závislého na stroji.
ESP084 čeká na firmware a zabezpečené API.

Nasazení v0.21.2 z commitu `0a7826c` potvrdily GitHub Actions na `codex-dev`.
Běh trval 46 sekund včetně čekání. Produkční `main` zůstal na `2405c5d`.
[GitHub Actions #62](https://github.com/Michaltymm/Meteo_webovky/actions/runs/45343361835)

## METEO-056 — kontrola výstupů mezi dvěma výkonnostními profily

`node scripts/compare-browser-profiles.cjs PRED.json PO.json` ověří profily
přehledu a obnovy CSV bez dalších závislostí. Páruje velikost historie a rozsah
nebo typ CSV, kontroluje nastavení a potřebné podpisy. Výstup odděluje věcné
rozdíly od mediánů jednotlivých fází. Návratové kódy rozlišují shodu, rozdíl a
nesrovnatelné vstupy. Profil přehledu nově ukládá verzi prohlížeče.

Osm archivních scénářů přehledu a osm obnovy CSV prošlo. Záměrně změněný podpis
v archivním souboru selhal podle očekávání. Prošlo 472 automatických testů.
[Použití a omezení](docs/performance/POROVNANI_PROFILU.md)

METEO-056 zůstává rozpracované pro další scénáře a reálnější anonymizované
vstupy. Tento krok přidává vývojové nástroje k aplikaci v0.21.2. Pro vzdálenou
konfiguraci ESP084 dál chybí firmware a zabezpečené API.

GitHub Actions ověřily commit `a1f2e94` na `codex-dev` včetně 472 testů a
publikování. Verze webu zůstala 0.21.2 a produkční `main` je na `2405c5d`.
[GitHub Actions #63](https://github.com/Michaltymm/Meteo_webovky/actions/runs/45343902899)

## METEO-004 — v0.21.3, rychlý návrat na stanici

Částečná historie Sheets se uchovává na dvě minuty. Po ověření stejné
konfigurace se zobrazí jako uložená data a zároveň se znovu ověří zdroj.
Mezipaměť je v paměti, nejvýše jedna položka na stanici, 400 řádků a 65 536
znaků CSV na položku. Změnu zdroje, listu, časové zóny a ruční úpravu hlídá
invalidace. Ruční obnova dál ověřuje celý export. MQTT, kombinované zdroje,
odvozené roky a velké či neúplně ověřené exporty mají původní cestu.

Návrat v Chromium s 300ms řízenou prodlevou zobrazil hodnotu za 333 ms před a
11 ms po změně. V obou verzích proběhl jeden rychlý požadavek s 18 757 bajty.
Shodný CSV text po změně nevyžadoval rozbor. Ověřená data se shodovala.
[Metodika a vzorky](docs/performance/RYCHLY_NAVRAT_NA_STANICI.md)

METEO-004 zůstává rozpracované pro plnou historii. ESP084 čeká na firmware a
zabezpečené API. Dokončenou optimalizaci přípravy přehledu a porovnání výstupů
výkonnostních profilů tento krok neopakuje.

Nasazení v0.21.3 z commitu `ecd1d26` potvrdily GitHub Actions na `codex-dev`.
Prošlo 478 testů a publikování. Produkční `main` zůstal na `2405c5d`.
[GitHub Actions #64](https://github.com/Michaltymm/Meteo_webovky/actions/runs/45344756394)


## 1. 1. 2027 · v0.34.2 — potvrzená regrese příjmu při dosažení budoucího času (METEO-009/048)

Výchozí vzdálená revize `codex-dev`: `a70e90a89ab8c253170e0bad96b29c99f4ad501c` (0.34.1). Ve fixture načtené ve 12:00 jsou hodnoty z 11:58 a 12:05. Po posunu hodin na 12:06 již přehled ukazuje nově zpřístupněnou hodnotu 12:05, ale ruční obnova stejného CSV v původním kódu chybně pozměnila čas příjmu na 12:06. U výhradně budoucích měření zase po dosažení času zůstal údaj o příjmu prázdný až do obnovy. Oprava si u dosud nepřístupných hodnot pamatuje skutečný první čas stažení a na posunu hodin nevyžaduje síťový dotaz. Opravený kandidát chrání i pozdější příjem MQTT; odmazané budoucí záznamy neobnovuje. Historie, hodnoty a časová zóna se nemění. Serverový čas přijetí ze Sheets stále není znám.

- Cílené Node regrese: **3/6 před, 6/6 po**; baseline celé sady 591/591, po změně **594/594** (zahrnuje 7/7 Pages). Testy používají syntetická data, nikoli síť.
- Nový [prohlížečový scénář](scripts/check-next-future-receipt.py) na 390 a 1366 px, časové pásmo Europe/Prague: **0/2 před** (shodné CSV obnovilo příjem), **2/2 po**, včetně výhradně budoucí stanice a bez nového dotazu při posunu hodin. Chromium 158.0.8127.0. Stávající [příjmová kontrola](scripts/check-next-receipt.py) prošla na 320, 390 a 1366 px.
- Lokální staging `main` (`2405c5d7326909a24c41e7066bfdc4a9d1622208`) + kandidát: 5 produkčních a 14 vývojových souborů bajtově shodných s vlastními zdroji, bez zveřejnění auditů, Git metadat a testů. Žádný push ani nasazení.
- Není ověřen živý Google Sheets/MQTT, Safari iPhone ani původní časový kontrakt v jiné zóně. Stav METEO-048 zůstává otevřený.

## 1. 1. 2027 · v0.34.3 — obnovení dat po návratu z pozadí (METEO-005/009)

Přesný základ: pracovní větev `joe/meteo-0.34.2-20270101` na `e525cf4741c1c2671e85be7f590b301753c1241b` (0.34.2). V Chromium při intervalu 300 s, po 7 min skryté karty, návrat zobrazil stále 1 °C namísto nově dostupných 9 °C a neprovedl kontrolu. Nový kandidát provede jednu zmeškanou kontrolu okamžitě; rychlý návrat, duplicitní visibilitychange/pageshow, blízký původní timer a ruční obnova nepřidají nechtěný dotaz. Interval se nově počítá od skutečného pokusu; i neúspěšný pokus má běžný odstup. Skrytá karta dál neobnovuje Sheets a samotný posun hodin nezpůsobí novou síťovou akci.

- Nová [Chromium kontrola](scripts/check-next-visible-refresh.py) 390/1366 px: **0/2 před → 2/2 po**, simulovaná viditelnost a hodiny, kontrola počtu požadavků, aktuální hodnoty a času příjmu.
- Původní příjmové scénáře 0.34.2: 5/5 Chromium; úplná sada Node 594/594 (včetně Pages 7/7).
- Žádný zápis na GitHub ani nasazení; historický `codex-dev` a `main` ověřeny beze změny. Fyzické měření, Safari a reálné mobilní pozastavení prohlížeče nejsou ověřeny.

## 1. 1. 2027 · v0.34.4 — potvrzené vlastní datum a CSV (METEO-010/051)

Základ: pracovní větev `joe/meteo-0.34.2-20270101` na `01673c69a249b6a4d3e7b1a8d0aba51a47657d75` (0.34.3). Po potvrzení 29. 12., následné nepotvrzené úpravě na 30. 12. a přepnutí 7 dní → vlastní období zobrazovala datumová políčka 30. 12., ale graf a CSV používaly 29. 12. Po opuštění a návratu do vlastního období se nově obnoví skutečně potvrzené hodnoty (nepotvrzený koncept se zahodí) a odstraní se případná stará chyba validity.

- Nová [Chromium kontrola](scripts/check-next-custom-dates.py) 390/1366 px: **0/2 před → 2/2 po**, včetně skutečně stažených CSV před a po potvrzení nového data, validity a zahození neplatného konceptu.
- Původní příjmové a visible-refresh scénáře: 7/7 Chromium; úplná sada Node 594/594 (včetně Pages 7/7).
- Změna pouze v ovládání období, čísle verze a dokumentaci/testech. Výpočty, data a exportní formát beze změny. Syntetická data, nikoli živý zdroj, Safari nebo fyzické měření. Bez push a deploy.

## 1. 1. 2027 · v0.34.5 — fokus po poslední stránce tabulky (METEO-010)

Základ: pracovní větev `joe/meteo-0.34.2-20270101` na `21dc5dbcc581ce9aa565b57beea8821f522ab93b` (0.34.4). Při klávesnicovém ovládání tabulky se po stisku Enter na „Dalších 12“ při poslední stránce (12 → 24 → 25 řádků) tlačítko skrylo a ztratilo fokus. Nově pokračuje fokus do sousedního tlačítka Stáhnout CSV, nebo pokud klouzavé období zároveň tabulku vyprázdní, do nadpisu tabulky. Fokus se přesouvá pouze pokud původně ležel na právě odstraněném tlačítku.

- Nová [Chromium kontrola](scripts/check-next-table-focus.py), 390/1366 px: **0/2 před → 2/2 po**, klávesnice Tab, Enter, poslední stránka, pokračování fokusu a posun klouzavého okna mimo historii.
- Původní příjmové, visible-refresh a datumové scénáře: 9/9 Chromium; úplná sada Node 594/594 (včetně Pages 7/7).
- Data, statistiky a CSV formát se nemění. Syntetická data a hodiny, ne živé měření ani Safari. Bez push a deploy.

## 1. 1. 2027 · v0.34.6 — použití ověřené uložené konfigurace při výpadku souboru (METEO-004/009)

Základ: pracovní větev `joe/meteo-0.34.2-20270101` na `42fcf949c7d8e790c8f740cc9b2741fee3d12299` (0.34.5). Pokud JSON konfigurace stanice vrátil HTTP 503, výchozí přehled zahodil platné lokální nastavení téže stanice a při úplně dostupném Sheets zdroji nezobrazil žádné měření. Také výjimka čtení lokálního override zneplatnila jinak dostupný vzdálený JSON. Nově validní vzdálený soubor stále má přednost a jeho načtení nezávisí na chybě čtení lokálního nastavení. Při výpadku je dovolena pouze uložená konfigurace stejné stanice s odpovídajícím typem a platným zdrojem. Přehled v hlavním stavu i diagnostice výslovně označí záložní režim; pokud platné nastavení chybí, zobrazí stav nedostupné konfigurace. Uložené nastavení nemusí být nejnovější, pro opětovné načtení vzdáleného souboru je nutné obnovit stránku.

- Cílené Node před 1/4, po **4/4**: validní Sheets, neplatná/cizí konfigurace, vzdálený soubor má přednost i při chybě override, MQTT-only bez čtení Sheets.
- Nová [Chromium kontrola](scripts/check-next-config-fallback.py), 390/1366 px: **0/2 před → 2/2 po**, měření z uloženého zdroje, upozornění, přechod na nedostupnou stanici bez nastavení a funkční vzdálenou stanici.
- Původní příjmové, visible-refresh, datumové a fokusové scénáře: 11/11 Chromium; úplná sada Node 598/598 (včetně Pages 7/7).
- Syntetická data, ne živé měření ani Safari. Skutečné připojení MQTT ani výpadek hostingu nebyly testovány. Bez push a deploy.

## 1. 1. 2027 · v0.34.7 — obnovení stanice po chybě během platnosti mezipaměti (METEO-004/009)

Základ: pracovní větev `joe/meteo-0.34.2-20270101` na `1320af8b801adbdfefde480b9918b8e428e111b7` (0.34.6). Po úspěšném prvním načtení stanice (1 °C), následné selhané ruční obnově, přepnutí na druhou stanici a návratu do první stanice během 120s TTL bylo zobrazeno stále 1 °C a hlášení nedostupného zdroje, i když se zdroj zotavil a měl 9 °C. Nově je cache použitelná bez dotazu pouze pokud nemá pozdější chybu; návrat po selhání znovu načte zdroj, zachová poslední platná data při dalším selhání a při úspěchu přepočte stav a čas příjmu. Zdravé stanice se dál vracejí bez duplicitních požadavků.

- [Cílený Node test](tests/next-return-recovery.test.js) **0/1 před → 1/1 po**, přesný počet dotazů, poslední validní měření, nová hodnota a příjem.
- [Chromium kontrola](scripts/check-next-return-recovery.py), 390/1366 px: **0/2 před → 2/2 po**, přepnutí na funkční stanici, návrat po zotavení a opětovné využití zdravé cache.
- Původní příjmové, visible-refresh, datumové, fokusové a config fallback scénáře: 13/13 Chromium; úplná sada Node 599/599 (včetně Pages 7/7).
- Syntetická data, ne živé měření ani Safari. Bez push a deploy.
