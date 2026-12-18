# Budoucí časové značky ve výchozím Přehledu počasí

## Reprodukce a oprava

Na výchozím `codex-dev` `fce237c339e0179ecd6aa3a88180b1a345cc677e`
varování před budoucí značkou nebránilo tomu, aby byl záznam v kartách,
v grafu Dnes či vlastním období, v jejich souhrnu a tabulce. Rychlá okna
navíc končila aktuálním časem i tehdy, když poslední použitelný záznam
byl mnohem starší; tento záznam mohl z grafu zmizet. A MQTT vždy přidávalo
řádek na začátek, ačkoli přijato mohlo být dříve než nejvyšší značka
ze Sheets. To porušovalo sestupné řazení používané pro vyhledávání.

Kandidát v0.31.1 ve výchozím přehledu čte hodnoty karet z posledního
záznamu do aktuálního času. Stejnou hranici respektuje graf, souhrn, tabulka
výběru i odečet. Běžná 24h, 7denní a 30denní okna končí nejnovějším
časem, který nepřesáhl hodiny prohlížeče; hranice kalendářního dne se
nemění. Pokud se mezitím hodiny posunou za další značku, běžná aktualizace
stavu ji začne zobrazovat i bez nového stahování. Když zdroj obsahuje jen
budoucí záznamy, přehled ukáže prázdný stav a důvod. Vchodem MQTT lze dál
zapsat místní čas příjmu na jeho správné místo v seřazené historii.

Původní řádky zůstávají dostupné v celé historii. CSV parser, zóna
stanice, deduplikace a starší grafy jsou beze změny. Tato oprava nesrovnává
hodiny ani neprokazuje, zda těmto značkám odpovídá fyzické měření.

## Ověření

- Výchozí sada Node **543/543**. Čtyři nové scénáře na základu selhaly
  (posun klouzavého okna, započtení budoucího záznamu dnes/vlastní rozsah,
  prázdný stav při výhradně budoucích časech, porušené řazení u kombinace
  MQTT a Sheets). Kandidát **547/547**, včetně opětovného využití již
  vykreslené série při běžné kontrole stavu.
- Chromium se simulovaným připojením a skutečnou Chart.js: 320, 390, 768
  a 1366 px, všechny tři stanice, výpadek obnovy, změny období, rychlé
  přepínání, zachování historie. Cílená regrese 390 px: budoucí hodnota
  se neukázala v kartě, grafu, souhrnu, tabulce ani klávesovém odečtu;
  původní záznam zůstal a změna období neodeslala nový požadavek.
- Lokální sestavení Pages zachovalo produkční `index.html` shodný s
  `main` (`2405c5d`) a pod `/dev/` vložilo přesný kandidát. Nic se
  nenasazovalo.
- Přímý Chromium test externí cesty v tomto prostředí čekal na odezvu bez
  potvrzeného výsledku. Níže uvedené HTTP čtení v terminálu není náhradou
  úspěšného načtení živého zdroje v prohlížeči.

## Opakovatelná kontrola skutečného zdroje pouze pro čtení

```sh
TZ=Europe/Prague node scripts/check-live-sheets.cjs
# Jednorázově také stáhne celé odpovědi a porovná tři nejnovější přijaté řádky:
TZ=Europe/Prague node scripts/check-live-sheets.cjs --full
```

Vyžaduje Node 24 a curl s podporou výpisu hlaviček (`%header{…}`). Čte
přímo konfigurace tří stanic a používá tentýž CSV parser. Posílá požadavek
s původem webu, kontroluje stav HTTP, typ odpovědi a hlavičku CORS. Nevolá
alternativní proxy; do výsledku zapisuje pouze souhrny (ne zdrojové adresy,
hodnoty ani poznámky). Výsledky nelze vydávat za test živého prohlížeče
nebo dostupnosti stanice v terénu. Při průběžném doplňování měření se dvě
po sobě stažené odpovědi mohou lišit oprávněně.

Při ověření **17. 12. 2026 v 00:12 SEČ** uspělo šest anonymních přímých
požadavků (rychlý a plný CSV pro každou stanici). Všechny rychlé výřezy
měly 400 přijatých řádků a tři nejnovější hodnotové záznamy se po
parsování shodovaly s plným exportem. V rychlém i plném exportu bylo v
Praze-baterie 12 a v Praze za oknem 6 značek za referenčním časem hodiny;
Mšené lázně žádnou takovou značku neměly, nejnovější záznam byl
28. 6. 2026 ve 12:45 SELČ. Exporty samy
nedokládají příčinu, přesnou zónu měření ani stav stanice.
