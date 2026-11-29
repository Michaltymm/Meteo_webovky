# Galerie konceptů Design Labu

V levé liště otevři **Galerie konceptů**. Vybraná stanice, období a
veličina se při přepínání návrhů zachovávají. Světlý a tmavý motiv se
mění v levé nabídce. [Vývojová galerie](https://michaltymm.github.io/Meteo_webovky/dev/#design-lab-koncepty)

## Atlas měření · v0.30.0

V poli **Koncept** je nová kolekce první. Všechny pohledy sdílí stanici, období a veličinu. Pod hlavní vizualizací je historie s odečtem bodu, minimem, průměrem, maximem a průměrem předchozího stejně dlouhého období. Druhá rozbalovací část obsahuje poslední hodnoty všech senzorů a odvozených veličin.

[Snímky z desktopu ve světlém režimu](design-lab/atlas-1440.webp) · [Snímky z mobilu v tmavém režimu](design-lab/atlas-390.webp)

### Jak vybrat pohled

| Koncept | Kdy ho použít | Omezení |
| --- | --- | --- |
| Denní almanach | Klepnutím na den získáš jeho průměr a extrémy. | Krajní dny mohou obsahovat jen část dne. |
| Hodinový ciferník | Klepnutím na hodinu zjistíš typický průběh veličiny během dne. | Průměr je vážený počtem vzorků. Při změně času se stejná místní hodina sloučí. |
| Přístrojový štít | Tři stupnice ukážou, kde leží poslední hodnoty v naměřeném rozpětí. | Škála se s obdobím mění. |
| Blízkost rosy | Odstup v °C a čas jeho minima ukážou, kdy se vzduch nejvíce přiblížil nasycení. | K ověření kondenzace na povrchu by byla potřeba jeho teplota. |
| Teplota × napětí | Na bodu lze odečíst souběžnou teplotu a napětí i čas vzorku. | Graf používá nejnovější platný pár z každého ze 72 úseků. Napětí a teplota samy neurčují stav nabití. |
| Srážkový deník | U každého dne je počet kladných přírůstků, platných odečtů a největší přírůstek. | Přepočet na úhrn čeká na ověření významu čítače. |
| Otisk měření | Pruhy ukážou rozdíl mezi chybějícím senzorem v přijatém řádku a úsekem zcela bez řádků. | Bez měřicího plánu se z prázdného úseku nedá určit výpadek stanice. |
| Pásma hodnot | Histogram ukáže, kolik skutečných odečtů připadá do jednotlivých pásem zvolené veličiny. | Pásma jsou pevná v jednotkách veličiny. Počet vzorků se může lišit od délky trvání. |
| Lupa měření | Pás posledních 16 originálů otevře všechny hodnoty ve vzorku a rozdíly proti sousednímu staršímu vzorku. | Nejstarší vzorek ve výběru už nemá srovnávací odečet. |
| Profil tří stanic | Jedna stupnice, skutečný čas u každé stanice a možnost otevřít její historii klepnutím. | Porovnávají se poslední dostupné záznamy, které mohou být různě staré. |

### Hodnocení nové kolekce

Autorské skóre 1–10 po vizuální a funkční kontrole v Chromiu. Vyšší číslo znamená lepší výsledek. Výkon hodnotí práci s již připraveným obdobím. Mobilní hodnocení zahrnuje čitelnost i potřebu posouvání.

| Koncept | Vizuál | Přehlednost | Data | Ovládání | Mobil | Výkon | Originalita |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Denní almanach | 9 | 9 | 9 | 9 | 9 | 9 | 8 |
| Hodinový ciferník | 9 | 8 | 8 | 9 | 8 | 9 | 9 |
| Přístrojový štít | 8 | 8 | 7 | 8 | 7 | 8 | 8 |
| Blízkost rosy | 9 | 9 | 8 | 9 | 9 | 9 | 9 |
| Teplota × napětí | 8 | 8 | 9 | 8 | 8 | 8 | 9 |
| Srážkový deník | 7 | 8 | 8 | 9 | 8 | 9 | 8 |
| Otisk měření | 9 | 8 | 10 | 8 | 7 | 9 | 10 |
| Pásma hodnot | 8 | 8 | 8 | 9 | 7 | 8 | 8 |
| Lupa měření | 8 | 8 | 10 | 9 | 7 | 8 | 9 |
| Profil tří stanic | 8 | 9 | 8 | 9 | 9 | 9 | 8 |

**Tři doporučení.** Pro každodenní použití vychází nejlépe **Denní almanach**, protože ukazuje jednotlivé dny na jedno klepnutí. Pro současné počasí má největší vypovídací hodnotu **Blízkost rosy**, kde odstup v °C dává teplotě a vlhkosti společný význam. Pro správce stanic doporučuji **Otisk měření**, protože rychle najde zdroj mezery v dostupných datech.

### Ověření

Agregace pro Atlas běží po částech při otevření galerie. Denní a hodinové statistiky, četnosti v pásmech i platnost senzorů používají každý platný vzorek z načteného období. Čas je místní pro prohlížeč, počty se vztahují k dostupné historii. Vystavení už připraveného výřezu při změně konceptu mělo v Chromiu medián 5–9,5 ms podle návrhu (čtyři šířky, bez sítě, přípravy agregací a čekání na vykreslení).

Celá sada prošla v Node (525 testů). Prohlížečová kontrola použila všechny tři skutečné konfigurace a řízené testovací CSV. Na šířkách 320, 390, 768 a 1440 px ověřila obě kolekce, přepínání stanic a období, prázdná data, rozbalení historie, volbu hodiny a páru dotykem, oba motivy a počet síťových požadavků. Snímky v tomto dokumentu zachycují testovací měření. Fyzický iPhone a živé senzory tato kontrola nepokrývá.

## První kolekce · v0.29.0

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
