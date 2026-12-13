# Meteo_webovky: pokyny pro Codex

1. Začni v [KONTEXT.md](docs/KONTEXT.md). Podle úkolu otevři jen potřebný řádek [mapy kódu a testů](docs/ARCHITECTURE.md).
2. V [roadmapě](docs/NAPADY_A_ROADMAP.md) a [auditu](PROJECT_AUDIT.md#quick-context) dohledávej dotčená ID, důkazy a rizika, ne celou historii. Tvrzení ověř proti kódu na aktuální větvi.
3. Pracuj v izolovaném checkoutu bez zásahu do cizích změn; worktree nevytvářej bez zadání. Aktivní je kořenový `index.html`; starší `Git/MQTT_webovky/index.html` nech beze změny. Produkční `main` až po schválení.

- Zachovej tři stanice, `null` pro chybějící měření, sestupné `store.rows` a líné vykreslování. Po mutaci řádků volej `invalidateDerivedData`. Statistiky/regrese počítej z úplných validních dat, min/max redukci používej jen k vykreslení.
- Ověř cílenou regresi a spusť `node --test tests/*.test.js`; při změně výkonu porovnávej shodné scénáře. U dotčených stabilních ID zapiš stav a důkaz, odliš hypotézu, problém sítě a potvrzenou chybu. Nemazat původní audity.
- Při vydávání změny webu uprav `#appVersion` včetně kotvy a [RELEASE_NOTES.md](RELEASE_NOTES.md): oprava Z, funkce Y, nekompatibilní změna X. Dokumentace ani merge téže verze číslo nemění; verze souboru nepotvrzuje nasazení.
- Nevkládej tajné údaje do zdrojů, konfigurací ani logů. Klientský zámek nastavení není autentizace.
