# Hlavní a vývojový web

| Větev | Publikovaná adresa |
| --- | --- |
| `main` | https://michaltymm.github.io/Meteo_webovky/ |
| `codex-dev` | https://michaltymm.github.io/Meteo_webovky/dev/ |

`codex-dev` je vývojová větev. Do `main` se schválené změny přenášejí pull requestem.
Vývojový web zobrazuje označení a používá vlastní klíče localStorage s prefixem `meteoDev:`.
Oba weby sdílejí GitHub Pages doménu; oddělení nastavení není bezpečnostní izolace původu
ani oddělení datových služeb. Vývojová konfigurace může stále číst stejné veřejné tabulky.

## Jednorázová aktivace

1. V GitHubu musí existovat `codex-dev` s tímto workflow a vývojovou aplikací.
2. Sloučit změnu pro publikování obou verzí do `main`.
3. V **Settings → Pages → Build and deployment → Source** vybrat **GitHub Actions**.
   Nepřepínat zdrojovou větev na `codex-dev` v režimu „Deploy from a branch“.
4. V **Actions → Publish main and development website → Run workflow** vybrat `main`
   a spustit první nasazení. Vyčkat na úspěšný job `deploy`.
5. Pokud prostředí **Settings → Environments → github-pages** omezuje povolené větve,
   musí povolovat `main` i `codex-dev`. Případná ochranná schválení zůstávají v platnosti.

Dokud neproběhne úspěšné nasazení, samotná existence workflow nepotvrzuje dostupnost `/dev/`.
První automatický běh po merge může před změnou Source selhat; po přepnutí použít Run workflow.

### Když build projde, ale deploy odmítne codex-dev

Hláška `Branch "codex-dev" is not allowed to deploy to github-pages due to environment protection rules`
znamená, že prostředí povoluje jiné větve než workflow. Jde o nastavení prostředí, nikoli chybu sestavení.

1. Otevřít **Settings → Environments → github-pages**.
2. V **Deployment branches and tags** přidat větev `codex-dev` mezi povolené; `main` ponechat.
   Pokud je vybráno pouze **Protected branches**, zvolit **Selected branches and tags** a výslovně
   povolit `main` i `codex-dev`. Zachovat další záměrně povolené větve a ostatní ochrany prostředí.
3. V odmítnutém běhu Actions zvolit **Re-run all jobs**. Úspěch znamená zelené `build` i `deploy`.

Publikování pouze z `main` může fungovat i v době, kdy toto pravidlo blokuje automatické aktualizace
vývojové větve. Samotná dostupnost staršího `/dev/` proto nedokazuje úspěch nového nasazení.

## Každodenní práce

- Push změny webu do `codex-dev` publikuje vývojovou verzi.
- Po kontrole vývojové verze otevřít PR `codex-dev` → `main` a zkontrolovat celý diff.
- Push/merge do `main` publikuje stabilní verzi. Obě verze se vždy sestaví společně:
  novým nasazením se tak neztratí obsah druhé adresy.
- Workflow filtruje větve a cesty podle [pages.yml](../.github/workflows/pages.yml); samotná dokumentace nasazení nespouští.
  Pro jiné potřebné nasazení použít Run workflow.
- Pull requesty pouze ověřují sestavení; nenasazují.
- Chybějící větev, soubor nebo neúspěšný test zablokuje nové nasazení.
  Poslední úspěšně publikovaný web zůstává k dispozici.
- Změny workflow/build nástrojů udržovat v obou větvích; do `codex-dev` průběžně slučovat `main`.

## Co se publikuje a jak testovat

[scripts/build-pages.js](../scripts/build-pages.js) kopíruje `index.html`, čtyři explicitně vyjmenované JSON
konfigurace a podpůrné JS/CSS soubory podle obsahu Design Labu dané větve. Zdrojové nástroje, audity, testy a Git metadata se nepublikují.
Při přidání externích CSS/JS nebo obrázků aktualizovat seznam veřejných souborů i testy.
Kořen s příznakem `data-meteo-next="1"` vyžaduje nové veřejné moduly z explicitního seznamu a
`legacy-dashboard.html`; soubory se kopírují pouze pro tu větev, která nový vstup používá.
Každá stránka načítá své JSON soubory relativně; zachovat tento způsob adresování.

Bez npm instalace:

```sh
node --test tests/pages.test.js
node scripts/build-pages.js /cesta/k/main /cesta/k/codex-dev /nova/cesta/k/vystupu
```

Vstupní adresáře musí obsahovat odpovídající veřejné soubory. Výstupní adresář musí být nový.
Workflow potřebuje oprávnění `contents: read`, a pouze pro nasazovací job také
`pages: write` a `id-token: write`. Používá automatický GitHub token, žádný vlastní klíč.
