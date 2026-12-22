// Restwerte für "5 Jahre, dann verkaufen". Gesammelt am 22.12.2026 aus Suchtreffern.
//
// MARKT  Händlerverkaufspreis aller E-Autos nach drei Jahren in % vom Listenpreis (DAT, September 2026).
// WERTE  Drei Jahre alt, in % vom Listenpreis: 'Marke Modell' oder 'Marke *' -> [Prozent, Quelle, Bezug].
//        Bezug 'prognose' = Bähr & Fess, Schwacke oder DAT. Bezug 'auktion' = Händlergebote von Aampere, dort liegt der Markt bei 48 %,
//        deshalb rechnet das Skript die Differenz auf MARKT um. Mehrere Zeilen je Modell werden gemittelt.
// Prognosen für dasselbe Modell liegen bis zu 16 Punkte auseinander. Deshalb zählt jeder Wert nur halb, die andere Hälfte ist MARKT.
// Den Verlauf über die Jahre (PHYSIK.wertverlauf in site/modell.js) teilen sich alle Autos.
export const MARKT = 51.7, MARKT_AUKTION = 48;

export const QUELLEN_RESTWERT = {
  'rw-dat': ['https://ecomento.de/2026/11/09/gebrauchtwagen-restwerte-von-elektroautos-steigen-diesel-verlieren/', 'sekundaer'],
  'rw-schwacke': ['https://ecomento.de/2026/10/15/wertmeister-2026-diese-elektroautos-sind-besonders-wertstabil-analyse/', 'sekundaer'],
  'rw-aampere': ['https://ecomento.de/2026/10/20/gebrauchte-e-autos-gewinnen-an-wert-china-marken-verlieren-aampere-ev-resale-index/', 'sekundaer'],
  'rw-ams': ['https://www.auto-motor-und-sport.de/tech-zukunft/alternative-antriebe/gebrauchte-elektroautos-gefragt-wie-nie-neue-auswertung-zeigt-steigende-preise/', 'sekundaer'], 'rw-hh': ['https://hh-autos.com/elektroauto-restwert-vergleich-china-deutschland/', 'sekundaer'],
  'rw-bf': ['https://ecomento.de/2026/07/23/wertstabile-elektroautos-5-prognosen-von-restwert-experten/', 'sekundaer'],
  'rw-dmt': ['https://www.dmt-puls.de/news/restwerte-chinesische-e-autos-unter-druck/', 'sekundaer'],
};

export const WERTE = {
  'BMW iX3': [[57.7, 'rw-schwacke', 'prognose']],
  'BMW i4': [[43, 'rw-ams', 'auktion']],
  'BMW iX': [[36.3, 'rw-hh', 'auktion']],
  // Der Wert gilt für alle chinesischen Marken zusammen.
  'BYD *': [[41.2, 'rw-ams', 'auktion']],
  'MG *': [[41.2, 'rw-ams', 'auktion']],
  'Xpeng *': [[41.2, 'rw-ams', 'auktion']],
  'Leapmotor *': [[41.2, 'rw-ams', 'auktion']],
  'Audi A6 Avant e-tron': [[51.4, 'rw-schwacke', 'prognose']],
  'Mini Aceman': [[51.4, 'rw-schwacke', 'prognose']],
  'Hyundai Ioniq 5': [[48.4, 'rw-hh', 'auktion']],
  'Hyundai Ioniq 6': [[48, 'rw-dmt', 'prognose']],
  'Tesla Model 3': [[53, 'rw-bf', 'prognose'], [57.6, 'rw-aampere', 'auktion']],
  'Tesla Model Y': [[56, 'rw-bf', 'prognose'], [55.9, 'rw-aampere', 'auktion']],
};
