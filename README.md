# Electric Analysis

Vergleicht Elektroautos für den deutschen Markt nach dem Prinzip von Artificial Analysis: ein Score aus normierten Fahraufgaben gegen die Kosten derselben Aufgaben, mit Pareto-Linie.

Stand v0.4 vom 22.12.2026: 89 Neuwagen-Varianten von BMW, BYD, Hyundai, Mercedes, Tesla und VW, mit Quelle je Wert.

## Starten

    python3 -m http.server 8000 --directory site

Danach http://localhost:8000 öffnen. Es gibt keinen Build-Schritt und keine Abhängigkeiten.

## Aufbau

| Datei | Inhalt |
|---|---|
| `site/modell.js` | Aufgaben, Gewichte, Verbrauchs- und Kostenmodell, Datenprüfung |
| `site/app.js`, `site/index.html` | Oberfläche |
| `data/fahrzeuge.js` | Gepflegte Fahrzeugtabelle mit Quellen. Hier wird geändert |
| `scripts/daten-bauen.js` | Baut daraus `site/fahrzeuge.json`, Aufruf mit `npm run daten` |
| `site/fahrzeuge.json` | Erzeugte Daten für die Seite, nicht von Hand ändern |
| `data/evdb/` | Freie Fahrzeugdatenbank evdb als SQLite, nur zum Abgleich und für Lücken |
| `test/` | Tests, Aufruf mit `npm test` |

Eine Aufgabe ändern oder ergänzen: Eintrag in `AUFGABEN` und Gewicht in `STANDARD.aufgaben`. Danach `INDEX_VERSION` erhöhen, denn alte Scores sind dann nicht mehr vergleichbar.

## Daten aktualisieren

1. Zahl in `data/fahrzeuge.js` ändern, von Hand oder durch einen Agenten. Bei neuer Quelle einen Eintrag in `QUELLEN` ergänzen. Weicht das Abrufdatum einer Quelle von `ABGERUFEN` ab, kommt es als dritter Wert dazu.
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

## Bekannte Schwächen der Daten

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
