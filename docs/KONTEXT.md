# Rychlý kontext

**Co to je:** statický dashboard tří meteostanic. Aplikace běží v prohlížeči; místní Node server jen obsluhuje soubory. Bez instalace npm a kompilace. Zdrojová měření čte z Google Sheets CSV, MQTT je volitelný, UV má vlastní zdroj.

**Lokální kandidát v0.34.14 k 2. 1. 2027:** odvozen z pracovní větve `277bf6b` (0.34.13). MQTT připojení až po potvrzeném odběru tématu; chybu lze ručně obnovit. 605/605 Node; 0/2→2/2 Chromium. [Důkaz](../TEST_REPORT.md). Nenahráno.

**Lokální kandidát v0.34.13 k 2. 1. 2027:** odvozen z pracovní větve `4527a82` (0.34.12). Neplatný vlastní rozsah analytiky skryje zastaralé statistiky a PNG; reset/synchronizace neobnoví starý rozsah. 604/604 Node; 0/2→2/2 Chromium. [Důkaz](../TEST_REPORT.md). Nenahráno.

**Lokální kandidát v0.34.12 k 2. 1. 2027:** odvozen z pracovní větve `b25dfcf` (0.34.11). Analytické předvolby nepoužívají budoucí značky jako časovou kotvu; vlastní období zachovává zdrojovou historii a varování. 603/603 Node; 0/2→2/2 skutečné Chromium scénáře. [Důkaz](../TEST_REPORT.md). Nenahráno.

**Lokální kandidát v0.34.11 k 2. 1. 2027:** odvozen z pracovní větve `4d47028` (0.34.10). Rychlý výřez končící přesně na inkluzivní hranici období načte plnou historii, aby neztratil další záznamy shodného času. 602/602 Node, 2/2 cílené Chromium. [Důkaz](../TEST_REPORT.md). Nenahráno.

**Lokální kandidát v0.34.10 k 2. 1. 2027:** odvozen z pracovní větve `0782967` (0.34.9). Po změně nabídky veličin automatickou obnovou nebo posunem hodin zůstává klávesnicový fokus na stejném či náhradním výběru; bez změny výpočtů. 602/602 Node, 2/2 cílené Chromium + 19/19 starší. [Důkaz](../TEST_REPORT.md). Nenahráno.

**Lokální kandidát v0.34.9 k 2. 1. 2027:** odvozen z pracovní větve `7aad8958` (0.34.8). Při návratu ke stanici nedokončená obnova vyvolá znovu jeden pokus; úspěšně ověřená cache zůstane bez dotazu. 602/602 Node, 2/2 cílené Chromium + 17/17 starší. [Důkaz](../TEST_REPORT.md). Nenahráno.

**Lokální kandidát v0.34.8 k 2. 1. 2027:** odvozen z pracovní větve `1ef3a69c` (0.34.7). Při částečném měření přejde tlačítko grafu na poslední den s hodnotou zvolené veličiny. [Důkaz](../TEST_REPORT.md). Nenahráno.

**Lokální kandidát v0.34.7 k 1. 1. 2027:** odvozen z pracovní větve `1320af8b` (0.34.6). Návrat na stanici po selhání obnovy znovu ověří zdroj i během TTL, zdravou cache ponechá. 599/599 Node, 2/2 cílené Chromium + 13/13 starší. [Důkaz](../TEST_REPORT.md). Nenahráno.

**Lokální kandidát v0.34.6 k 1. 1. 2027:** odvozen z pracovní větve `42fcf949` (0.34.5). Při výpadku souboru konfigurace je možné použít ověřený uložený zdroj téže stanice s viditelným varováním. 598/598 Node, 2/2 cílené Chromium + 11/11 starší. [Důkaz](../TEST_REPORT.md). Nenahráno.

**Lokální kandidát v0.34.5 k 1. 1. 2027:** odvozen z pracovní větve `21dc5dbc` (0.34.4). Fokus klávesnice se při skrytí stránkovacího tlačítka přesune na CSV nebo nadpis tabulky. 594/594 Node, 2/2 cílené Chromium + 9/9 starší. [Důkaz](../TEST_REPORT.md). Nenahráno.

**Lokální kandidát v0.34.4 k 1. 1. 2027:** odvozen z pracovní větve `01673c69` (0.34.3). Datumová políčka po návratu z jiného období odpovídají výběru grafu a CSV. 594/594 Node, 2/2 cílené Chromium + 7/7 starší. [Důkaz](../TEST_REPORT.md). Nenahráno.

**Lokální kandidát v0.34.3 k 1. 1. 2027:** odvozen z pracovní větve `e525cf4` (0.34.2). Zmeškaná kontrola po návratu z pozadí proběhne ihned, bez redundantních dotazů. 594/594 Node a 2/2 cílené Chromium + 5/5 příjmy. [Důkaz](../TEST_REPORT.md). Nenahráno.

**Nový lokální kandidát [v0.34.2](../RELEASE_NOTES.md#v0342) k 1. 1. 2027:** odvozen ze vzdáleného `codex-dev` `a70e90a` (0.34.1). Oprava zachovává skutečný čas prvního stažení budoucích měření, která se zpřístupní až při posunu hodin. Prošlo 594/594 Node, 7/7 Pages a Chromium (390/1366 px) v reprodukovaném scénáři před/po. Lokální výstup, nenahraný na GitHub. [Podrobnosti](../TEST_REPORT.md).

**Lokální kandidát [v0.34.1](../RELEASE_NOTES.md#v0341)** vychází z `749daca` (web 0.32.5). Vedle výběru stanice je čas a stáří příjmu nového měření ve webové relaci; pro Sheets nejde o čas zápisu na serveru. U tabulky přibyl export načtených měření vybrané stanice a období do CSV. Na `7f188e8` prošlo [587/587 testů Node](../TEST_REPORT.md). Kandidát opravuje přechod mezi přehledy, čas, zacházení s uloženými zprávami MQTT, klávesnici a práci s velkou historií. [Stav ověření a otevřené body](../PROJECT_AUDIT.md) navazují na [audit z 22. 12.](../PROJECT_AUDIT.md#audit-meteowebu-2026-12-22--ovládání-a-nové-nálezy). Tehdy ověřená verze /dev byla 0.32.5. Kandidát zůstává lokální. Produkční `main` neměnit.

**Stav k 30. 12. 2026.** Při výpadku CSV přehled zachová poslední hodnoty bez označení „Aktuální“ (`e5f287e`) a při změně období neopakuje neúspěšné stahování historie (`2dd772f`). Na kódu `2dd772f` prošlo 583/583 testů Node, 7/7 kontrol Pages a cílená kontrola opakovaných požadavků v Chromiu na 390 a 1366 px. [Výsledky podle revize](../TEST_REPORT.md) uvádějí také kontrolu místního sestavení před změnou čísla verze.

**Start:** z kořene `node server.js` → `http://localhost:8080/`. Bez živé sítě: `node --test tests/*.test.js` (CI používá Node 24). Pro konkrétní změnu nejdřív vyber cílený test v [mapě architektury](ARCHITECTURE.md).

**Při práci s daty:** odděluj poslední měření, stav načítání a pokrytí historie. Nezaměňuj chybějící údaj za nulu ani krátký výřez za úplnou historii. Změny časového kontraktu, přesné dostupnosti a významu srážkových čítačů vyžadují podklady mimo web; samotný test se syntetickými daty je nepotvrzuje.

**Kam dál:**
- Aktuální položky a závislosti podle METEO ID: [roadmapa](NAPADY_A_ROADMAP.md); historické důkazy: [audit](../PROJECT_AUDIT.md).
- Nasazení, adresy a rozdíly větví: [Pages](PAGES.md). Netestuj nasazením.
- Chování grafů a kvalita vstupu: [analytické grafy](ANALYTICKE_GRAFY.md), [stav dat](STAV_DAT.md), [validace CSV](VALIDACE_CSV.md). Čti jen téma úkolu.
