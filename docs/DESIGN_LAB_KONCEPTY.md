# Deset konceptů Design Labu

V levé liště otevři **10 nových konceptů**. Vybraná stanice, období a
veličina se při přepínání návrhů zachovávají. Světlý a tmavý motiv se
mění v levé nabídce. [Vývojová galerie](https://michaltymm.github.io/Meteo_webovky/dev/#design-lab-koncepty)

## Porovnání

Hodnocení je autorské a vychází z vizuální kontroly a ovládání v Chromiu.
Stupnice je 1–10, vyšší číslo je lepší. **Data** hodnotí množství užitečných
informací viditelných najednou. **Výkon** zohledňuje relativní složitost
vykreslení a změřenou odezvu na přepnutí s již spočtenými souhrny.
Celkové pořadí doporučení upřednostňuje přehlednost a hodnotu dat.

| Koncept | Vizuál | Přehlednost | Data | Ovládání | Mobil | Výkon | Originalita |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Nebeský přehled | 9 | 9 | 7 | 9 | 9 | 9 | 7 |
| Karty kondice | 8 | 8 | 9 | 9 | 8 | 8 | 8 |
| Analytická plocha | 8 | 8 | 10 | 8 | 7 | 9 | 8 |
| Meteo mozaika | 9 | 9 | 9 | 9 | 9 | 8 | 9 |
| Vědecký protokol | 7 | 7 | 10 | 7 | 6 | 8 | 8 |
| Klidný přehled | 9 | 9 | 7 | 9 | 9 | 9 | 8 |
| Časová stopa | 8 | 8 | 8 | 9 | 8 | 9 | 9 |
| Dispečink stanic | 8 | 9 | 9 | 9 | 8 | 9 | 8 |
| Významné změny | 8 | 8 | 9 | 8 | 9 | 8 | 9 |
| Srovnání období | 8 | 8 | 10 | 8 | 8 | 9 | 9 |

- **Meteo mozaika** je první volba pro běžné používání. Teplota, vlhkost,
  baterie a srážkoměr jsou po ruce. Klepnutí na kartu mění velký graf.
- **Dispečink stanic** dává největší smysl pro pravidelnou kontrolu všech tří
  stanic. Zobrazuje čas u každé stanice a přenos u vybrané.
- **Srovnání období** je nejsilnější pro analýzu změn. Graf doplňuje souhrn
  vybraného a předchozího stejně dlouhého výřezu s daty skutečných hodnot.

Nebeský a Klidný přehled dávají největší prostor okamžité hodnotě. Karty
kondice šetří kliknutí pomocí více malých trendů. Analytická plocha je
určena pro čtení více statistik a Vědecký protokol pro kontrolu původních
záznamů. Časová stopa umožňuje rozkliknout významné okamžiky. Významné
změny ukazují rozdíly přímo pro více veličin.

## Data a ověření

Okna jsou posledních 24 hodin, 7 nebo 30 dní počítaných od posledního
záznamu. Srovnání období používá dvě sousední stejně dlouhá okna a uvádí
skutečné pokrytí. Minima, maxima a průměry vznikají ze všech platných
měření ve výřezu. Ovladač grafu vybírá zobrazené originální vzorky.
Náhledy větších historií zachovávají krajní hodnoty v časových úsecích.

Zdroje dodávají napětí baterie, přírůstek srážek a hodnotu čítače. Pro
procento nabití nebo ověřený úhrn chybí kalibrace či potvrzený význam
čítače. Nedostupná veličina má zástupnou pomlčku.

Ověřeno v Chromiu na šířkách 320, 390, 768 a 1440 px se třemi původními
konfiguracemi a testovací historií. Prohlížečová sada kontroluje oba
motivy, odečet bodu klávesnicí, výběr stanice, počty vzorků, prázdný
stav, původní pohledy i počet požadavků při přepínání. Ve výřezu 250 000
syntetických záznamů ověřuje test Node úplnost souhrnu a zachování extrémů
ve vzorkovaném grafu. Výkon na fyzickém telefonu je neověřený.

Synchronní překreslení po přepnutí konceptu z připraveného výřezu mělo
v lokálním Chromiu medián 3,5–6 ms podle varianty. Jde o čtyři měření
při různých šířkách, bez stahování, výpočtu historie a čekání na snímek.

`python scripts/check-design-lab-browser.py --chartjs /cesta/chart.js --output /tmp/meteo-lab --concepts`
