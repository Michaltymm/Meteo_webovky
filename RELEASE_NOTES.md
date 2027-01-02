# Přehled změn

## v0.34.14

- Nový přehled rozlišuje navázání MQTT spojení od potvrzení odběru tématu. Odmítnutí nebo vypršení odběru hlásí chybu s možností ruční obnovy, nikoli nepravdivé „MQTT připojeno“. Pozdní potvrzení po odpojení či přepnutí stanice nepřepisuje stav.

## v0.34.13

- Neplatné vlastní období v pokročilých analytických grafech odstraní předchozí obraz, statistiky a možnost PNG exportu všech devíti karet. Reset přiblížení ani přepnutí společného časového výřezu už nemohou oživit předchozí rozsah; platně opravené datum obnoví graf a export. Zdrojová měření zůstávají beze změny.

## v0.34.12

- Pokročilé analytické grafy už nepoužívají budoucí časovou značku jako konec přednastaveného období (24 h až 365 dní a všechna data). Počítají zpětně od posledního záznamu do aktuálního času a upozorní na počet budoucích značek. Vlastní období zachovává výslovně zvolené zdrojové datum a upozornění; původní historie je beze změny.

## v0.34.11

- Když rychlý výřez Google Sheets končí přesně na inkluzivním začátku vybraného období, automaticky načte celou historii, protože v omezeném výřezu mohou chybět další záznamy se stejnou časovou značkou. Graf, statistika i CSV pak počítají všechny dostupné záznamy. Výřez sahající striktně před období další dotaz nevyvolá.

## v0.34.10

- Při doplnění nebo zmizení měřené veličiny za běhu přehledu zůstane klávesnicový fokus na odpovídajícím ovladači, při chybějící veličině na skutečném výběru grafu nebo aktivním období. Automatická obnova fokus nepřebírá od jiných ovladačů.

## v0.34.9

- Jestliže uživatel přepne stanici během probíhající obnovy, po návratu zdroj znovu ověří i před vypršením dvouminutové mezipaměti. Zrušený pokus se nevyhodnotí jako úspěšná kontrola; dokončené ověření nevyvolá redundantní dotaz.

## v0.34.8

- Pokud poslední záznam obsahuje jen srážky či napětí a teplota, tlak nebo vlhkost chybí, tlačítko grafu přejde na poslední den s platnou hodnotou zvolené veličiny. Platná nula a prázdné hodnoty se nadále rozlišují; data ani CSV se nemění.

## v0.34.7

- Návrat ke stanici po neúspěšné obnově okamžitě zkusí znovu načíst zdroj, i když ještě nevypršela dvouminutová mezipaměť. Úspěšně ověřené stanice se dál vracejí bez zbytečného dotazu.

## v0.34.6

- Při nedostupném souboru konfigurace lze načíst měření z platné uložené konfigurace téže stanice. Přehled záložní režim výslovně označí; neplatná nebo chybějící konfigurace se nepoužije. Platný soubor nadále má přednost.

## v0.34.5

- Při ovládání tabulky klávesnicí zůstane fokus v tabulce i po zobrazení poslední stránky nebo vyprázdnění klouzavého období.

## v0.34.4

- Po návratu do vlastního období se datumová políčka shodují s potvrzeným obdobím grafu a CSV. Nepotvrzená úprava ani chybové hlášení data se z jiného období nepřenáší.

## v0.34.3

- Po návratu do skryté karty se zmeškaná periodická kontrola spustí ihned. Rychlý návrat, opakované události a ruční obnova nezpůsobují duplicitní dotazy; interval se vztahuje k poslednímu pokusu.

## v0.34.2

- Pokud stažené měření ze Sheets nese budoucí čas, objeví se v přehledu až po jeho dosažení; čas příjmu však odpovídá původnímu skutečnému načtení a neopravuje se na čas dalšího shodného stažení. Nový příjem MQTT ani skutečně nová hodnota se nepřepíší starým záznamem. Čas přijetí na serveru nadále není znám.

## v0.34.1

- Číslo verze je viditelné v horní liště vedle označení vývojového prostředí; odkaz na změny zůstává funkční.

## v0.34.0

- Vedle výběru stanice je čas a stáří posledního příjmu ve webu. Opakované načtení stejných dat ze Sheets čas neobnoví; první načtení historie a skutečný příjem MQTT jsou výslovně odlišeny. Přijetí na serveru Sheets nelze z CSV zjistit.

## v0.33.1

- Při přípravě velkého CSV lze dál ovládat přehled. Soubor zachová stanici a období vybrané při kliknutí.

## v0.33.0

- U tabulky lze stáhnout CSV všech načtených veličin vybrané stanice za zvolené období. Přehled upozorní na neúplnou historii. U zpráv MQTT se uvádí čas příjmu v této relaci.

## v0.32.11

- Při přechodu na graf klávesou Tab zůstává v záběru také čas a hodnota odečítaná šipkami.

## v0.32.10

- Když při obnově přijde jen hlavička CSV, přehled zachová poslední měření včetně nulových srážek a přestane ho označovat jako aktuální. Po úspěšné obnově znovu vyhodnotí stáří měření.
- Po chybě CSV změna období ani veličiny znovu nespustí stahování celé historie. Tlačítko „Obnovit data“ dál funguje a při výpadku zkusí úplný export jen jednou.

## v0.32.9

- Při přechodu do pokročilých nástrojů a zpět zůstane vybraná stanice i období. Vlastní data se uchovají v téže kartě prohlížeče. Vývojový náhled má vlastní nastavení a viditelné označení.
- Čas posledního měření ukazuje sekundy, pokud je zdroj uvádí. Stáří, budoucí záznamy a klouzavá období se aktualizují i při tichém spojení. Stav dat uvádí pásmo, ve kterém prohlížeč čte CSV.
- Zpráva uložená brokerem MQTT bez ověřeného času měření se objeví jen v diagnostice. Neobnoví stáří měření.
- Při přepnutí veličiny se zpracuje vybrané období. Graf po prázdném výběru opět využije svou výšku a statistiky zahrnují všechny platné hodnoty výřezu.
- Přehled průběžně hlídá velikost stahovaného CSV do 64 MiB. Při překročení limitu ponechá poslední platná data.
- Pokročilé nástroje umožňují ovládat klávesnicí také stanice, motivy, detaily oblohy a otevření grafu z karet.
- Karty a lišta stanic v pokročilých nástrojích vynechají budoucí měření a chybějící časy. Diagnostika upozorní na prázdné měření. Historie zůstane zachovaná včetně původní náhradní půlnoci.
- Vysvětlení srážkových hodnot se na úzké obrazovce zalomí do více řádků.

## v0.32.5

- Na úzkých displejích má tlačítko Stav dat i dvojice odkazů v patičce dotykovou plochu vysokou alespoň 44 px. Rozložení na počítači zůstává stejné.

## v0.32.4

- Když poslední záznam neobsahuje teplotu, nahoře se ukáže jiná hodnota z téhož záznamu. Starší teplota se nevydává za aktuální. Volba grafu a skutečná nula zůstávají beze změny.

## v0.32.3

- Graf drží odečtený bod při obnovení dat a změně velikosti, pokud toto měření zůstává v grafu. Přechod na jinou stanici nebo veličinu začíná nový odečet.

## v0.32.2

- Výchozí přehled odmítne CSV řádky s chybějícím časem místo doplnění půlnoci. Výslovný čas 00:00 je nadále platný.

## v0.32.1

- Graf při malém počtu měření nepovažuje dlouhý výpadek za běžný interval. Pravidelná historie s jinou kadencí zůstává čitelná.

## v0.32.0

- Nový výchozí dashboard: tři stanice, čas a stáří měření, výběr veličiny, jeden graf a ovládání období, tabulka a sbalená diagnostika.
- CSV historie a volitelný MQTT mají jasně označený původ. Předpověď UV zůstává oddělená od měření. Staré pokročilé nástroje mají odkaz v patičce.
- [Co se změnilo a jak jsme to ověřili](docs/REDESIGN_032.md). Lokální kandidát, nikoli nasazení.

## v0.31.3

- Souběžné požadavky na celou historii sdílejí stejný výsledek načtení. Po výpadku další čekající pohledy samy nespustí řetězec opakovaných stahování; ruční opakování dál funguje.

## v0.31.2

- **Historie** respektuje režim „Pouze MQTT“. Otevření tabulky nespustí čtení staré konfigurace z Google Sheets a nesmaže přijaté zprávy.
- U tabulky je uvedeno, zda jde o zprávy MQTT v této relaci, načtený výřez Sheets, nebo celý export. Při chybě obnovy zůstávají dostupné záznamy a stav je vidět přímo u tabulky. [Ověření METEO-009](docs/STAV_DAT.md#původ-a-rozsah-tabulky-historie-od-v0312).

## v0.31.1

- Výchozí Přehled počasí nezapočítává záznamy s časem v budoucnosti do karet, grafu, souhrnu ani tabulky výběru. Zachová původní historii, zobrazí varování a rychlá období ukotví na posledním záznamu do aktuálního času.
- Současný příjem MQTT zachová sestupné řazení, i když historie Sheets obsahuje budoucí časovou značku.
- [Ověření opravy a opakovatelná kontrola CSV](docs/BUDOUCI_CASY.md).

## v0.31.0

- Výchozí Přehled počasí: výběr stanice, čas posledního měření, dostupné veličiny a hlavní graf s rychlými obdobími i vlastním datovým rozsahem. Starší podrobné pohledy zůstávají dostupné.
- Rozlišuje čas měření, načtení, neúplnou historii a chybu přenosu. Zachová dostupné řádky i při neúspěšném dočtení plné historie. Nepřeklenuje chybějící údaje v novém grafu.
- Tabulka ve výběru a odečet konkrétního záznamu kliknutím nebo klávesnicí. Souhrny počítané z plných platných dat. Srážkový čítač se v přehledu nesčítá.
- Přísnější čtení čísel a prázdných exportů. Shodné řádky jsou označeny, nikoli nevratně odstraněny bez ID. Design Lab zachovává období při změně stanice.
- [Ověření vydání a jeho omezení](docs/REDESIGN_031.md). Aktualizace verze v souboru nepotvrzuje nasazení.

## v0.30.3

- Na úzkém mobilním displeji se v galerii Design Lab zobrazí celý název vybraného období.

## v0.30.2

- Galerie Design Lab po změně stanice automaticky dočte historii, pokud úvodní měření nepokrývají zvolených 7 nebo 30 dní.

## v0.30.1

- Pět hlavních stránek je na telefonu v jedné roletce. Ve sbaleném stavu ukazuje název aktuální stránky a zabírá jeden řádek.

## v0.30.0

- V Design Labu otevři Galerii konceptů. Nový Atlas měření přidává deset pohledů včetně denního almanachu, hodinového ciferníku, blízkosti rosy a porovnání napětí s teplotou. Při přepnutí mezi oběma kolekcemi si galerie pamatuje stanici, období a veličinu.

## v0.29.0

- Design Lab má deset nových konceptů se společným výběrem stanice, období a veličiny. Přibyly například Meteo mozaika, Vědecký protokol, Dispečink stanic a srovnání dvou stejně dlouhých období.

## v0.28.0

- Design Lab má levou navigaci a výchozí světlé rozhraní v bílé a jemně modré. Na telefonu se výběr pohledu otevírá rozbalovací nabídkou.

## v0.27.0

- Design Lab ukazuje v Aktuálním počasí vlhkost, tlak a rosný bod hned pod teplotou. Grafy doplňují časy minim, maxim a rozsah platných hodnot. Přehled stanic uvádí čas každého záznamu.

## v0.26.0

- Vývojová záložka **Design Lab** nabízí tři způsoby zobrazení stejných dat. Přepíná mezi aktuálním počasím, grafem historie a mřížkou stanic. Má vlastní světlý a tmavý režim.

## v0.25.0

- Průzkumník grafů nabízí odstup od rosného bodu. Ukazuje, o kolik stupňů by se vzduch musel ochladit k nasycení při stejném tlaku vodní páry.

## v0.24.0

- Historie má stránky po 100 nebo 500 měřeních a přímý skok na nejnovější či nejstarší záznam. Díky tomu se dlouhá historie otevírá plynuleji.

## v0.23.1

- Dialog nastavení zdroje drží fokus uvnitř a zavře se klávesou Escape. Po zrušení vrací fokus k ovládacímu prvku, ze kterého byl otevřený.

## v0.23.0

- V hlavním i moderním přehledu lze mezi záložkami grafů a statistik přecházet šipkami. Záložku otevře Enter nebo mezerník. Na telefonu mají záložky větší dotykovou plochu.

## v0.22.0

- Rozbalený **Stav dat** ukazuje u stanic se Sheets typický odstup mezi nedávnými záznamy a nejdelší mezeru v zobrazeném výřezu.

## v0.21.26

- Analytika může využít uloženou plnou historii i po otevření z jiného přehledu. Použije ji při shodě s právě ověřenými měřeními a plný export znovu zkontroluje.

## v0.21.25

- Analytika při rychlém návratu na stanici se Sheets může hned zobrazit nedávno uloženou plnou historii. Označí ji jako uložená data a zároveň ověří celý export.

## v0.21.24

- Převod dlouhé historie z CSV využívá již rozpoznané datum sousedních měření a napětí upravuje jednou na řádek. Uložené časy, hodnoty i diagnostika validace zůstávají stejné.

## v0.21.23

- Velké exporty historie s několika záznamy mimo pořadí se řadí rychleji. Měření se stejným časem zachovávají pořadí z exportu.

## v0.21.22

- Průzkumník u husté historie připravuje predikci napětí po dávkách, aby web během výpočtu dál reagoval. Vykreslí ji společně s naměřenými hodnotami.

## v0.21.21

- Graf napětí v Průzkumníku rychleji připravuje predikci z dlouhé historie. Výpočet používá všechna platná měření napětí z posledních tří dnů, která spadají do zvoleného rozsahu.

## v0.21.20

- Při otevření dlouhého období v Průzkumníku se graf a statistiky připravují v dávkách. Stav přípravy je vidět u grafu a mezitím lze změnit období nebo veličinu.

## v0.21.19

- Po uvolnění posuvníku u velmi dlouhých výřezů zůstává web během přípravy grafu ovladatelný. Graf a přesné statistiky se zobrazí společně.

## v0.21.18

- Průzkumník zpracuje dlouhý výřez rychleji. Výběr bodů grafu a statistiky sdílejí jeden průchod původními měřeními.

## v0.21.17

- Posuvník Průzkumníku u dlouhých výřezů reaguje okamžitě. Po uvolnění vykreslí graf a spočítá statistiky ze všech platných měření ve výřezu.

## v0.21.16

- Průzkumník při výpočtu statistik dlouhé historie potřebuje méně dočasné paměti. Minima, maxima a průměry dál vycházejí ze všech platných měření ve vybraném úseku.

## v0.21.15

- Stanice se zdrojem Google Sheets zobrazují data bez stahování knihovny MQTT. U živého zdroje se knihovna načte při prvním připojení.

## v0.21.14

- Měření se mohou zobrazit už během načítání knihovny grafů. Při nedostupnosti knihovny se u grafů zobrazí stav načítání nebo chyba.

## v0.21.13

- Pohyb ukazatele po grafu nevyvolává dvojí překreslení zaměřovací čáry a detailu měření.

## v0.21.12

- Průzkumník přeskočí překreslení srážek, když se denní maxima nezměnila. Počet měření se dál aktualizuje.

## v0.21.11

- Průzkumník rychleji připraví denní hodnoty srážek z dlouhé historie. Graf i statistiky dál zahrnují všechny dny s měřením.

## v0.21.10

- Grafy Porovnat dny a Přehled vznikají až při otevření záložky. Moderní přehled 2 při přímém otevření nevytváří žádný graf.

## v0.21.9

- Graf Průzkumníka se vytvoří až při prvním otevření. Po dokončení stahování historie se připraví pouze tehdy, když je Průzkumník vidět.

## v0.21.8

- Měsíční a roční grafy vznikají při prvním otevření své záložky. Prohlížeč při startu připravuje méně grafů.

## v0.21.7

- Predikce napětí v záložce Srážky & Baterie zohledňuje všechna platná měření od hranice posledních tří dnů. Graf nadále zobrazuje nejvýše 500 naměřených bodů.
- Rychlejší příprava grafu napětí u dlouhé historie z Google Sheets.

## v0.21.6

- Grafy srážek a napětí se vytvářejí při otevření záložky Srážky & Baterie. Web při startu připravuje méně grafů.

## v0.21.5

- Graf posledních 24 hodin se vytvoří až při prvním zobrazení. Na menších displejích má vyhrazenou plochu už před načtením grafu.

## v0.21.4

- Horní lišta stahuje pro ostatní meteostanice krátký výřez z Google Sheets. Při chybě může použít původní export.

## v0.21.3

- Při rychlém návratu na stanici se zdrojem Google Sheets se mohou hned zobrazit poslední uložená měření. Přehled je označí, dokud znovu neověří zdroj.

## v0.21.2

- Rychlejší řazení dní při změně veličiny nebo období u dlouhé historie.

## v0.21.1

- Přehled zachovává skryté a zobrazené křivky při změně veličiny nebo období v rámci jedné stanice.

## v0.21.0

- Dlouhá tabulka v přehledu teploty, vlhkosti a tlaku zobrazuje 50 dní na stránku. Starší i novější souhrny lze procházet tlačítky a graf dál zahrnuje celé období.

## v0.20.9

- Rychlejší první výpočet hodinového porovnání u hustých dat. Každé měření včetně duplicit se dál započítává do statistik.

## v0.20.8

- Přehled teploty, vlhkosti a tlaku přeskočí překreslení grafu, když se vykreslené hodnoty nezměnily. Tabulka dál zobrazuje aktuální počty měření.

## v0.20.7

- Přehled znovu nevytváří tabulku, pokud se její obsah nezměnil.
- Rychlejší formátování počtů měření při zachování českého zápisu čísel.

## v0.20.6

- Rychlejší přepínání přehledu teploty, vlhkosti a tlaku u velké historie.
- Přesné denní souhrny bez pomocných polí všech hodnot; zachované počty, extrémy i časové hranice.

## v0.20.5

- Rychlejší první výpočet ročních statistik u rozsáhlé historie.
- Zachované přesné výsledky a původní hranice časového okna srážkového čítače.

## v0.20.4

- Velké neuspořádané CSV historie se řadí po dávkách, aby stránka mohla mezi nimi reagovat na ovládání.
- Zachované pořadí měření se shodným časem; přepnutí stanice přeruší rozpracované řazení.

## v0.20.3

- Statistiky velkých CSV historií se připravují po dávkách, aby mohla stránka během výpočtu reagovat.
- Nová historie a přesné statistiky se zobrazí společně až po dokončení; změna stanice rozpracovanou přípravu zruší.
- Diagnostika obnovy samostatně ukazuje dobu přípravy statistik.

## v0.20.2

- Rychlejší příprava časového výřezu grafu z velké historie, zejména při opakovaných časových značkách.
- Zachované původní pořadí měření, extrémy, chybějící hodnoty a přesné statistiky.

## v0.20.1

- Velké 24hodinové grafy se připravují po dávkách, aby prohlížeč mohl mezi nimi reagovat na ovládání.
- Rozpracovaný graf se při změně stanice nebo dat zahodí; původní hodnoty, extrémy a mezery zůstávají zachované.

## v0.20.0

- Nová samostatná karta Moderní přehled 2: velká teplota, vlhkost, tlak a napětí baterie bez tabulek a grafů.
- Výběr stanice, čas záznamu a důležitá upozornění zůstávají přímo v přehledu. Podrobnosti jsou dostupné v původních kartách.
- Mobilní navigace zobrazuje čtyři přehledy ve dvou řadách.

## v0.19.1

- Hustý 24hodinový graf vykresluje nejvýše 800 původních vzorků se zachováním minim a maxim teploty, vlhkosti a rosného bodu. Statistiky nadále používají všechna měření.
- Redukce nepřemosťuje chybějící hodnoty ani dlouhé mezery; detail bodu zůstává navázaný na původní společné měření. Rozsah redukce je uvedený v podrobnostech grafu.

## v0.19.0

- V nabídce ⚙ je nové Nastavení meteostanice pro každou ze tří stanic.
- Interval měření lze připravit jako samostatný lokální koncept a stáhnout JSON. Koncept zatím neovládá ESP; vzdálené API a firmware čekají na propojení.
- Nedostupné údaje o zařízení jsou označeny jako nepotvrzené, interval obnovování webu zůstává zachovaný.

## v0.18.13

- Graf posledních 24 hodin nyní zobrazuje skutečné časové rozestupy měření v hlavním i moderním přehledu.
- Detail bodu obsahuje datum, sekundy a UTC posun podle času uloženého v aplikaci.
- Chybějící hodnoty a mezery delší než tři hodiny se nespojují čárou; osamocená měření mají viditelný bod. Vysvětlení je pod ikonou informací, původní měření a přesné statistiky zůstávají zachovány.

## v0.18.12

- Graf posledních 24 hodin se při obnově připravuje až po zobrazení na obrazovce. Skrytý graf nezdržuje aktualizaci aktuálních hodnot a statistik.
- Po přepnutí stanice, změně dat nebo návratu ze skryté stránky se zobrazí aktuální měření; všechny původní body a přesné statistiky zůstávají zachované.
- Prohlížeče bez podpory sledování viditelnosti používají původní okamžité vykreslení.

## v0.18.11

- Mobilní hlavička a navigace mají větší dotykové plochy; akce dat jsou v jedné zarovnané řadě.
- Slunce, Měsíc a ostatní stanice jsou na mobilu pod rozbalením. Stanice mají vlastní posuvné karty a astronomické detaily přehledný spodní panel.
- Na šířku se hlavička odroluje s obsahem. Opravené je i zalamování moderního přehledu mezi 651 a 767 px; desktopové rozložení zůstává zachované.

## v0.18.10

- Graf posledních 24 hodin vybírá u historie Google Sheets přímo potřebný úsek a řadí číselné časy bez kopírování celé historie.
- Zachované jsou všechny body grafu, původní hodnoty, pořadí měření se shodným časem i přesné statistiky.

## v0.18.9

- Stav dat je nyní kompaktní rozbalovací řádek. Přesné časy přenosu, rozsah historie a diagnostika se zobrazí až po kliknutí na šipku.
- Chyba přenosu a upozornění na budoucí čas záznamu zůstávají viditelné i při zavřeném panelu. Nepoužívané zdroje dat se nezobrazují.
- Nad počasím zůstávají tlačítka Obnovit, načtení celé historie a Nastavení; ovládání je přizpůsobené dotyku.

## v0.18.8

- Řazení CSV historie porovnává přímo číselné časové značky, takže zejména neuspořádané exporty vyžadují méně práce při načtení.
- Zachované jsou přesné časy, všechny původní hodnoty a pořadí měření se shodným časem. Nejsou potřeba další požadavky ani nová kopie historie.

## v0.18.7

- Velké exporty aktivní stanice z Google Sheets nově po dávkách také filtrují, ověřují a převádějí měření. Stránka mezi dávkami může reagovat na ovládání; závěrečné řazení zatím zůstává souvislé.
- Původní historie a diagnostika zůstávají dostupné až do dokončení. Přepnutí stanice zruší i rozpracovanou validaci; zachované jsou hodnoty, odvozování roku, počty odmítnutí a pořadí shodných časů.

## v0.18.6

- Čtení polí velkých CSV exportů aktivní stanice z Google Sheets probíhá po krátkých dávkách. Mezi nimi lze dál ovládat stránku; validace a řazení zatím zůstávají souvislé.
- Přepnutí stanice rozpracované čtení zruší. Původní historie zůstává dostupná až do úplného ověření nového exportu; hodnoty, limity i diagnostické počty se nemění.

## v0.18.5

- Hodinová heatmapa připravuje teplotu a vlhkost po jednotlivých zobrazených dnech, takže hustá historie vyžaduje méně opakovaných výpočtů data a hodiny.
- Hodinové průměry, počty a extrémy zůstávají stejné, včetně duplicit, částečných dnů a přechodů mezi letním a zimním časem. Další stahování dat není potřeba.

## v0.18.4

- Vyhlazování teploty a tlaku v analytických grafech připravuje body v jednom průchodu a uchovává jen omezený výběr pro graf. U dlouhé historie odpadá velké dočasné pole.
- Pětiměřicí průměry, vybrané extrémy, mezery i původní statistiky zůstávají stejné; nevznikají další síťové požadavky.

## v0.18.3

- Noční změna napětí v analytických grafech se počítá jen z příslušného časového úseku. Dlouhá historie tak zbytečně nezdržuje otevření bateriového grafu.
- Původní hodnoty, duplicity, pravidla pro mezery a chybějící napětí i označení neúplného nočního pozorování zůstávají zachované.

## v0.18.2

- Velké porovnání stanic z Google Sheets se společným výřezem se připravuje po dávkách. Během párování zůstávají ostatní grafy použitelné.
- Změna historie, cache jiné stanice nebo odchod z analytiky zruší zastaralý výpočet. Výsledek a export PNG jsou dostupné až po úplném dokončení; pravidla párování a hodnoty zůstávají zachované.

## v0.18.1

- Příprava velkých analytických grafů z Google Sheets se společným časovým výřezem probíhá po krátkých dávkách, aby během výpočtu šlo dál ovládat stránku.
- Změna období, stanice nebo odchod z analytiky zruší rozpracovanou přípravu. Během čekání se starý graf nevydává za nový a export je dostupný až po dokončení.

## v0.18.0

- Diagnostika pod ⓘ nově ukazuje obsloužené MQTT zprávy, uložená měření a počty odmítnutí podle důvodu, bez ukládání obsahu zpráv.
- Přehled MQTT se průběžně aktualizuje a zůstává otevřený při příchodu měření. Opětovné připojení zachová čítače, přepnutí stanice je vyčistí; chyby aplikace jsou oddělené od neplatného vstupu.

## v0.17.0

- Pod ⓘ u načtené historie je nyní doba poslední obnovy rozdělená na přenos CSV, rozbor dat a přípravu přehledu, včetně počtu pokusů a celkového času.
- U nezměněného exportu je vidět, které kroky nebyly potřeba. Neúspěšné pokusy mají vlastní časování; dosavadní měření a poslední úspěšná kontrola zůstávají zachovány.

## v0.16.1

- Po obnovení dříve přijatého nezměněného exportu přehled znovu ukáže jeho správný rozbor. Předchozí neúspěšný pokus tak nezůstane zobrazen jako aktuální stav; další parsování není potřeba.

## v0.16.0

- U načtené historie je pod ikonou ⓘ přehled kontroly CSV: přijaté a vyřazené záznamy, důvody vyřazení a dostupnost hodnot jednotlivých senzorů.
- Odmítnutí ukazují jen pořadí záznamu a bezpečný kód důvodu. Neplatný export nepřepíše dosavadní měření; pravidla načítání a statistiky zůstávají zachovány.

## v0.15.0

- Nový přehled stavu dat odděluje čas posledního záznamu, úspěšnou kontrolu Sheets a přijetí zprávy MQTT. Při chybě obnovy zůstává viditelný poslední úspěch i načtená historie.
- Je zřetelné, zda se zobrazuje částečná historie, celý export nebo živé zprávy. Stáří se obnovuje bez dalších síťových požadavků; budoucí čas je označený.

## v0.14.0

- V moderním přehledu lze přes „Upravit karty“ vybrat senzorové karty zvlášť pro každou stanici. Volba se uloží v prohlížeči; všechny karty lze jedním tlačítkem obnovit.
- Původní přehled nadále ukazuje všechny karty. Skrytí karty nemění měření, statistiky ani dostupnost grafů a nápovědy.

## v0.13.1

- Nápověda ⓘ se myší otevře až po 1,5 sekundy nad ikonou. Krátké přejetí ji nespustí a po odjetí se čekání zruší. Klepnutí, kliknutí a klávesnice otevírají nápovědu okamžitě.

## v0.13.0

- Vysvětlení a podklady jsou dostupné pod nenápadnou ikonou ⓘ místo samostatných tlačítek a rozbalovacích polí. Sjednoceno v obou přehledech, analytických grafech, vlhkostních metrikách, porovnání, analýze baterie, ročních statistikách i nastavení zdroje.
- Nápověda se zobrazí při najetí myší a po odjetí zmizí. Na telefonu ji lze otevřít klepnutím a zavřít dalším klepnutím nebo klepnutím mimo. Funguje také klávesnice a Escape; dlouhé podklady lze posouvat.

## v0.12.0

- Nová stránka „Moderní přehled“ nabízí vzdušnější design s výraznou teplotou, novými kartami a responzivním rozložením ve světlém i tmavém režimu.
- Nahoře lze přepínat mezi původním přehledem, moderním přehledem a analytickými grafy. Oba přehledy sdílejí stanici, data i všechny původní funkce bez opakovaného načítání.

## v0.11.4

- Prohlížeč ověřuje integritu externích grafových a MQTT knihoven. Jejich verze ani vzhled grafů se nemění.
- Lokální náhled má omezenější přístup; publikování používá pevné revize GitHub Actions.

## v0.11.3

- Načítání má průběžné velikostní limity a ochranu před neúměrně složitým CSV. Odmítnutá odpověď nepřepíše platnou historii.
- MQTT odmítá prázdné/neplatné zprávy a při nadměrném provozu bezpečně zastaví příjem. Na HTTPS používá šifrované WebSocket spojení na každém portu.

## v0.11.2

- Poškozené nebo blokované úložiště prohlížeče už nezastaví aplikaci. Předvolby lze používat i jen pro aktuální relaci.
- Import konfigurace ověřuje stanici, typy a rozsahy před změnou dat; nepodporované položky se neukládají ani nelogují.

## v0.11.1

- Vysvětlující popisky a podrobné statistiky všech devíti analytických grafů jsou schované pod rozbalovací šipkou „Podrobnosti grafu“. Text lze otevřít kliknutím, dotykem i klávesnicí.

## v0.11.0

- Nahoře lze přepínat mezi „Hlavním přehledem“ a samostatnou stránkou „Analytické grafy“ s devíti grafy. Karty přehledu a jeho původní záložky zůstávají na hlavní stránce.
- Analytiku lze otevřít přímo odkazem s `#analytika`; funguje také Zpět/Vpřed v prohlížeči. Návrat zachová vybranou záložku přehledu a již načtenou historii.
- Horní přepínač funguje na mobilu i klávesnicí. Při změně stanice se staré analytické grafy skryjí, po odchodu z analytiky se uvolní.

## v0.10.0

- Nová záložka „Analytické grafy“ nabízí devět karet: teplotu s denními extrémy, RH/rosný bod, tlak, srážkový čítač, společný graf T/V, změnu napětí, XY závislost T/V, porovnání tří stanic a hodinovou heatmapu T/RH.
- Společný výběr období 24 h až celá historie, vlastní datum, synchronizovaný časový výřez a kurzor, zoom/posun, interaktivní legendy, rozšíření na celou šířku a PNG export. Rozložení má tři sloupce na desktopu, dva na tabletu a jeden na telefonu.
- Statistiky a korelace vycházejí ze všech původních dat; grafické body mají zachované extrémy. Heatmapa má detail buňky a stránkování. Rychlost změny napětí uvádí mV/h bez odhadů proudu či kapacity; srážky přiznávají neověřený význam čítače.
- Grafy se vytvářejí až při zobrazení a po odchodu se uvolní. Historie ostatních stanic se načítá samostatně až pro porovnání, sdílí omezenou cache a při chybě obnovy zřetelně označí poslední dostupná data.

## v0.9.0

- Nejvyšší a nejnižší teplota v kartě Statistika mají podklady s původním měřením, přesnou hodnotou a časem s UTC offsetem. Zobrazují počty platných a vynechaných teplot i přesných shod extrému.
- Panel rozlišuje částečnou a celou načtenou historii, vysvětluje výběr při shodě a ukazuje původní doprovodná měření. Po změně dat či stanice se staré podklady zavřou.
- Otevření funguje klávesnicí i na mobilu, využívá stávající souhrny a nepřidává stahování ani grafy.

## v0.8.0

- U hodinových průměrů v Porovnání dnů lze otevřít původní teplotu, vlhkost či tlak kliknutím na bod grafu nebo výběrem dne a hodiny. Výpis uvádí součet, počet, nezaokrouhlený průměr a důvody vynechání hodnot.
- Tabulka zachovává nuly, duplicity a časy s UTC offsetem včetně opakované hodiny při změně času. Zobrazuje nejvýše 50 záznamů na stránce, bez dalšího stahování.
- Ovládání funguje klávesnicí i na mobilu. Při změně dat, stanice nebo porovnání se neplatný výpis zavře; dosavadní grafy a statistiky používají stejná úplná měření.

## v0.7.0

- Analýza teploty a napětí nabízí původní záznamy vlivného dne po 50 řádcích. Zobrazuje časy s UTC offsetem, hodnoty bez zaokrouhlení a důvody vynechání neplatných párů.
- Výpis odpovídá vybranému rozsahu analýzy, zachovává nuly i duplicitní časy a uvádí podklady a vzorce výpočtu. Po změně dat, stanice či rozsahu se starý výpis zavře.
- Tabulka se načítá až po rozbalení, funguje na mobilu i s klávesnicí a nepřidává síťové požadavky ani grafy.

## v0.6.0

- Analýza „Teplota × napětí“ nově ukazuje, jak se korelace a sklon změní po vynechání jednotlivých dnů. Uvádí rozsah výsledků, vlivné dny, počty párů a výslovně nedostupné výpočty.
- Vlivný den lze otevřít v průzkumníku bez nového stahování. Výpočet zachovává všechna měření; vysvětluje minimální podklady, použitou zónu a omezení interpretace.

## v0.5.0

- Průzkumník má rozbalovací „Rozklad změny relativní vlhkosti“ pro krajní měření vybraného úseku. Ukazuje vstupní T/RH a časy, teplotní faktor, faktor parního tlaku a kontrolní RH při nezměněném parním tlaku.
- Rozklad reaguje na posuvník, používá původní měření a rozlišuje chybějící vstupy, RH=0, shodné časy a formální překročení nasycení. Vysvětluje omezení výpočtu a neověřenou platnost kalibrace či umístění mezi body.

## v0.4.0

- Nová záložka „Teplota × napětí“ porovnává původní páry ve společném časovém a XY grafu. Ukazuje počty párů, různých časů a dnů, popisnou korelaci a lineární sklon; bez odhadů kapacity či stavu nabití baterie.
- Absolutní vlhkost a VPD vzduchu jsou dostupné v přehledu i průzkumníku. Vzorce, jednotky, platný obor a původ vypočtených hodnot jsou popsané na stránce.
- Nastavení systému pro omezení pohybu nyní vypíná animace grafů, CSS a plynulé posouvání, včetně změny preference za běhu.
- Dokončení načítání historie obnoví pouze právě otevřenou záložku; analytika správně rozlišuje částečnou a celou načtenou historii.

## v0.3.1

- Roční statistiky sdílejí měsíční souhrny a uchovávají výpočty pro právě načtenou historii. Opakované otevření i přepínání roků je rychlejší, průměry a rekordy stále vycházejí ze všech původních měření.
- Volba roku se po změně stanice nebo odstranění dat vrací na dostupné roky; prázdná historie nezachovává starý filtr.
- Srážkové popisky rozlišují maximum čítače, přírůstek jednoho záznamu a rozdíl čítače v okně do 24 hodin. Bez potvrzeného intervalu a resetů je nevydávají za hodinové či 24hodinové úhrny; číselné výsledky se nemění.

## v0.3.0

- Porovnání dnů má rychlejší hodinové výpočty z úplných původních měření a omezenou cache posledních osmi použitých dnů.
- Nový rozbalovací přehled „Podklady hodinových průměrů“ ukazuje počty záznamů, různých časů, číselných hodnot a hodin s daty, časový rozsah i nejdelší rozestup mezi záznamy.
- Tooltipy hodinových průměrů uvádějí počet hodnot a různých časů. Chybějící hodiny se nepřemosťují čarou.
- Přehled rozlišuje 23/25hodinové dny i půlhodinový posun času; počty hodin nejsou vydávány za procento dostupnosti senzoru.

## v0.2.2

- Přehled, denní karty a denní i měsíční grafy sdílejí vypočtené souhrny. Opakované vykreslení rozsáhlé historie je rychlejší; statistiky stále používají všechna původní měření.
- Souhrny se přepočítají po změně dat, opravě historie, MQTT zprávě, změně stanice i místního dne.
- Skrytá karta neprovádí periodické dotazy na Sheets, UV a přehled ostatních stanic. Po návratu doplní jen potřebné zdroje bez duplicit a bez nového MQTT spojení; ruční obnova zůstává dostupná.

## v0.2.1

- Porovnání dnů a tlačítka „Dnes“ používají stejné místní datum jako zobrazené časy; měření kolem půlnoci se nezařazují do sousedního UTC dne.
- Výběr jednoho dne i vlastního rozsahu zahrnuje celý kalendářní den při přechodu na letní a zimní čas. Rychlá nabídka dnů se při změně času neopakuje ani nepřeskakuje.
- Dnešní statistiky nezahrnují záznamy ze sousedního dne; chybějící hodnoty nezůstávají z předchozího dne. UV cache se řídí místním datem.
- Porovnání vysvětluje použitou zónu prohlížeče a průměrování opakované hodiny.

## v0.2.0

- Průzkumník nově porovnává původní krajní měření zvoleného úseku: počáteční a koncovou hodnotu, rozdíl a uplynulý čas pro teplotu, vlhkost, tlak a napětí. Úsek se vybírá posuvníkem.
- Chybějící krajní hodnoty zůstávají označené jako nedostupné; rozdíl vlhkosti je uveden v procentních bodech a časy včetně UTC offsetu.
- Rychlejší hledání hodnot v panelu „Dříve touto dobou“ i při rozsáhlé historii, se zachováním původní tolerance a výběru měření.
- Opakovaná obnova nepřepisuje nezměněné texty společných ukazatelů a historických protějšků.

## v0.1.0

- Viditelné číslo verze v hlavičce webu s odkazem na tento přehled změn.
- Rychlejší historické grafy: aktualizace pouze otevřené záložky, cache rozsahu a méně vykreslovaných bodů při zachování extrémů.
- Statistiky, posuvník historie a regrese napětí používají úplná měření.
- Stejný rychlý CSV export se znovu nezpracovává; obnova celé historie zachytí i opravy starších měření.
- Spolehlivější přepínání stanic, rušení zastaralých požadavků a správa MQTT připojení.
- Opravy CSV, víceřádkových poznámek, validace data a času a bezpečného zobrazení externího textu.
- Opravy grafů bez napětí, velkých historií, prázdných rozsahů, volby „Vše“ a denních statistik napříč roky.
