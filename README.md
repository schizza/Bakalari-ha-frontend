# Bakaláři Cards

Lovelace karty pro Home Assistant, které ukážou školu vašich dětí na jednom místě.
Rozvrh, známky, úkoly, zprávy, absence a přehled dítěte v jednom balíčku, který stačí nainstalovat přes HACS.

[![CI](https://github.com/schizza/bakalari-ha-frontend/actions/workflows/ci.yml/badge.svg)](https://github.com/schizza/bakalari-ha-frontend/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/schizza/bakalari-ha-frontend)](https://github.com/schizza/bakalari-ha-frontend/releases)
[![HACS Custom](https://img.shields.io/badge/HACS-Custom-41BDF5.svg)](https://hacs.xyz/)
[![Release Drafter (dev)](https://github.com/schizza/Bakalari-ha-frontend/actions/workflows/release-drafter-dev.yml/badge.svg)](https://github.com/schizza/Bakalari-ha-frontend/actions/workflows/release-drafter-dev.yml)
[![Release assets](https://github.com/schizza/Bakalari-ha-frontend/actions/workflows/release_assets.yml/badge.svg)](https://github.com/schizza/Bakalari-ha-frontend/actions/workflows/release_assets.yml)
[![Downloads (total)](https://img.shields.io/github/downloads/schizza/bakalari-ha-frontend/total)](https://github.com/schizza/bakalari-ha-frontend/releases)
[![Downloads (latest)](https://img.shields.io/github/downloads/schizza/bakalari-ha-frontend/latest/total)](https://github.com/schizza/bakalari-ha-frontend/releases)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/hero-dark.png">
  <img alt="Karty Přehled dítěte, Úkoly a Zprávy" src="docs/hero-light.png">
</picture>

Karty čtou data ze senzorů integrace [Bakaláři for Home Assistant](https://github.com/schizza/bakalari-ha).
Každá karta má vizuální editor, takže ji lze nastavit bez psaní YAML.
Všechny karty respektují tmavý i světlý motiv a vejdou se jak na mobil, tak na velkou obrazovku.

## ☕ Podpořte vývoj

[![GitHub Sponsors](https://img.shields.io/badge/GitHub-Sponsors-ea4aaa?logo=githubsponsors&logoColor=white)](https://github.com/sponsors/schizza)
[![Ko-fi](https://img.shields.io/badge/Ko--fi-schizza-ff5e5b?logo=kofi&logoColor=white)](https://ko-fi.com/schizza)
[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-schizza-ffdd00?logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/schizza)

Karty jsou zdarma a zůstanou.
Vznikají ale po večerech, když děti spí a Bakaláři zrovna nevrací chybu 500.
Pokud vám ušetřily aspoň jedno „a kdy je ta písemka?!", pošlete pár šušňů na kafe.
Bakaláři vám to nepřipomenou, já ano. :)

## Obsah

- [Co je v balíčku](#co-je-v-balíčku)
- [Galerie karet](#galerie-karet)
- [Jak karty rozložit na plochu](#jak-karty-rozložit-na-plochu)
- [Instalace přes HACS](#instalace-přes-hacs)
- [Přidání karty na dashboard](#přidání-karty-na-dashboard)
- [Nastavení jednotlivých karet](#nastavení-jednotlivých-karet)

## Co je v balíčku

| Karta | Typ | Co ukazuje | Integrace |
| --- | --- | --- | --- |
| Přehled dítěte | `custom:bakalari-overview-card` | Dlaždice s úkoly, nepřečtenými zprávami, nepodepsanými známkami a absencí, dnešní rozvrh, nejbližší úkoly a poslední známku | 1.9.0+ |
| Úkoly | `custom:bakalari-homeworks-card` | Domácí úkoly seskupené podle termínu nebo předmětu, s odškrtáváním přes seznam úkolů | 1.9.0+ |
| Rozvrh | `custom:bakalari-timetable-card` | Týdenní rozvrh se změnami, suplováním, odpadlými hodinami a volitelně s kroužky | 1.0.0+ |
| Známky | `custom:bakalari-grades-all` | Všechny známky po předmětech s průměry, poslední známky, podepisování | 1.0.0+ |
| Poslední známka | `custom:bakalari-grades-last` | Naposledy přijatá známka jako malá karta | 1.0.0+ |
| Zprávy | `custom:bakalari-messages-card` | Zprávy z Komensu nebo nástěnky s vyhledáváním a podepisováním | 1.0.0+ |
| Absence | `custom:bakalari-absence-card` | Procento zameškaných hodin proti hranici školy, počty po typech, předměty a dny | 1.8.0+ |

## Galerie karet

Všechny náhledy jsou z jednoho demo dashboardu, vlevo tmavý motiv, vpravo světlý.

### Přehled dítěte

Jedna karta na dítě, která odpoví na ranní otázku „co dnes?".
Červená dlaždice znamená úkol po termínu, oranžová úkol na dnes nebo absenci blízko hranice.

| Tmavý motiv | Světlý motiv |
| --- | --- |
| ![Přehled dítěte, tmavý motiv](docs/prehled-dark.png) | ![Přehled dítěte, světlý motiv](docs/prehled-light.png) |

### Úkoly

Úkoly po termínu a na dnes jsou zvýrazněné, hotové jsou přeškrtnuté.
Odškrtnutí z karty se propíše zpět do seznamu úkolů integrace.

| Tmavý motiv | Světlý motiv |
| --- | --- |
| ![Úkoly, tmavý motiv](docs/ukoly-dark.png) | ![Úkoly, světlý motiv](docs/ukoly-light.png) |

### Rozvrh

Plný režim ukazuje časy hodin, kompaktní režim se vejde i vedle dalších karet.
Dnešní den je podbarvený, odpadlé hodiny jsou popsané a kroužky z vlastního senzoru se zobrazí modře.

![Rozvrh v plném režimu, světlý motiv](docs/rozvrh-light.png)

![Rozvrh v kompaktním režimu s kroužky, tmavý motiv](docs/rozvrh-kompakt-dark.png)

Prázdniny a svátky karta označí štítkem přes celý den, tady týden s vánočními prázdninami a legendou časů.

![Rozvrh s prázdninami a legendou, světlý motiv](docs/rozvrh-prazdniny-light.png)

Na mobilu se hodí prohodit osy (`invert_cols: true`): dny jsou ve sloupcích a hodiny v řádcích, celý týden se vejde na šířku telefonu.

| Tmavý motiv | Světlý motiv |
| --- | --- |
| ![Rozvrh s prohozenými osami, tmavý motiv](docs/rozvrh-invert-mobil-dark.png) | ![Rozvrh s prohozenými osami, světlý motiv](docs/rozvrh-invert-mobil-light.png) |

### Známky

Souhrn v hlavičce, předměty s průměry a rozbalovacím detailem, pod nimi poslední známky.
Předměty s nepodepsanými známkami se umí rozbalit samy a ikona podpisu známku kliknutím podepíše.

| Tmavý motiv | Světlý motiv |
| --- | --- |
| ![Známky, tmavý motiv](docs/znamky-dark.png) | ![Známky, světlý motiv](docs/znamky-light.png) |

### Poslední známka

| Tmavý motiv | Světlý motiv |
| --- | --- |
| ![Poslední známka, tmavý motiv](docs/posledni-znamka-dark.png) | ![Poslední známka, světlý motiv](docs/posledni-znamka-light.png) |

### Zprávy

Nepřečtené zprávy mají tečku a ikonu podpisu, kliknutím na zprávu se rozbalí celý text včetně formátování a příloh.

| Tmavý motiv | Světlý motiv |
| --- | --- |
| ![Zprávy, tmavý motiv](docs/zpravy-dark.png) | ![Zprávy, světlý motiv](docs/zpravy-light.png) |

### Absence

Pruh ukazuje procento zameškaných hodin proti hranici školy a mění barvu, když se k ní dítě blíží.
Sekce Předměty a Dny s absencí jsou rozbalovací, karta si jejich stav pamatuje.

| Tmavý motiv | Světlý motiv |
| --- | --- |
| ![Absence, tmavý motiv](docs/absence-dark.png) | ![Absence, světlý motiv](docs/absence-light.png) |

## Jak karty rozložit na plochu

Karty jsou stavěné pro zobrazení **Sekce** (`type: sections`), které Home Assistant používá u nových dashboardů.
Každá karta hlásí svou výchozí velikost v mřížce, takže se sekce skládají bez mezer.
Rozvrh je nejširší, proto mu dává smysl roztáhnout sekci přes více sloupců pomocí `column_span`.

Názvy entit v příkladech jsou ilustrační.
Vaše entity vyberte ve vizuálním editoru karty, názvy se tvoří ze jména dítěte.

### Rodina na jedné obrazovce

Každé dítě má svůj přehled, vedle nich jsou poslední známky a zprávy, pod nimi rozvrh a úkoly.
Tohle je výchozí obrazovka na tabletu v kuchyni.

| Tmavý motiv | Světlý motiv |
| --- | --- |
| ![Rodinný dashboard, tmavý motiv](docs/dashboard-rodina-dark.png) | ![Rodinný dashboard, světlý motiv](docs/dashboard-rodina-light.png) |

```yaml
title: Rodina
path: rodina
type: sections
max_columns: 3
sections:
  - type: grid
    cards:
      - type: heading
        heading: Matyáš, 7.A
      - type: custom:bakalari-overview-card
        device: 1a2b3c4d5e6f...   # zařízení dítěte z integrace
        name: Matyáš
  - type: grid
    cards:
      - type: heading
        heading: Terezka, 4.B
      - type: custom:bakalari-overview-card
        device: 6f5e4d3c2b1a...
        name: Terezka
  - type: grid
    cards:
      - type: heading
        heading: Nejnovější
      - type: custom:bakalari-grades-last
        entity: sensor.bakalari_matyas_posledni_znamka
        title: "Matyáš: poslední známka"
      - type: custom:bakalari-grades-last
        entity: sensor.bakalari_terezka_posledni_znamka
        title: "Terezka: poslední známka"
      - type: custom:bakalari-messages-card
        entity: sensor.bakalari_matyas_zpravy
        name: Zprávy ze školy
        limit: 2
  - type: grid
    column_span: 2
    cards:
      - type: heading
        heading: Tento týden
      - type: custom:bakalari-timetable-card
        entity: sensor.bakalari_matyas_rozvrh
        title: "Matyáš: rozvrh"
        compact: true
        fit: shrink
        clubs_enabled: true
        clubs_entity: sensor.krouzky_matyas
  - type: grid
    cards:
      - type: heading
        heading: Úkoly
      - type: custom:bakalari-homeworks-card
        entity: sensor.bakalari_matyas_ukoly
        name: "Matyáš: úkoly"
        show_done: false
        show_closed: false
        show_summary: false
        limit: 4
```

### Dashboard jednoho dítěte

Nahoře přehled, úkoly, zprávy a poslední známka, pod nimi rozvrh přes celou šířku, známky a absence.
Hodí se jako vlastní záložka pro každé dítě.

| Tmavý motiv | Světlý motiv |
| --- | --- |
| ![Dashboard dítěte, tmavý motiv](docs/dashboard-dite-dark.png) | ![Dashboard dítěte, světlý motiv](docs/dashboard-dite-light.png) |

```yaml
title: Matyáš
path: matyas
type: sections
max_columns: 3
sections:
  - type: grid
    cards:
      - type: heading
        heading: Dnes
      - type: custom:bakalari-overview-card
        device: 1a2b3c4d5e6f...
        name: Matyáš
  - type: grid
    cards:
      - type: heading
        heading: Úkoly
      - type: custom:bakalari-homeworks-card
        entity: sensor.bakalari_matyas_ukoly
        name: Úkoly
        show_done: false
        show_closed: false
        limit: 4
  - type: grid
    cards:
      - type: heading
        heading: Škola
      - type: custom:bakalari-messages-card
        entity: sensor.bakalari_matyas_zpravy
        name: Zprávy
        limit: 3
        show_search: false
      - type: custom:bakalari-grades-last
        entity: sensor.bakalari_matyas_posledni_znamka
        title: Poslední známka
  - type: grid
    column_span: 3
    cards:
      - type: heading
        heading: Rozvrh a kroužky
      - type: custom:bakalari-timetable-card
        entity: sensor.bakalari_matyas_rozvrh
        title: Rozvrh
        compact: true
        fit: shrink
        clubs_enabled: true
        clubs_entity: sensor.krouzky_matyas
  - type: grid
    column_span: 2
    cards:
      - type: heading
        heading: Známky
      - type: custom:bakalari-grades-all
        entity: sensor.bakalari_matyas_vsechny_znamky
        name: Známky
        show_recent: true
        limit_recent: 3
        sort_subjects_by: last_date
        sort_subjects_dir: desc
        limit_subjects: 4
  - type: grid
    cards:
      - type: heading
        heading: Docházka
      - type: custom:bakalari-absence-card
        entity: sensor.bakalari_matyas_absence
        name: Absence
        limit_subjects: 4
        show_days: false
```

### Mobil

Na telefonu stačí kompaktní přehled, rozvrh s prohozenými osami, pár nejbližších úkolů a poslední známka.
Přehled v kompaktním režimu zmenší dlaždice a skryje učebny.

| Tmavý motiv | Světlý motiv |
| --- | --- |
| <img src="docs/dashboard-mobil-dark.png" alt="Mobilní dashboard, tmavý motiv" width="360"> | <img src="docs/dashboard-mobil-light.png" alt="Mobilní dashboard, světlý motiv" width="360"> |

```yaml
title: Mobil
path: mobil
cards:
  - type: custom:bakalari-overview-card
    device: 1a2b3c4d5e6f...
    name: Matyáš
    compact: true
  - type: custom:bakalari-timetable-card
    entity: sensor.bakalari_matyas_rozvrh
    title: Rozvrh
    compact: true
    invert_cols: true
    fit: shrink
    short: true
  - type: custom:bakalari-homeworks-card
    entity: sensor.bakalari_matyas_ukoly
    name: Úkoly
    show_done: false
    show_closed: false
    show_summary: false
    limit: 3
  - type: custom:bakalari-grades-last
    entity: sensor.bakalari_matyas_posledni_znamka
    title: Poslední známka
```

## Instalace přes HACS

1. Přidejte repozitář `https://github.com/schizza/bakalari-ha-frontend` do HACS jako typ **Ovládací panel (Plugin)**.
2. Nainstalujte **Bakaláři Cards**.
3. HACS většinou automaticky přidá resource `/hacsfiles/bakalari-cards/bakalari-cards.js`.
   Pokud ne: Nastavení → Dashboardy → **Zdroje** → **Přidat** → URL `/hacsfiles/bakalari-cards/bakalari-cards.js` → typ **module**.

Karty potřebují nainstalovanou integraci [Bakaláři for Home Assistant](https://github.com/schizza/bakalari-ha).
Minimální verze integrace pro jednotlivé karty je v tabulce výše.

## Přidání karty na dashboard

- V editoru dashboardu vyhledejte kartu podle názvu `bakalari ...` a nastavte ji ve vizuálním editoru.
- Nebo ji zapište přímo v YAML editoru podle příkladů níže.

## Nastavení jednotlivých karet

### Zprávy

- `entity` je senzor zpráv dítěte, pro nástěnku zvolte senzor `Nástěnka`
- text zprávy lze zkopírovat do schránky
- nepřečtené zprávy mají tečku, ikona podpisu zprávu podepíše

```yaml
type: custom:bakalari-messages-card
entity: sensor.bakalari_matyas_zpravy
name: Zprávy
limit: 10              # kolik zpráv zobrazit
show_search: true      # vyhledávací pole
show_only_unread: false
```

### Rozvrh

- rozvrh má vizuální editor, kde lze přehledně nastavit požadované zobrazení, doporučujeme ho použít
- jako `entity` vyberte senzor rozvrhu dítěte
- kompaktní režim (`compact: true`) minimalizuje tabulku pro zobrazení i na malých obrazovkách
- `invert_cols: true` prohodí řádky a sloupce, dny jsou pak ve sloupcích a hodiny v řádcích, což se hodí na mobil
- dny s prázdninami nebo svátkem karta označí štítkem `PRÁ` nebo `SV` přes celý den
- `fit: shrink` vměstná celý týden do šířky karty, `fit: scroll` zachová minimální šířku sloupců a karta se posouvá do strany

Rozdíl mezi normálním a kompaktním režimem:

- normální režim zobrazuje časy hodin v hlavičce a hodí se na širokou obrazovku
- kompaktní režim časy skryje, plný název hodiny včetně času se zobrazí v tooltipu při najetí myší
- v kompaktním režimu lze zapnout legendu s časy pod tabulkou
- přehled týdnů je zobrazen jako `Dnes`, případně `+-7 dní` nebo `+-14 dní`
- automaticky jsou schovány prázdné hodiny a dny, které obsahují jen `Svátek` nebo `Prázdniny`

Příklad použití v YAML editoru:

```yaml
type: custom:bakalari-timetable-card
entity: sensor.bakalari_matyas_rozvrh
title: Rozvrh
compact: true          # kompaktní zobrazení (menší rozvrh)
fit: shrink            # shrink = vejít se do karty, scroll = posouvat do strany
day_col_width: 55      # šířka sloupce se dny
slot_min_width: 66     # minimální šířka sloupce s hodinou (jen pro fit: scroll)
hide_empty: true       # skryje prázdné hodiny na konci dne
show_weekends: false   # zobrazit víkend
short: true            # zkrácené názvy dnů
show_legend: true      # legenda s časy hodin pod tabulkou
invert_cols: false     # prohodit řádky a sloupce
clubs_enabled: false   # zobrazit kroužky z vlastního senzoru
clubs_entity: sensor.krouzky_matyas
clubs_attribute: clubs # atribut se seznamem kroužků, výchozí clubs
```

#### Kroužky v rozvrhu

Kroužky nejsou v Bakalářích, proto je karta čte z vlastního šablonového senzoru v `configuration.yaml`.

Co obsahuje atribut:

```text
time-span - id: jedinečné číslo časového slotu
          - start: začátek
          - end: konec
          - day: den v týdnu, 0 = neděle, 1 = pondělí, ...

classes:  - time-id: id časového slotu
          - name: název kroužku
          - short: zkratka, která se zobrazuje v kompaktním režimu
```

```yaml
template:
  - sensor:
      - name: "krouzky_matyas"
        state: "1"
        attributes:
          clubs: >
            {{ {
              'time-span': [
                {'id': 1, 'start': '14:00', 'end': '15:30', 'day': 1},
                {'id': 2, 'start': '16:00', 'end': '17:30', 'day': 3},
                {'id': 3, 'start': '15:00', 'end': '16:00', 'day': 4}
              ],
              'classes': [
                {'time-id': 1, 'name': 'Florbal', 'short': 'FLB'},
                {'time-id': 2, 'name': 'Klavír (ZUŠ)', 'short': 'KLA'},
                {'time-id': 3, 'name': 'Robotika', 'short': 'ROB'}
              ]
            } | tojson }}
```

### Známky

- doporučené nastavení je ve vizuálním editoru
- `entity` je senzor `Všechny známky` dítěte, senzory jednotlivých předmětů si karta najde sama
- blok `Poslední známky` lze vypnout nebo omezit počtem
- barevné zvýraznění známky podle hodnoty
- třídění předmětů podle názvu, počtu známek, průměru nebo data poslední známky
- `limit_subjects` ukáže jen prvních N předmětů po setřídění, zbytek karta jen spočítá
- automatické rozbalování předmětů s novými nebo nepodepsanými známkami
- filtr předmětů pomocí `include_subject_sensors` a `exclude_subject_sensors`

```yaml
type: custom:bakalari-grades-all
entity: sensor.bakalari_matyas_vsechny_znamky
name: Známky
show_subjects: true          # blok Předměty
show_recent: true            # blok Poslední známky
limit_recent: 5              # kolik posledních známek zobrazit
sort_subjects_by: name       # name | abbr | count | avg | wavg | last_date
sort_subjects_dir: asc       # asc | desc
limit_subjects: 0            # 0 = všechny předměty
filter_subjects_min_count: 0 # minimální počet známek, aby se předmět zobrazil
include_subject_sensors: []  # plné názvy senzorů předmětů
exclude_subject_sensors: []
reflect_subjects_in_recent: false # použít filtr předmětů i na poslední známky
show_colors: true            # podbarvení známek
persist_open_subjects: true  # pamatovat si rozbalené předměty
auto_expand_new: false       # rozbalit předměty s novými známkami
auto_expand_days: 3          # kolik dní zpět je známka "nová"
```

### Poslední známka

```yaml
type: custom:bakalari-grades-last
entity: sensor.bakalari_matyas_posledni_znamka
title: Poslední známka
```

### Absence

- `entity` je senzor absence dítěte (integrace 1.8.0+)
- v hlavičce je celkové procento zameškaných hodin s pruhem a značkou hranice školy, barva se mění na oranžovou od 80 % hranice a na červenou po jejím překročení
- pokud škola procenta neposkytuje (stav senzoru `unknown`), zobrazí se jen počty hodin
- počty po typech jako štítky: omluvené, neomluvené, nerozhodnuté, pozdní příchody, brzké odchody, školní akce, distanční výuka
- rozbalovací sekce `Předměty` (procento a pruh na předmět, řazení podle procenta, zameškaných hodin nebo názvu) a `Dny s absencí` (nejnovější první, štítky jen s nenulovými počty)
- rozbalení sekcí si karta pamatuje per entita, v editoru jde uložený stav smazat
- vizuální editor obsahuje všechny volby

```yaml
type: custom:bakalari-absence-card
entity: sensor.bakalari_matyas_absence
name: Absence
show_summary: true           # souhrn s procentem a pruhem
show_counters: true          # štítky s počty po typech
hide_zero_counters: false    # skrýt štítky s nulou
show_colors: true            # barevné zvýraznění podle hranice školy
show_subjects: true          # sekce Předměty
sort_subjects_by: percentage # percentage | base | name
limit_subjects: 0            # 0 = všechny
show_days: true              # sekce Dny s absencí
limit_days: 10               # 0 = všechny, jinak tlačítko "Zobrazit dalších"
persist_open_sections: true  # pamatovat si rozbalené sekce
```

Karta bere data jen ze senzoru.
Notifikaci o nové absenci řeší automatizace na událost `bakalari_new_absence`, viz README integrace.

### Úkoly

- `entity` je senzor úkolů dítěte (integrace 1.9.0+), karta čte jeho atribut `homeworks`
- odškrtnutí úkolu jde přes seznam úkolů `todo.*` téhož dítěte službou `todo.update_item`, karta ho najde sama podle zařízení dítěte, v `todo_entity` ho lze určit ručně
- pokud karta seznam úkolů nenajde (senzor bez zařízení, jiný zdroj dat), odškrtávání vypne a napíše to v patičce, nikdy nehádá seznam jiného dítěte
- úkol má tři příznaky: `finished` (odškrtl žák), `done` (splněno učitelem) a `closed` (uzavřeno učitelem), přepínače `show_finished`, `show_done` a `show_closed` určují, které z nich se zobrazí, úkol bez příznaku je aktivní a zobrazí se vždy
- odškrtnuté od žáka jsou přeškrtnuté se zatrženým políčkem, uzavřené jsou šedé, přeškrtnuté a bez možnosti změny, splněné učitelem mají štítek
- v hlavičce jsou štítky `K udělání` (počet podle serveru, stav senzoru), `Po termínu`, `Dnes` a `Zobrazeno`
- seskupení podle termínu (po termínu, dnes, zítra, další dny, bez termínu), podle předmětu nebo bez seskupení, úkoly po termínu a na dnes jsou barevně zvýrazněné
- u úkolu je předmět, termín s relativním popisem, text s odkazy, poznámka, učitel, datum zadání, štítky `Nový`, `Elektronicky` a názvy příloh
- vizuální editor obsahuje všechny volby

```yaml
type: custom:bakalari-homeworks-card
entity: sensor.bakalari_matyas_ukoly
todo_entity: todo.bakalari_matyas_ukoly  # volitelné, jinak automaticky
name: Úkoly
show_finished: true      # hotové (odškrtnuté žákem)
show_done: true          # splněné učitelem
show_closed: false       # uzavřené učitelem
group_by: due            # due | subject | none
show_summary: true       # štítky s počty v hlavičce
show_teacher: true       # jméno učitele
show_attachments: true   # názvy příloh
allow_check: true        # povolit odškrtávání přes todo.update_item
limit: 0                 # 0 = všechny, jinak tlačítko "Zobrazit dalších"
```

Karta bere data jen ze senzoru, přílohy zatím nejdou z karty stáhnout.
Notifikaci o novém úkolu řeší automatizace na událost `bakalari_new_homework`, viz README integrace.

### Přehled dítěte

- jedna karta na jedno dítě: v konfiguraci stačí vybrat `device` (zařízení dítěte z integrace), senzory si karta najde sama v registru entit
- dlaždice `Úkoly` (počet k udělání podle serveru, červeně při úkolu po termínu, oranžově při úkolu na dnes), `Nepřečtené` (zprávy, s názvem nejnovější nepřečtené), `Nepodepsané` (známky, s váženým průměrem) a `Absence` (procento a hranice školy, barva podle hranice)
- dlaždice jsou dvě vedle sebe, v široké kartě čtyři vedle sebe
- kliknutí na dlaždici otevře dialog „více informací" daného senzoru
- sekce `Dnes`: hodiny dnešního rozvrhu jako štítky s pořadím a učebnou, změny oranžově, odpadlé hodiny přeškrtnuté, probíhající hodina zvýrazněná, bez výuky se ukáže nejbližší den s výukou
- sekce `Nejbližší úkoly`: nehotové úkoly po termínu, na dnes a na zítra
- sekce `Poslední známka`
- `compact: true` zmenší dlaždice a skryje učebny a seznam změn
- entity lze místo zařízení zadat ručně (`homeworks_entity`, `messages_entity`, `marks_entity`, `last_mark_entity`, `absence_entity`, `timetable_entity`), dlaždice bez entity se pak nezobrazí
- vizuální editor obsahuje výběr zařízení, přepínače i ruční entity

```yaml
type: custom:bakalari-overview-card
device: 1a2b3c4d5e6f...        # zařízení dítěte, viz Nastavení → Zařízení → Bakaláři
name: Matyáš                   # volitelné, jinak jméno z názvu zařízení
show_homeworks: true
show_messages: true
show_marks: true
show_absence: true
show_today: true               # dnešní rozvrh a nejbližší úkoly
show_last_mark: true
compact: false
```
