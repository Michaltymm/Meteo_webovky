# Rychlý kontext

**Co to je:** statický dashboard tří meteostanic. Aplikace běží v prohlížeči; místní Node server jen obsluhuje soubory. Bez instalace npm a kompilace. Zdrojová měření čte z Google Sheets CSV, MQTT je volitelný, UV má vlastní zdroj.

**Kandidát v0.32.5, nenasazen:** nové samostatné rozhraní v `index.html`. Tři ověřené opravy 0.31.1–0.31.3 převzaté na základu `origin/codex-dev` `fce237c`. Započítává jen řádky s uvedeným časem, ne náhradní půlnoc. Hlavní hodnota patří vždy k času posledního měření. Aktuální `/dev/` neplést s kandidátem. [Podklady a omezení](REDESIGN_032.md). Produkční `main` neměnit.

**Start:** z kořene `node server.js` → `http://localhost:8080/`. Bez živé sítě: `node --test tests/*.test.js` (CI používá Node 24). Pro konkrétní změnu nejdřív vyber cílený test v [mapě architektury](ARCHITECTURE.md).

**Při práci s daty:** odděluj poslední měření, stav načítání a pokrytí historie. Nezaměňuj chybějící údaj za nulu ani krátký výřez za úplnou historii. Změny časového kontraktu, přesné dostupnosti a významu srážkových čítačů vyžadují podklady mimo web; samotný test se syntetickými daty je nepotvrzuje.

**Kam dál:**
- Aktuální položky a závislosti podle METEO ID: [roadmapa](NAPADY_A_ROADMAP.md); historické důkazy: [audit](../PROJECT_AUDIT.md).
- Nasazení, adresy a rozdíly větví: [Pages](PAGES.md). Netestuj nasazením.
- Chování grafů a kvalita vstupu: [analytické grafy](ANALYTICKE_GRAFY.md), [stav dat](STAV_DAT.md), [validace CSV](VALIDACE_CSV.md). Čti jen téma úkolu.
