# Rychlý kontext

**Co to je:** statický dashboard tří meteostanic. Aplikace běží v prohlížeči; místní Node server jen obsluhuje soubory. Bez instalace npm a kompilace. Zdrojová měření čte z Google Sheets CSV, MQTT je volitelný, UV má vlastní zdroj.

**Výchozí stav (ověřeno 13. 12. 2026):** `codex-dev` na `0f1b369` obsahuje v0.30.3 (celý název období v mobilní galerii Design Lab). Produkční `main` je samostatná větev: její obsah nenahrazuj vývojovou verzí bez schválení. Číslo v HTML ani záznam v [přehledu verzí](../RELEASE_NOTES.md) neprokazují nasazení.

**Start:** z kořene `node server.js` → `http://localhost:8080/`. Bez živé sítě: `node --test tests/*.test.js` (CI používá Node 24). Pro konkrétní změnu nejdřív vyber cílený test v [mapě architektury](ARCHITECTURE.md).

**Při práci s daty:** odděluj poslední měření, stav načítání a pokrytí historie. Nezaměňuj chybějící údaj za nulu ani krátký výřez za úplnou historii. Změny časového kontraktu, přesné dostupnosti a významu srážkových čítačů vyžadují podklady mimo web; samotný test se syntetickými daty je nepotvrzuje.

**Kam dál:**
- Aktuální položky a závislosti podle METEO ID: [roadmapa](NAPADY_A_ROADMAP.md); historické důkazy: [audit](../PROJECT_AUDIT.md).
- Nasazení, adresy a rozdíly větví: [Pages](PAGES.md). Netestuj nasazením.
- Chování grafů a kvalita vstupu: [analytické grafy](ANALYTICKE_GRAFY.md), [stav dat](STAV_DAT.md), [validace CSV](VALIDACE_CSV.md). Čti jen téma úkolu.
