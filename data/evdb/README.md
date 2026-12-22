# evdb als SQLite

`evdb.sqlite` ist ein unverändert gebauter Auszug aus [gaia-charge/evdb](https://github.com/gaia-charge/evdb), Commit `173aaf5ae7720631f5dd9b50084afdac0ef41b24` (letzter Commit vom 01.03.2026): 45 Hersteller, 179 Modelle, 526 Varianten.

## Lizenz

Die Daten stehen unter [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.de), Urheber Gaia Charge. Wer sie weitergibt, muss die Quelle nennen und abgeleitete Datenbestände unter dieselbe Lizenz stellen. Werte aus evdb tragen in `site/fahrzeuge.json` die Quellenart `evdb`.

## Neu bauen

    git clone https://github.com/gaia-charge/evdb
    cd evdb
    pip install click rich pyyaml
    python3 scripts/build-sqlite.py -i data -o ../electric-analysis/data/evdb/evdb.sqlite --clean

## Abfragen

    sqlite3 data/evdb/evdb.sqlite "select id, battery_usable_kwh, range_wltp_km from vehicle_variants where id like 'hyundai%'"

Deutsche Preise stehen in `market_availability` mit `market_code = 'DE'`.

## Verlässlichkeit

evdb dient hier nur zum Abgleich und für Lücken, bei Widerspruch gewinnt der Hersteller. Stichproben vom 22.12.2026:

| Fahrzeug | evdb | Hersteller |
|---|---|---|
| BYD Dolphin Surf | 4.530 mm, 58 kWh | 3.990 mm, höchstens 43,2 kWh |
| BMW iX3 50 | 742 km, 620 l | bis 806 km, 520 l |
| Hyundai Kona Elektro | 1.500 kg Anhängelast | 750 kg |
| VW ID.7 | 1.000 kg Anhängelast | 2.000 kg |

Es fehlen unter anderem Ioniq 3, ID. Polo, ID. Cross, ID. Tiguan, BMW i3 und die elektrische C-Klasse.
