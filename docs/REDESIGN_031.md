# Meteoweb 0.31.0: ověření kandidáta

Základ: `codex-dev` na `4be66401480ab5b0d12e1ba57519b872a86aab00`. Nové rozhraní je v existujícím pohledu `#moderni2`, který se otevře při návštěvě bez kotvy; ostatní pohledy a původní odkazy zůstaly. Z větve `c36937b` byly selektivně přeneseny dvě vzájemně nezávislé opravy Design Labu a jejich testy. Jde o kandidáta, nikoli o nasazenou verzi.

## Funkce a zachovaný kontrakt

Jeden store a žádné čtení navíc při přepnutí veličiny nebo období. Rychlá okna mají délku 24, 168 nebo 720 h a končí posledním záznamem, nejvýš aktuálním časem. Dnes a vlastní data používají místní kalendář včetně konce posledního dne. Počet platných hodnot, minimum, průměr a maximum vycházejí ze všech platných hodnot, ne z redukce grafu. Graf zachová výpadky a v nejednoznačném vzorkovaném úseku raději kreslí jen body. Řádky se stejnou minutou se neslučují. Pro úplnou historii nad rámec rychlého výřezu je explicitní volba.

Na kartách se uvádějí hodnoty posledního záznamu; chybějící hodnota není nula ani jiné starší měření. Tabulka pod grafem obsahuje až 12 nejnovějších záznamů vybrané veličiny a období. Přesný odečet originálu podporuje kliknutí i klávesy na grafu. Zdroje stav dat odlišuje; MQTT používá čas příjmu. Srážkové sloupce se na novém přehledu nesčítají: export nestačí k ověření významu čítačů či převodu nádrže. Legacy zóna a odhad roku z CSV zůstaly beze změny.

## Ověření

- Výchozích **529/529**, výsledných **543/543** testů Node. Samostatně ověřena hranice dne, shodné časy, výpočet nad plnými daty a mezery při redukci. Původní rychlá i plná načítání mají test izolace při A → B → A.
- `scripts/check-quick-dashboard.py`: Chromium 320, 390, 768 a 1366 px, všechny tři stanice, výpadek plné obnovy, uchování záznamů v obou tabulkách, intervaly, neúplná historie, alternativa veličiny a klávesový odečet. Jde o simulovaná připojení a šířky, ne fyzický iPhone.
- Anonymní požadavky na stávající veřejná CSV vrátily třikrát HTTP 200. Nad 400 přesně přehrávanými skutečnými řádky na stanici bylo v Chromiu porovnáno poslední datum/čas, čtyři karty, tři řádky tabulky a poslední bod vybrané řady. Číselné parsování zachovalo 1 200/1 200 původních řádků. Prohlížeč v tomto prostředí při přímé cestě do Google zaznamenal timeout; test přehrání staženého CSV není živá prohlížečová dostupnost. Soukromé podklady a tabulky nebyly upraveny.
- V odečtených datech byly v čase ověření dvě pražské časové značky v budoucnosti; nejnovější záznam Mšené lázně byl z 28. 6. 2026. Budoucí značky se označí, neopravuji je domnělým posunem. Příčina ani měřicí plán nejsou potvrzeny. Přesná deduplikace vyžaduje stabilní ID, protože publikované CSV může dvě skutečná měření zaokrouhlit stejně.
- `node server.js` a sestavení Pages prošly; lokální sestavení servíruje stejný soubor a odděluje `main` od `/dev/`. Neproběhlo žádné nasazení.

## Srovnání v jednom izolovaném Chromium běhu

Tři opakování na stejné syntetické CSV (rychlý výřez 400, plný 30 000), místní simulované síti, desktopové šířce 1366. Před: původní hlavní graf, k němuž je nutné posunout, a filtr Průzkumníku. Po: nový hlavní graf a stejné filtrační kroky 24 h / 30 dní. Výsledky nejsou rychlostí internetu. První čas obsahuje rozdíl v okamžiku vykreslení a neprokazuje obecné zrychlení zpracování.

| Ukazatel | Před | Po |
| --- | ---: | ---: |
| První graf od vrácení výřezu (ms) | 144 | 37 |
| Načtení plných 30 000 řádků od vrácení CSV (ms) | 224 | 230 |
| Změna filtru až po dvou snímcích prohlížeče (ms) | 32,1 | 32,0 |
| Čtení Sheets ve scénáři včetně výřezů ostatních stanic | 4 | 4 |
| Čtení Sheets při přepínání po úplném načtení | 0 | 0 |
