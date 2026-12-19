# Bakaláři Cards

Lovelace karty pro Home Assistant ve *společném balíčku*

[![CI](https://github.com/schizza/bakalari-ha-frontend/actions/workflows/ci.yml/badge.svg)](https://github.com/schizza/bakalari-ha-frontend/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/schizza/bakalari-ha-frontend)](https://github.com/schizza/bakalari-ha-frontend/releases)
[![HACS Custom](https://img.shields.io/badge/HACS-Custom-41BDF5.svg)](https://hacs.xyz/)
[![Release Drafter (dev)](https://github.com/schizza/Bakalari-ha-frontend/actions/workflows/release-drafter-dev.yml/badge.svg)](https://github.com/schizza/Bakalari-ha-frontend/actions/workflows/release-drafter-dev.yml)
[![Release assets](https://github.com/schizza/Bakalari-ha-frontend/actions/workflows/release_assets.yml/badge.svg)](https://github.com/schizza/Bakalari-ha-frontend/actions/workflows/release_assets.yml)
[![Downloads (total)](https://img.shields.io/github/downloads/schizza/bakalari-ha-frontend/total)](https://github.com/schizza/bakalari-ha-frontend/releases)
[![Downloads (latest)](https://img.shields.io/github/downloads/schizza/bakalari-ha-frontend/latest/total)](https://github.com/schizza/bakalari-ha-frontend/releases)

## ☕ Podpořte vývoj

[![GitHub Sponsors](https://img.shields.io/badge/GitHub-Sponsors-ea4aaa?logo=githubsponsors&logoColor=white)](https://github.com/sponsors/schizza)
[![Ko-fi](https://img.shields.io/badge/Ko--fi-schizza-ff5e5b?logo=kofi&logoColor=white)](https://ko-fi.com/schizza)
[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-schizza-ffdd00?logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/schizza)

Karty jsou zdarma a zůstanou.
Vznikají ale po večerech, když děti spí a Bakaláři zrovna nevrací chybu 500.
Pokud vám ušetřily aspoň jedno „a kdy je ta písemka?!", pošlete pár šušňů na kafe.
Bakaláři vám to nepřipomenou, já ano. :)

## Instalace přes HACS

1. Přidej repo do HACS (typ **Ovládací panel (Plugin)**)
2. Nainstaluj **Bakaláři Cards**.
3. HACS většinou automaticky přidá resource `/hacsfiles/bakalari-cards/bakalari-cards.js`.
   Pokud ne: Settings → Dashboards → **Resources** → **Add** → URL `/hacsfiles/bakalari-cards/bakalari-cards.js` → typ **module**.

## Přidání karty na Dashboard
- v UI vyhledat požadovanou kartu `bakalari ...`
- nebo kofigurovat přímo v yaml editoru

## Dostupné karty:
 - Rozvrh (již obsahuje funkce z karty Rozvrh Plus)
 - Zprávy
 - Známky
 - Poslední přijatá známka
 - Absence (vyžaduje integraci 1.8.0+)
 - Úkoly (vyžaduje integraci 1.9.0+)
 - Přehled dítěte (vyžaduje integraci 1.9.0+)

## Příklady použití

### Zprávy
 - nově lze ve zprávách kopírovat text zprávy do schránky

```yaml
type: custom:bakalari-messages-card
entity: sensor.bakalari_zpravy_SuperDite
```

### Rozvrh
 - rozvrh má vizuální editor, kde lze přehledě nastavit požadované zobrazení
   - doporučené je použití vizuálního editoru
 - jako `entity` vyberze `sensor.bakalari_rozvrh_SuperDite`
 - kompaktní režim (`compact: true`) minimalizuje tabulku pro zobrazení i na malých obrazovkách (mobilních zařízeních)
 - rozvrh lze přepnout i do inverzního režimu, kdy se prohodí řádky a sloupce

### Rozdíl mezi normálním a kompaktním režimem rozvrhu:

 - Normální režim zobrazuje rozvrh v plné šířce a výšce, což může být obtížné zobrazit na malých obrazovkách.
 - Kompaktní režim (`compact: true`) nezobrazuje časové sloty s popisem hodiny, nicméně lze zapnout zobrazení legendy pod tabulkou
  - Plný název hodiny vč. času se zobrazí v `tooltip`u při najetí myši na slot.
  - přeheld týdnů je zobrazen jako `Dnes` případně `+-7 dní / +- 14 dní`
  - automatiky jsou schovány i prázdné hodiny, ev. hodiny, které obsahují jen `Svátek` nebo `Prázdniny`

Příklad zobrazení plného a kompaktního režimu:
[![Kompaktní režim](https://github.com/schizza/Bakalari-ha-frontend/blob/v0.2.0/docs/rozvrh.png)](https://github.com/schizza/Bakalari-ha-frontend/blob/v0.2.0/docs/rozvrh.png)

 příklad použití v `yaml editoru`:
 ```yaml
 type: custom:bakalari-timetable-card
 entity: sensor.bakalari_rozvrh_SuperDite
 compact: true # kompaktí zobrazení (menší rozvrh)
 title: Rozvrh pro SuperDítě
 day_col_width: 55 # šířka sloupce pro dny v rozvrhu
 slot_min_width: 66  # šířka sloupce pro sloty v rozvrhu
 fit: scroll # nebo shrink - pokud je rozvrh velký, umožni scrollování
 hide_empty: true  # skryje prázdné sloty v rozvrhu
 show_weekends: false  # zobrazení víkendy v rozvrhu
 grid_options:
   columns: 24
   rows: 6
 short: true   # zobrazuje dny v týdnu v krátkém formátu
 show_legend: true # zobrazuje legendu s informacemi o slotech
 clubs_enabled: false # umožní zobrazení kroužku - tyto se musí nadefinovat ve vlastním senzoru
 clubs_entity: sensor.my_clubs_childname  # jméno senzoru s kroužky
 clubs_attribute: clubs # jméno vašeho atributu s parametry kroužků - defaul: clubs
```
### Pokud chcete zobrazovat i rozvrh kroužků
do `configuration.yaml` je nutné přídat vlastní senzor, který bude obsahovat kroužky

Co obsahuje pole:
```
time-span - id: jedinečné pro časový slot, určuje čas kroužku
          - start: začátek hodiny
          - end: konec hodiny
          - day: číslo dne v týdnu 0 - neděle, 1 - pondělí, ...

classes:  - time-id - id časového slotu
          - name: název kroužku
          - short: krátký název kroužku, který se zobrazuje v kompaktním režimu
```

`configuration.yaml`:
```yaml
template:
  - sensor:
      - name: "my_clubs_dite_1"  # jméno senzoru - toto hledá nastavení karty
        state: "1"
        attributes: # jméno atributu, který bude karta zobrazovat
          clubs: >
            {{ {
              'time-span': [
                {'id': 1, 'start': '16:00', 'end': '17:45', 'day': 2},
                {'id': 2, 'start': '14:10', 'end': '16:45', 'day': 3}
              ],
              'classes': [
                {'time-id': 1, 'name': 'Kreslení', 'short': 'KRS'},
                {'time-id': 2, 'name': 'Housle', 'short': 'HOU'}
              ]
            } | tojson }}

      - name: "my_clubs_dite_2"  # jméno senzoru - toto hledá nastavení karty
        state: "1"
        attributes: # jméno atributu, který bude karta zobrazovat
          clubs: >
            {{ {
              'time-span': [
                {'id': 1, 'start': '13:00', 'end': '15:00', 'day': 1},
                {'id': 2, 'start': '16:00', 'end': '18:30', 'day': 5}
              ],
              'classes': [
                {'time-id': 1, 'name': 'Housle', 'short': 'HOU'},
                {'time-id': 2, 'name': 'Softball', 'short': 'SFT'}
              ]
            } | tojson }}
```

### Známky
- doporučené nastavení `Známek` je ve vizuálním editoru
- `entita` je `sensor.bakalari_....._vsechny_znamky`
- možnost zobrazit blok `Poslední známky`
- barevné zvýraznění známky podle hodnoty
- třídění známek
- filtry na limit předmětů, počtu známek v předmětu
- automatické rozbalování předmětů s novými známkami
- možnost filtrovat předměti pomoci `exclude / include only`

příklad použití v `yaml editoru`:

```yaml
- type: custom:bakalari-grades-all
    entity: sensor.bakalari_grades_all
    name: "Bakaláři – Všechny známky"

    # viditelnost bloků
    show_subjects: true
    show_recent: true

    # limit posledních známek
    limit_recent: 20

    # třídění a filtrování předmětů
    sort_subjects_by: avg        # name|abbr|count|avg|wavg|last_date
    sort_subjects_dir: asc       # asc|desc

    filter_subjects_min_count: 0
    include_subject_sensors: []      # plné názevy senzorů k filtraci
    exclude_subject_sensors: []
    limit_subjects: 0            # 0 = bez limitu
    # barvy a perzistence
    show_colors: true
    persist_open_subjects: true
  ```

```yaml
type: custom:bakalari-grades-all
name: Známky - superdítě
entity: sensor.bakalari_superdite_vsechny_znamky
show_subjects: true   # zobrazit pole Předměty
show_recent: true     # zobrazit pole Poslední známky
limit_recent: 5       # kolik posledních známke se má zobrazit
sort_subjects_dir: asc # asc/desc
filter_subjects_min_count: 0  # minimální počet známek, aby se předmět zobrazil
limit_subject_marks: 0
show_colors: true  # zorazí podbarvení známek
persist_open_subjects: true # pamatuje si naposledy otevřené předměty
auto_expand_new: false  # otevírat předměty s novými známkami
auto_expand_days: 3  # kolik dní zpět je "nové"

recent_on_top: false
include_subject_sensors:
  - sensor.bakalari_superdite_znamky_aj
  - sensor.bakalari_suúerdite_znamky_cj
exclude_subject_sensors:
reflect_subjects_in_recent: false  # refletovat filtr pro předměty i na poslední známky?
sort_subjects_by: name   # name | abbr | avg | wavg | count | last_date
```

- Screenshot:
![Známky](https://github.com/schizza/Bakalari-ha-frontend/blob/main/docs/znamky.png)

### Absence
- `entita` je senzor `sensor.bakalari_..._absence` (integrace 1.8.0+)
- v hlavičce je celkové procento zameškaných hodin s pruhem a značkou hranice školy; barva se mění na oranžovou od 80 % hranice a na červenou po jejím překročení
- pokud škola procenta neposkytuje (stav senzoru `unknown`), zobrazí se jen počty hodin
- počty po typech jako štítky: omluvené, neomluvené, nerozhodnuté, pozdní příchody, brzké odchody, školní akce, distanční výuka
- rozbalovací sekce `Předměty` (procento a pruh na předmět, řazení podle procenta, zameškaných hodin nebo názvu) a `Dny s absencí` (nejnovější první, štítky jen s nenulovými počty)
- rozbalení sekcí si karta pamatuje per entita, v editoru jde uložený stav smazat
- vizuální editor obsahuje všechny volby

příklad použití v `yaml editoru`:

```yaml
type: custom:bakalari-absence-card
entity: sensor.bakalari_superdite_absence
name: Absence - superdítě
show_summary: true          # souhrn s procentem a pruhem
show_counters: true         # štítky s počty po typech
hide_zero_counters: false   # skrýt štítky s nulou
show_colors: true           # barevné zvýraznění podle hranice školy
show_subjects: true         # sekce Předměty
sort_subjects_by: percentage # percentage | base | name
limit_subjects: 0           # 0 = všechny
show_days: true             # sekce Dny s absencí
limit_days: 10              # 0 = všechny, jinak tlačítko "Zobrazit dalších"
persist_open_sections: true # pamatovat si rozbalené sekce
```

Karta bere data jen ze senzoru. Notifikaci o nové absenci řeší automatizace na událost `bakalari_new_absence`, viz README integrace.

- Screenshot:
![Absence](https://github.com/schizza/Bakalari-ha-frontend/blob/main/docs/absence.png)

### Úkoly
- `entita` je senzor `sensor.bakalari_..._ukoly` (integrace 1.9.0+), karta čte jeho atribut `homeworks`
- odškrtnutí úkolu jde přes seznam úkolů `todo.bakalari_..._ukoly` téhož dítěte službou `todo.update_item`, karta ho najde sama podle zařízení dítěte; v `todo_entity` ho lze určit ručně
- pokud karta seznam úkolů nenajde (senzor bez zařízení, jiný zdroj dat), odškrtávání vypne a napíše to v patičce; nikdy nehádá seznam jiného dítěte
- úkol má tři příznaky: `finished` (odškrtl žák), `done` (splněno učitelem) a `closed` (uzavřeno učitelem); přepínače `show_finished`, `show_done` a `show_closed` určují, které z nich se zobrazí, úkol bez příznaku je aktivní a zobrazí se vždy
- odškrtnuté od žáka jsou přeškrtnuté se zatrženým políčkem, uzavřené jsou šedé, přeškrtnuté a bez možnosti změny, splněné učitelem mají štítek
- v hlavičce jsou štítky `K udělání` (počet podle serveru, stav senzoru), `Po termínu`, `Dnes` a `Zobrazeno`
- seskupení podle termínu (po termínu, dnes, zítra, další dny, bez termínu), podle předmětu nebo bez seskupení; úkoly po termínu a na dnes jsou barevně zvýrazněné
- u úkolu je předmět, termín s relativním popisem, text s odkazy, poznámka, učitel, datum zadání, štítky `Nový`, `Elektronicky` a názvy příloh
- vizuální editor obsahuje všechny volby

příklad použití v `yaml editoru`:

```yaml
type: custom:bakalari-homeworks-card
entity: sensor.bakalari_superdite_ukoly
todo_entity: todo.bakalari_superdite_ukoly  # volitelné, jinak automaticky
name: Úkoly - superdítě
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

- Screenshot:
![Úkoly](https://github.com/schizza/Bakalari-ha-frontend/blob/main/docs/ukoly.png)

### Přehled
- jedna karta na jedno dítě: v konfiguraci stačí vybrat `device` (zařízení dítěte z integrace), senzory si karta najde sama v registru entit
- dlaždice `Úkoly` (počet k udělání podle serveru, červeně při úkolu po termínu, oranžově při úkolu na dnes), `Nepřečtené` (zprávy, s názvem nejnovější nepřečtené), `Nepodepsané` (známky, s váženým průměrem) a `Absence` (procento a hranice školy, barva podle hranice)
- kliknutí na dlaždici otevře dialog „více informací" daného senzoru
- sekce `Dnes`: hodiny dnešního rozvrhu jako štítky s pořadím a učebnou, změny oranžově, odpadlé hodiny přeškrtnuté, probíhající hodina zvýrazněná; bez výuky se ukáže nejbližší den s výukou
- sekce `Nejbližší úkoly`: nehotové úkoly po termínu, na dnes a na zítra
- sekce `Poslední známka`
- `compact: true` zmenší dlaždice a skryje učebny a seznam změn
- entity lze místo zařízení zadat ručně (`homeworks_entity`, `messages_entity`, `marks_entity`, `last_mark_entity`, `absence_entity`, `timetable_entity`); dlaždice bez entity se pak nezobrazí
- vizuální editor obsahuje výběr zařízení, přepínače i ruční entity

příklad použití v `yaml editoru`:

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

- Screenshot:
![Přehled](https://github.com/schizza/Bakalari-ha-frontend/blob/main/docs/prehled.png)
