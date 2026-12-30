# STATUS – Meteoweb – dashboard meteorologických stanic

Stav inventury 30. 12. 2026. **Pracovní dokumentace**, výchozí větev `codex-dev`, revize `a70e90a89ab8c253170e0bad96b29c99f4ad501c`. Tento soupis nepředstavuje nové testování kódu ani nasazení.

## Účel
Statický web pro tři meteorologické stanice. Historie z Google Sheets CSV, doplňkově MQTT a UV. Uživatel vybere stanici, veličinu a období; rozhraní odlišuje stárnutí měření, výpadek zdroje, pokrytí historie a čas příjmu během relace.

## Aktuální stav
Na vývojové větvi codex-dev je 0.34.1. Nasazení GitHub Pages ještě nebylo potvrzeno (run 52812595509 čeká); poslední potvrzená živá dev verze 0.32.5. Produkční main neměnit. Evidence v TEST_REPORT uvádí 587/587 na revizi 7f188e8, nikoli nově spuštěný výsledek této dokumentační větve.

## Následující ověřitelné kroky
1. Ověřit konkrétní nasazení Pages a číslo verze v hlavičce.
2. Ověřit skutečnou časovou a datovou shodu stanic se zdroji, zachovat nulu a chybějící údaje.
3. Doložit zkoušky na skutečném mobilu a výpadky zdroje. Převod na main jen po výslovném schválení.

## Spuštění a kontrola
`node server.js` a `node --test tests/*.test.js` (Node 24); pro sestavení viz [Pages](docs/PAGES.md).

## Dokumentace
[00-soubory.md](00-soubory.md) je rozcestník standardu DOTS PROJECT BOOK v1.0. Existující kanonické dokumenty mají přednost před novými duplicitami.

## Pravidla práce

- Vždy začni stavem a mapou; načítej jen související dokumenty.
- Před změnou ověř přesnou revizi a pracovní větev. Funkční kód, historie a existující dokumenty zůstávají.
- Důkaz o testu musí mít revizi, prostředí a výsledek. Odděl návrh, simulaci, kompilaci a fyzické ověření.
- Aktualizuj stav, kanonický záznam změn a relevantní technické podklady; PDF odvozuj z ověřených Markdown podkladů, nikoli duplicitním ručním přepisem.
- Nezapisuj citlivé údaje ani osobní data; pracovní dokumentace bez nasazení a bez zásahu do produkce.
