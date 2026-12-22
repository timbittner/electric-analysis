# Electric Analysis

Vergleicht Elektroautos für den deutschen Markt nach dem Prinzip von Artificial Analysis: ein Score aus normierten Fahraufgaben gegen die Kosten derselben Aufgaben, mit Pareto-Linie.

Stand v0.6 vom 22.12.2026: 365 Neuwagen-Varianten von 31 Marken und 25 Gebrauchte von BMW, BYD, Hyundai, Mercedes, Tesla und VW, mit Quelle je Wert.

## Starten

    python3 -m http.server 8000 --directory site

Danach http://localhost:8000 öffnen. Es gibt keinen Build-Schritt und keine Abhängigkeiten.

## Aufbau

| Datei | Inhalt |
|---|---|
| `site/modell.js` | Aufgaben, Gewichte, Verbrauchs- und Kostenmodell, Datenprüfung |
| `site/app.js`, `site/index.html` | Oberfläche |
| `data/fahrzeuge.js` | Gepflegte Fahrzeugtabelle mit Quellen. Hier wird geändert |
| `data/weitere.js` | Neuwagen aller weiteren Marken, dazu Rabatt und Lieferzeit am Modell |
| `data/gebraucht.js` | Gebrauchtwagen mit Baujahr, Laufleistung und typischem Preis |
| `data/restwert.js` | Restwerte nach drei Jahren je Modell oder Marke |
| `data/lieferung.js` | Lieferzeiten der Neuwagen mit Quelle und Monat |
| `data/tests.js` | Messungen unabhängiger Tester |
| `scripts/messungen.js` | Vergleicht die Autobahntests mit der Rechnung und leitet `messfaktor` ab |
| `scripts/daten-bauen.js` | Baut daraus `site/fahrzeuge.json`, Aufruf mit `npm run daten` |
| `site/fahrzeuge.json` | Erzeugte Daten für die Seite, nicht von Hand ändern |
| `data/evdb/` | Freie Fahrzeugdatenbank evdb als SQLite, nur zum Abgleich und für Lücken |
| `.github/workflows/pages.yml` | Stellt `site/` nach jeder Änderung auf GitHub Pages |
| `test/` | Tests, Aufruf mit `npm test` |

Die Reihenfolge "der beste Kompromiss" sortiert die Unschlagbaren nach ihrem Abstand zur Ecke links oben im Diagramm, siehe `nachMitte` in `site/modell.js`.

Eine Aufgabe ändern oder ergänzen: Eintrag in `AUFGABEN` und Gewicht in `STANDARD.aufgaben`. Danach `INDEX_VERSION` erhöhen, denn alte Scores sind dann nicht mehr vergleichbar.

## Daten aktualisieren

1. Zahl in `data/fahrzeuge.js` oder `data/weitere.js` ändern, von Hand oder durch einen Agenten. Bei neuer Quelle einen Eintrag in `QUELLEN` ergänzen. Weicht das Abrufdatum einer Quelle von `ABGERUFEN` ab, kommt es als dritter Wert dazu.
2. `npm run daten` ausführen. Das Skript prüft jede Variante und schreibt nur, wenn alles stimmt.
3. `npm test` ausführen.

Eine Zeile ist eine Kombination aus Modell, Batterie und Antrieb, jeweils in der günstigsten Ausstattung. Pflichtfelder und Grenzen stehen in `FELDER` in `site/modell.js`. Regeln:

- `preis_eur` ist der deutsche Listenpreis inklusive MwSt., ohne Überführung, Boni und Förderung.
- `bonus` am Modell ist der allgemeine Nachlass des Herstellers je Variante, ohne staatliche Förderung. Ende und Quelle stehen in `BONUS`. Nach dem Enddatum rechnet die Seite wieder mit dem Listenpreis.
- `HAENDLER` nennt den üblichen Händlerrabatt je Modell. Der Herstellerbonus steckt in der Ersparnis der Quelle und wird dort herausgerechnet, sonst ginge er doppelt ab. Daraus entsteht `haendler_eur`.
- `version` nennt Name und Startmonat des Bauzustands, für den die Werte gelten, zum Beispiel Highland beim Model 3. `versionJe` weicht je Variante ab. Ändert ein Hersteller Batterie oder Reichweite, ändert sich auch `seit`.
- `batterie_netto_kwh` ist die nutzbare Kapazität. Nennt der Hersteller nur eine Nennkapazität, kommt das Feld in `schaetz`.
- `wltp_km` ist der höchste Wert der Variante.
- Jeder Wert braucht eine Quelle oder steht in `schaetz`. Unbekannte optionale Werte (`isofix`, `anhaengelast_kg`, `laenge_mm`, `wendekreis_m`, `ncap`) bleiben `null`. Solche Fahrzeuge zählen nicht für die Pareto-Linie, solange die Aufgabe aktiv ist.
- Euro NCAP testet seit 2026 nach einem neuen Verfahren. `werte` enthält je nach Testjahr andere vier Teilwerte, Reihenfolge siehe `NCAP`.

Seiten, die automatisches Sammeln ausschließen (autobild.de, ev-database.org, tesla.com, mercedes-benz.de), nicht abrufen.

### Unabhängige Tests

Eine Zeile in `data/tests.js` je Messung. `passt: 'genau'` heißt gleiche Batterie, gleicher Antrieb und gleiche Generation. Nur Messungen mit `art: 'autobahn'` verändern die Rechnung, ADAC Ecotest und Wintertests zeigt die Seite nur an.

`messfaktor` ist gemessener durch gerechneten Verbrauch bei gleichem Tempo und gleicher Temperatur. Ein Auto kann zwischen zwei Tests um 10 % schwanken. Deshalb zählt die mittlere Abweichung aller Modelle wie eine weitere Messung mit. Autos ohne Test bekommen genau dieses Mittel.

### Gebrauchtwagen

`gebraucht` nennt `baujahr`, `alter_jahre` und `km`, für die der Preis gilt. Preis und Laufleistung müssen aus derselben Quelle kommen. Preislisten nach DAT oder Schwacke nicht mit Inseraten mischen, sonst gewinnt das Auto mit der billigsten Quelle. Mischt ein Durchschnitt mehrere Versionen, steht das in `preis_fuer`, und der Preis kommt zu der Version, für die er eher zu hoch ist.

Die Batterie verliert im Modell 1 % je Jahr und 3 % je 100.000 km. Das liegt nahe an den Medianen von [Aviloo](https://ecomento.de/2026/09/03/batteriegesundheit-gebrauchter-e-autos-aviloo-wertet-500-000-tests-aus/). [Geotab](https://www.geotab.com/press-release/ev-battery-health-degradation-fast-charging-study/) kommt mit 2,3 % je Jahr auf mehr.

## Auf GitHub Pages stellen

Die Seite läuft ohne Server und lädt nichts von fremden Adressen, auch die Schriften liegen in `site/fonts/`.

1. Bei einem privaten Repo braucht es GitHub Pro oder einen höheren Plan. Mit dem kostenlosen Plan muss das Repo öffentlich sein.
2. Unter Settings > Pages die Source auf "GitHub Actions" stellen.
3. Unter Actions den Ablauf "GitHub Pages" mit "Run workflow" starten. Er prüft erst Tests und Daten und lädt dann `site/` hoch.

Danach startet der Ablauf von selbst, sobald ein Push auf `main` etwas in `site/` ändert. Schlägt ein Test fehl, bleibt der alte Stand online. Wer etwas ausprobieren will, ohne es zu veröffentlichen, nimmt einen eigenen Branch.

Die Seite ist danach für jeden im Netz sichtbar, auch wenn das Repo privat bleibt.

### Impressum

Ohne Eintrag zeigt die Seite kein Impressum. So kommt eins dazu:

1. Unter Settings > Secrets and variables > Actions ein "New repository secret" mit dem Namen `IMPRESSUM` anlegen.
2. Die Vorlage ausfüllen, als Wert einfügen und den Ablauf "GitHub Pages" neu starten.

```
Vorname Nachname
Straße Hausnummer
PLZ Ort

E-Mail: name@example.org

Private Seite ohne Werbung. Alle Angaben ohne Gewähr.

Datenschutz: Die Seite liegt bei GitHub Pages. GitHub speichert beim Aufruf die IP-Adresse. Deine Einstellungen bleiben in deinem Browser, die Seite setzt keine Cookies.
```

Die Anschrift steht so nur auf der Seite und nicht in der Git-Historie, aus der sie kaum wieder zu entfernen wäre. Trag sie deshalb nicht direkt in `site/impressum.txt` ein. Die Vorlage ist keine Rechtsberatung.

## Lizenz

Der Programmcode steht unter der [MIT-Lizenz](LICENSE). Für Daten und Schriften gelten eigene Lizenzen.

Die Fahrzeugdaten in `site/fahrzeuge.json` und `data/` stehen unter [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.de), weil sie Werte aus [evdb von Gaia Charge](https://github.com/gaia-charge/evdb) enthalten. Diese Werte sind ausgewählt und zum Teil umgerechnet, in der Datei tragen sie die Quellenart `evdb`. Die Lizenz gilt für die Zusammenstellung, nicht für die verlinkten Quellen. Die Schriften stehen unter der SIL Open Font License, siehe `site/fonts/OFL.txt`.

## Bekannte Schwächen der Daten

- Gebrauchte und Autobahntests gibt es nur für BMW, BYD, Hyundai, Mercedes, Tesla und VW. Alle anderen Marken bekommen die mittlere Abweichung der Tests.
- Bei den weiteren Marken stammen Technik und Preise meist aus dem ADAC-Autokatalog, nicht aus Preislisten der Hersteller. Den cw-Wert mussten wir oft schätzen.
- Fehlt dort eine Rabattquelle, nimmt das Skript einen bewusst niedrigen Schätzwert: das untere Viertel aller bekannten Rabatte oder den kleinsten der Marke. Leapmotor und Xpeng stehen auf 0, weil sie laut Presse ohne Rabatte verkaufen.
- Je Modell sind höchstens drei Varianten enthalten.
- Autos ohne Euro-NCAP-Ergebnis können nicht unschlagbar sein, solange die Aufgabe Unfallschutz aktiv ist. Das trifft vor allem Neuheiten und Kleinbusse.
- Die Tests stammen aus Suchtreffern. Meist fehlt die Temperatur, dann rechnet das Skript mit 10 °C. Der größte Teil kommt von einem einzigen Tester.
- Für 150 und 160 km/h gibt es keine Messung. Der Faktor von 113 bis 130 km/h gilt dort weiter.
- Versicherung und Wartung sind für Gebrauchte so hoch wie für Neuwagen.
- Eigene Restwerte gibt es nur für 9 Modelle und einen gemeinsamen für BYD, MG, Xpeng und Leapmotor. Sie zählen zur Hälfte, weil sich die Quellen um bis zu 16 Punkte widersprechen. Der Verlauf über die Jahre ist für alle Autos gleich, die Kilometer im Jahr ändern den Restwert nicht.
- Der Restwert zählt ab Listenpreis. Autos mit hohem Rabatt sehen beim Verkauf nach fünf Jahren deshalb etwas zu gut aus, denn hohe Rabatte drücken auch die Gebrauchtpreise.
- Lieferzeiten kommen aus Suchtreffern, nicht von den Seiten selbst. Sie gelten meist für die ganze Baureihe und veralten in wenigen Wochen.
- Gebrauchtpreise stammen aus Suchtreffern, meist AutoUncle. 18 von 25 mischen mehrere Versionen einer Baureihe. Technische Lücken sind geschätzt und markiert.

- Herstellerboni gibt es nur für VW (offizielle Tabelle) und BYD (Konfigurator).
- Übliche Händlerrabatte sind Schätzwerte. Sie stammen aus Suchtreffern, die Seiten waren nicht direkt lesbar. Geprüft ist, dass die Preisspanne der Quelle zum Listenpreis passt. Gegenprobe: ADAC-Testkäufe Anfang 2026 ergaben 18,8 % beim iX1, 9,2 % beim Inster und 25,4 % beim Atto 2.
- Ein Prozentsatz gilt für alle Varianten eines Modells. Einzelne Ausstattungen können abweichen.
- Startmonate der Versionen stammen zum Teil aus Suchtreffern, nicht aus der gelesenen Seite. Beim Model Y Premium nennen Quellen je nach Batterie 600 bis 629 km, der Wert ist als geschätzt markiert.
- Der BMW iX ist nur noch als Bestandsfahrzeug zu haben.
- Beim Bonus des Seal widersprechen sich BYDs Konfigurator (10.000 bis 11.000 €) und ein Händler (9.000 bis 10.000 €). Es gilt der Konfigurator.
- Tesla und Mercedes haben nur Sekundärquellen. Mehrere davon wurden über Suchtreffer gelesen, nicht über die Seite selbst.
- Ladezeiten von Tesla und den kleineren Mercedes-Batterien sind Schätzwerte.
- Der Euro-NCAP-Wert des ID.3 Neo stammt vom ID.3, der des ID. Tiguan vom ID.4. Beide sind als geschätzt markiert.
- Für iX4, C 200, C 300 4MATIC und ID.7 GTX fehlt ein Preis, sie sind nicht enthalten.
