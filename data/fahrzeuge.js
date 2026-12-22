// Datenquelle für site/fahrzeuge.json. Hier ändern, dann `npm run daten` ausführen.
//
// QUELLEN   Kürzel -> [Adresse, Art, Abrufdatum falls abweichend]
//           Art: hersteller | euroncap | sekundaer (Presse, Portale, Wikipedia) | evdb (data/evdb)
// NCAP      Kürzel -> [Adresse, Testjahr, vier Teilwerte]
// MODELLE   Eine Zeile je Variante. Alle Felder gelten als belegt durch `basis`, außer
//           von: { feld: 'quelle' }  andere Quelle        schaetz: 'feld feld'  geschätzt oder ohne Beleg
//           Beides geht am Modell und an der Variante, die Variante gewinnt.
// `wltp_km` ist der höchste Wert, den der Hersteller für die Variante nennt (kleine Räder, kaum Extras).
// Ohne `stirnflaeche_m2` rechnet das Skript 0,85 x Breite x Höhe und markiert den Wert als geschätzt.

// Nachlass des Herstellers je Variante, ohne staatliche Förderung. Quelle und Ende der Aktion gelten je Marke.
// BYD wirbt mit Barpreisen, in denen zusätzlich 6.000 € Höchstförderung stecken. Hier steht nur BYDs eigener Anteil.
// Die BYD-Werte stehen im Konfigurator (Feld saleDiscount). Händler und Presse nennen für einzelne Modelle andere Beträge.
// Für BMW, Hyundai, Mercedes und Tesla war am 22.12.2026 kein allgemeiner Kaufbonus zu finden (Leasing und Zinsaktionen zählen nicht).
export const BONUS = {
  BYD: { bis: '2026-12-31', quelle: basis => basis.replace('byd-', 'k-') },
  VW: { bis: '2026-12-31', quelle: () => 'vw-bonus' },
};

export const ABGERUFEN = '2026-12-22';

const N = 'https://newsroom.bmwgroup.com/global/de/', B = 'https://www.bmw.de/de/neufahrzeuge/', H = 'https://www.hyundai.com/de/de/preislisten/', HN = 'https://www.hyundai.news/de/';
const V = m => [`https://www.volkswagen.de/de/modelle/${m}.html/__ui/technische-daten.app`, 'hersteller'], Y = 'https://www.byd.com/material/', YE = Y + '__EU/byd-site/de/preview/', YP = Y + 'byd-site/de/preview/';
const K = 'https://www.byd.com/de/konfiguration/', AD = 'https://www.adac.de/rund-ums-fahrzeug/autokatalog/marken-modelle/', W = 'https://de.wikipedia.org/wiki/', h = u => [u, 'hersteller'], s = u => [u, 'sekundaer'];

export const QUELLEN = {
  evdb: ['https://github.com/gaia-charge/evdb/tree/173aaf5ae7720631f5dd9b50084afdac0ef41b24', 'evdb'],
  // BMW. Preislisten und Datenblätter aus dem Newsroom, Technik von bmw.de
  'bmw-4er-preise': h(N + 'das-bmw-4er-gran-coupe---preisliste-fuer-deutschland_20260724151112929/'), 'bmw-i4-blatt': h(N + 'technische-daten---bmw-i4-gueltig-ab-juli-2024/'),
  'bmw-5l-preise': h(N + 'die-bmw-5er-limousine---preisliste-fuer-deutschland_20261020084912278/'), 'bmw-5l-blatt': h(N + 'technische-daten-bmw-5er-limousine-gueltig-ab-032025/'), 'bmw-i5': h(B + 'bmw-i/i5/bmw-i5-technische-daten.html'),
  'bmw-5t-preise': h(N + 'der-bmw-5er-touring---preisliste-fuer-deutschland_20261020084911803/'), 'bmw-5t-blatt': h(N + 'technische-daten-bmw-5er-touring-gueltig-ab-032025/'), 'bmw-i5t': h(B + 'bmw-i/i5/bmw-i5-touring-technische-daten.html'),
  'bmw-7er-preise': h(N + 'der-bmw-7er---preisliste-fuer-deutschland_20261020084913288/'), 'bmw-7er-blatt': h(N + 'technische-daten-bmw-7er-limousine-gueltig-ab-052026/'),
  'bmw-x1-preise': h(N + 'der-bmw-x1---preisliste-fuer-deutschland_20260724151043595/'), 'bmw-ix1-blatt': h(N + 'technische-daten-bmw-ix1-xdrive30-gueltig-ab-112022/'), 'bmw-ix1': h(B + 'bmw-i/ix1/bmw-ix1-technische-daten.html'),
  'bmw-x2-preise': h(N + 'der-bmw-x2---preisliste-fuer-deutschland_20260724151046027/'), 'bmw-ix2-blatt': h(N + 'technische-daten-bmw-ix2-edrive20-gueltig-ab-032024/'), 'bmw-ix2': h(B + 'bmw-i/ix2/bmw-ix2-technische-daten.html'),
  'bmw-ix3-preise': h(N + 'der-neue-bmw-ix3---preisliste-fuer-deutschland_20260724151044756/'), 'bmw-ix3-blatt': h(N + 'der-anfang-einer-aera-der-neue-bmw-ix3_20261020085039302/'), 'bmw-ix3': h(B + 'x/ix3/bmw-ix3-technische-daten.html'),
  'bmw-ix-preise': h(N + 'der-bmw-ix---preisliste-fuer-deutschland/'), 'bmw-ix': h(B + 'bmw-i/ix/bmw-ix-technische-daten.html'), 'bmw-i3': h(B + '3er/limousine/bmw-i3-limousine-technische-daten.html'),
  'bmw-x5-blatt': h(N + 'der-neue-bmw-x5_20261020084916438/'),
  'evguru-i3': s('https://ev.guru/de-de/magazin/bmw-i3-ix3-neue-klasse-vergleich/'), 'vm-i3': s('https://vision-mobility.de/elektroauto/mittelklasse/bmw-i3-50-xdrive-voll-elektrisch-65900-euro-reichweite-715-km-469-ps-bestellbar-392362.html'),
  'adac-i3': s(AD + 'bmw/i3/na0-za0/350340/'), 'adac-ix5': s(AD + 'bmw/ix5/g65/351775/'),
  // Hyundai. Preislisten enthalten auch die Technik
  'hy-inster': h(H + 'inster.html'), 'hy-ioniq3': h(H + 'ioniq-3.html'), 'hy-kona': h(H + 'kona-elektro.html'), 'hy-ioniq5': h(H + 'ioniq-5.html'), 'hy-ioniq5n': h(H + 'ioniq-5-n.html'),
  'hy-ioniq6': h(H + 'ioniq-6.html'), 'hy-ioniq6n': h(H + 'ioniq-6-n.html'), 'hy-ioniq9': h(H + 'ioniq-9.html'),
  'hn-inster': h(HN + 'modelle/alternative-antriebe/inster/pressemappe/hyundai-inster-pressetext-modelljahr-27.html'), 'hn-ioniq3': h(HN + 'modelle/alternative-antriebe/ioniq-3/pressemappe/hyundai-ioniq-3-der-elektrische-aero-hatchback.html'),
  'hn-ioniq6': h(HN + 'modelle/alternative-antriebe/ioniq-6/pressemappe/hyundai-ioniq-6-pressetext.html'), 'hn-ioniq9': h(HN + 'modelle/alternative-antriebe/ioniq-9/pressemappe/hyundai-ioniq-9-pressetext-lang.html'),
  'cw-ioniq3': s('https://www.carwow.de/hyundai/ioniq-3/technische-daten'), 'adac-kona': s(AD + 'hyundai/kona/2generation/350838/'), 'adac-ioniq5n': s(AD + 'hyundai/ioniq-5/1generation-facelift/331077/'),
  'adac-ioniq6': s(AD + 'hyundai/ioniq-6/1generation-facelift/348389/'), 'adac-ioniq9': s(AD + 'hyundai/ioniq-9/1generation/337751/'),
  // VW
  'vw-bonus': h('https://www.volkswagen.de/de/angebote-und-produkte/aktuelle-angebote.html/__layer/layers/angebote-und-produkte/aktuelle_angebote/id--kaufpraemie-tabelle-q4-2026/master1/master.layer'),
  'vw-polo': V('id-polo'), 'vw-cross': V('id-cross'), 'vw-id3': V('der-neue-id3-neo'), 'vw-tiguan': V('id-tiguan'), 'vw-id7': V('id7'), 'vw-id7t': V('id-7-tourer'),
  'vwn-polo': h('https://www.volkswagen-newsroom.com/de/der-neue-id-polo-international-media-drive-20668/exterieur-design-und-dimensionen-20673'), 'vwn-tiguan': h('https://www.volkswagen-newsroom.com/de/volkswagen-id-tiguan-ki-optimierte-faktenversion-20806'),
  'eadb-polo': s('https://elektroautodatenbank.com/auto/volkswagen-id-polo-life-155-kw'), 'em-cross': s('https://www.europe-mobile.de/blog-reimport-ratgeber/vw-id-cross-2026-preis-reichweite-marktstart'),
  'iev-id3': s('https://insideevs.de/news/793140/vw-id3-neo-daten-preise/'), 'ams-tiguan': s('https://www.auto-motor-und-sport.de/elektroauto/sechs-monate-lieferzeit-vw-id-tiguan-preise-varianten-dienstwagen/'),
  'vm-id7': s('https://vision-mobility.de/elektroauto/obere-mittelklasse/volkswagen-id-7-pro-s-voll-elektrisch-59495-euro-reichweite-525-km-286-ps-bestellbar-391169.html'), 'adac-id7t': s(AD + 'vw/id7/1generation/333592/'), 'wp-id7': s(W + 'VW_ID.7'),
  // BYD. Preise aus dem Konfigurator, Technik aus den Broschüren
  'byd-surf': h(YE + 'DOLPHIN-SURF-2026_Brochure_DE.pdf'), 'byd-atto2': h(YE + '261090_ATTO_2_Brochure_DE.pdf'), 'byd-dolphin': h(YE + 'DOLPHIN_Brochure_DE.pdf'), 'byd-atto3': h(YP + 'ATTO_3_Evo_Brochure.pdf'), 'byd-seal': h(YP + 'SEAL_2026_Brochure_DE.pdf'), 'byd-sealion7': h(YP + '260617_BYD_Leaflet_SEALION_7.pdf'),
  'k-surf': h(K + 'dolphin-surf'), 'k-atto2': h(K + 'atto-2'), 'k-dolphin': h(K + 'dolphin'), 'k-atto3': h(K + 'atto-3-evo'), 'k-seal': h(K + 'seal'), 'k-sealion7': h(K + 'sealion-7'),
  // Tesla und Mercedes sperren automatische Abrufe, daher nur Sekundärquellen
  'lkc-tesla': s('https://www.leasingkostencheck.de/tesla-leasing/preise/'), 'mst-m3': s('https://www.motorsport-total.com/auto/tesla/model-3/technische-daten'), 'wp-m3': s(W + 'Tesla_Model_3'), 'wp-my': s(W + 'Tesla_Model_Y'), 'adac-my': s(AD + 'tesla/model-y/1generation-facelift/348257/'),
  'wp-cla': s(W + 'Mercedes-Benz_Baureihe_174/178'), 'kfz-cla': s('https://kfzpick.de/webstories/2026-mercedes-benz-cla/'), 'adac-cla': s(AD + 'mercedes-benz/cla/174/340258/'), 'oe-cla': s('https://www.oeamtc.at/autotouring/auto/mercedes-benz-cla-im-test-84991707'), 'jes-cw': s('https://jesmb.de/33595/'),
  'vm-clasb': s('https://vision-mobility.de/elektroauto/mittelklasse/mercedes-benz-cla-shooting-brake-250-voll-elektrisch-57096-euro-reichweite-580-km-272-ps-bestellbar-388745.html'),
  'adac-glb': s(AD + 'mercedes-benz/glb/244-248/347750/'), 'adac-glb350': s(AD + 'mercedes-benz/glb/244-248/347751/'), 'wp-glc': s(W + 'Mercedes-Benz_X_540'), 'az-glc': s('https://www.autozeitung.de/mercedes-glc-eq-modellpalette-erweitert-news-300924.html'),
  'eco-glc': s('https://ecomento.de/2025/10/21/mercedes-glc-400-4matic-mit-eq-technologie-fuer-71281-euro-bestellbar/'), 'adac-glc': s(AD + 'mercedes-benz/glc/540/343929/'), 'wp-c': s(W + 'Mercedes-Benz_W_520'), 'mbp-c': s('https://mbpassion.de/2026/05/c-400-4matic-eq-startet-bei-67-71100-euro/'),
};

const EN = 'https://www.euroncap.com/assessments/';
// Bis 2025: Erwachsene, Kinder, Passanten, Assistenz. Ab 2026: sicheres Fahren, Unfallvermeidung, Aufprallschutz, Rettung.
export const NCAP = {
  '5er': ['bmw/5+series/1032/', 2023, [89, 85, 86, 78]], i4: ['bmw/i4/0958/', 2022, [87, 87, 71, 64]], ix: ['bmw/ix/0883/', 2021, [91, 87, 73, 81]], x1: ['bmw/x1/0997/', 2022, [86, 89, 76, 92]], x2: ['bmw/x2/1065/', 2022, [85, 88, 76, 92]], ix3: ['bmw/ix3/1232/', 2026, [73, 83, 86, 95]],
  dolphin: ['byd/dolphin/1040/', 2023, [89, 87, 85, 79]], surf: ['byd/dolphin+surf/1209/', 2025, [82, 86, 76, 77]], seal: ['byd/seal/1044/', 2023, [89, 87, 82, 76]], sealion7: ['byd/sealion+7/1117/', 2025, [87, 93, 76, 79]],
  inster: ['hyundai/inster/1200/', 2025, [70, 81, 70, 67]], ioniq3: ['hyundai/ioniq+3/1276/', 2026, [69, 78, 87, 94]], ioniq5: ['hyundai/ioniq+5/0893/', 2021, [88, 86, 63, 88]], ioniq6: ['hyundai/ioniq+6/0952/', 2022, [97, 87, 66, 90]], ioniq9: ['hyundai/ioniq+9/1157/', 2025, [84, 87, 77, 83]], kona: ['hyundai/kona/1051/', 2023, [80, 83, 64, 60]],
  cla: ['mercedes-benz/cla/1108/', 2025, [94, 89, 93, 85]], m3: ['tesla/model+3/1110/', 2025, [90, 93, 89, 87]], my: ['tesla/model+y/1181/', 2025, [91, 93, 86, 92]],
  id3: ['volkswagen/id.3/1101/', 2025, [86, 87, 78, 76]], id4: ['volkswagen/id.4/1116/', 2025, [89, 87, 84, 76]], id7: ['volkswagen/id.7/1025/', 2023, [95, 88, 83, 80]], polo: ['volkswagen/id.polo/1243/', 2026, [55, 65, 91, 95]], cross: ['volkswagen/id.cross/1252/', 2026, [55, 65, 90, 95]],
};
for (const x of Object.values(NCAP)) x[0] = EN + x[0];

// Spalten je Variante: Name, Preis, kWh netto, WLTP km, Vmax, 0-100 s, DC 10-80 min, Anhängelast kg, { Abweichungen }
export const MODELLE = [
  // ---------- BMW ----------
  { marke: 'BMW', modell: 'i3', basis: 'bmw-i3', masse: [4760, 1865, 1480], kofferraum_l: 420, cw: 0.21, wendekreis_m: 12.2, isofix: 2, waermepumpe: true, ncap: null, von: { cw: 'adac-i3', wendekreis_m: 'adac-i3' }, schaetz: 'isofix waermepumpe', varianten: [
    ['40 xDrive', 59900, 82.8, 710, 200, 5.4, 21, 1800, { von: { preis_eur: 'evguru-i3' } }],
    ['50 xDrive', 65900, 108.7, 912, 200, 4.7, 21, 1800, { von: { preis_eur: 'vm-i3' } }] ] },
  { marke: 'BMW', modell: 'i4', basis: 'bmw-4er-preise', masse: [4783, 1852, 1448], kofferraum_l: 470, cw: 0.24, stirnflaeche_m2: 2.31, wendekreis_m: 12.5, isofix: 2, waermepumpe: true, ncap: 'i4', von: { cw: 'bmw-i4-blatt', stirnflaeche_m2: 'bmw-i4-blatt', wendekreis_m: 'bmw-i4-blatt', laenge_mm: 'bmw-i4-blatt' }, schaetz: 'isofix waermepumpe', varianten: [
    ['eDrive35', 58200, 67.1, 514, 190, 6.0, 32, 1600], ['eDrive40', 61300, 81.3, 613, 190, 5.6, 30, 1600], ['xDrive40', 64800, 81.3, 546, 200, 5.1, 30, 1600], ['M60 xDrive', 73700, 81.1, 551, 225, 3.7, 30, 1600, { schaetz: 'cw' }] ] },
  { marke: 'BMW', modell: 'i5 Limousine', basis: 'bmw-i5', masse: [5060, 1900, 1515], kofferraum_l: 490, cw: 0.23, stirnflaeche_m2: 2.49, wendekreis_m: 11.8, isofix: 2, waermepumpe: true, ncap: '5er', von: { preis_eur: 'bmw-5l-preise', cw: 'bmw-5l-blatt', stirnflaeche_m2: 'bmw-5l-blatt', wendekreis_m: 'bmw-5l-blatt', anhaengelast_kg: 'bmw-5l-blatt' }, schaetz: 'isofix waermepumpe', varianten: [
    ['eDrive40', 70900, 81.2, 627, 193, 6.0, 30, 1500, { wendekreis_m: 12.3 }], ['xDrive40', 76300, 81.2, 581, 215, 5.4, 30, 2000], ['M60 xDrive', 100200, 81.2, 539, 230, 3.8, 30, 2000, { wendekreis_m: 11.9, cw: 0.25 }] ] },
  { marke: 'BMW', modell: 'i5 Touring', basis: 'bmw-i5t', masse: [5060, 1900, 1515], kofferraum_l: 570, cw: 0.24, stirnflaeche_m2: 2.5, wendekreis_m: 11.8, isofix: 2, waermepumpe: true, ncap: '5er', von: { preis_eur: 'bmw-5t-preise', cw: 'bmw-5t-blatt', stirnflaeche_m2: 'bmw-5t-blatt', wendekreis_m: 'bmw-5t-blatt', anhaengelast_kg: 'bmw-5t-blatt', dc_10_80_min: 'bmw-5t-preise' }, schaetz: 'isofix waermepumpe', varianten: [
    ['eDrive40', 72900, 81.2, 602, 193, 6.1, 30, 1500, { wendekreis_m: 12.3 }], ['xDrive40', 78300, 81.2, 561, 215, 5.5, 30, 2000], ['M60 xDrive', 102200, 81.2, 522, 230, 3.9, 30, 2000, { wendekreis_m: 11.9, cw: 0.25 }] ] },
  { marke: 'BMW', modell: 'i7', basis: 'bmw-7er-preise', masse: [5395, 1950, 1558], kofferraum_l: 500, cw: 0.24, stirnflaeche_m2: 2.63, wendekreis_m: 13.1, isofix: 2, waermepumpe: true, ncap: null, von: { cw: 'bmw-7er-blatt', stirnflaeche_m2: 'bmw-7er-blatt', wendekreis_m: 'bmw-7er-blatt', laenge_mm: 'bmw-7er-blatt' }, schaetz: 'isofix waermepumpe', varianten: [
    ['50 xDrive', 121400, 112.5, 726, 210, 5.5, 28, 2000], ['60 xDrive', 140100, 112.5, 725, 240, 4.8, 28, 2000], ['M70 xDrive', 182400, 112.4, 686, 250, 3.8, 28, 0] ] },
  { marke: 'BMW', modell: 'iX1', basis: 'bmw-ix1', masse: [4500, 1845, 1616], kofferraum_l: 490, cw: 0.26, wendekreis_m: 11.9, isofix: 3, waermepumpe: true, ncap: 'x1', von: { preis_eur: 'bmw-x1-preise', isofix: 'bmw-x1-preise', cw: 'bmw-ix1-blatt', wendekreis_m: 'bmw-ix1-blatt' }, schaetz: 'waermepumpe', varianten: [
    ['eDrive20', 49400, 65.2, 516, 170, 8.6, 29, 750, { schaetz: 'cw wendekreis_m' }], ['xDrive30', 56600, 65, 469, 180, 5.6, 29, 1200] ] },
  { marke: 'BMW', modell: 'iX2', basis: 'bmw-ix2', masse: [4554, 1845, 1560], kofferraum_l: 525, cw: 0.25, wendekreis_m: 11.9, isofix: 3, waermepumpe: true, ncap: 'x2', von: { preis_eur: 'bmw-x2-preise', isofix: 'bmw-x2-preise', cw: 'bmw-ix2-blatt', wendekreis_m: 'bmw-ix2-blatt' }, schaetz: 'waermepumpe', varianten: [
    ['eDrive20', 51000, 65.2, 516, 170, 8.6, 29, 750], ['xDrive30', 58100, 65, 479, 180, 5.6, 29, 1200, { schaetz: 'cw wendekreis_m' }] ] },
  { marke: 'BMW', modell: 'iX3', basis: 'bmw-ix3', masse: [4782, 1895, 1635], kofferraum_l: 520, cw: 0.24, stirnflaeche_m2: 2.62, wendekreis_m: 12.1, isofix: 2, waermepumpe: true, ncap: 'ix3', von: { preis_eur: 'bmw-ix3-preise', isofix: 'bmw-ix3-preise', waermepumpe: 'bmw-ix3-preise', cw: 'bmw-ix3-blatt', stirnflaeche_m2: 'bmw-ix3-blatt', wendekreis_m: 'bmw-ix3-blatt' }, varianten: [
    ['40', 63400, 82.6, 645, 200, 5.9, 21, 2000, { schaetz: 'cw wendekreis_m' }], ['40 xDrive', 65900, 82.6, 621, 200, 5.6, 21, 2000, { von: { preis_eur: 'evguru-i3' }, schaetz: 'cw wendekreis_m' }], ['50 xDrive', 70900, 108.7, 806, 210, 4.9, 21, 2000] ] },
  { marke: 'BMW', modell: 'iX', basis: 'bmw-ix', masse: [4965, 1970, 1695], kofferraum_l: 500, cw: 0.25, wendekreis_m: 12.8, isofix: 2, waermepumpe: true, ncap: 'ix', von: { preis_eur: 'bmw-ix-preise', isofix: 'bmw-ix-preise', cw: 'evdb' }, schaetz: 'waermepumpe wendekreis_m', varianten: [
    ['xDrive45', 83500, 94.8, 602, 200, 5.1, 34, 2500], ['xDrive60', 99900, 109.1, 701, 200, 4.6, 35, 2500], ['M70 xDrive', 126500, 108.9, 600, 250, 3.8, 35, 2500] ] },
  { marke: 'BMW', modell: 'iX5', basis: 'bmw-x5-blatt', masse: [4994, 2000, 1748], kofferraum_l: 655, cw: 0.28, stirnflaeche_m2: 2.98, wendekreis_m: 12.8, isofix: 2, waermepumpe: true, ncap: null, schaetz: 'isofix waermepumpe', varianten: [
    ['60 xDrive', 102800, 141.2, 850, 210, 4.6, 22, 2700, { von: { preis_eur: 'adac-ix5' } }] ] },
  // ---------- BYD. Broschüren nennen eine Kapazität ohne "netto", daher geschätzt ----------
  { marke: 'BYD', modell: 'Dolphin Surf', bonus: [3500, 5000, 7500], basis: 'byd-surf', masse: [3990, 1720, 1590], kofferraum_l: 308, cw: 0.3, wendekreis_m: 9.9, sitze: 4, isofix: 3, waermepumpe: false, ncap: 'surf', von: { preis_eur: 'k-surf' }, schaetz: 'cw batterie_netto_kwh anhaengelast_kg waermepumpe', varianten: [
    ['Active 30 kWh', 23490, 30, 220, 150, 11.1, 29, 0], ['Boost 43 kWh', 27490, 43.2, 322, 150, 12.1, 31, 0], ['Comfort 43 kWh', 31490, 43.2, 310, 150, 9.1, 31, 0] ] },
  { marke: 'BYD', modell: 'Atto 2', bonus: [10000], basis: 'byd-atto2', masse: [4310, 1830, 1675], kofferraum_l: 450, cw: 0.3, wendekreis_m: 10.5, isofix: 2, waermepumpe: true, ncap: null, von: { preis_eur: 'k-atto2', cw: 'evdb' }, schaetz: 'batterie_netto_kwh', varianten: [
    ['Comfort 65 kWh', 41990, 64.8, 430, 160, 7.9, 25, 750] ] },
  { marke: 'BYD', modell: 'Dolphin', bonus: [6750], basis: 'byd-dolphin', masse: [4290, 1770, 1570], kofferraum_l: 345, cw: 0.28, wendekreis_m: 10.5, isofix: 3, waermepumpe: true, ncap: 'dolphin', von: { preis_eur: 'k-dolphin', dc_10_80_min: 'k-dolphin', cw: 'evdb' }, schaetz: 'batterie_netto_kwh anhaengelast_kg', varianten: [
    ['Comfort 60 kWh', 33990, 60.4, 427, 160, 7.0, 36, 0] ] },
  { marke: 'BYD', modell: 'Atto 3 Evo', bonus: [9000, 12000], basis: 'byd-atto3', masse: [4455, 1875, 1615], kofferraum_l: 490, cw: 0.29, wendekreis_m: 10.8, isofix: 3, waermepumpe: true, ncap: null, von: { preis_eur: 'k-atto3' }, schaetz: 'cw batterie_netto_kwh', varianten: [
    ['Design 75 kWh', 44990, 74.8, 510, 180, 5.5, 25, 1500], ['Excellence AWD', 50990, 74.8, 470, 200, 3.9, 25, 1500] ] },
  { marke: 'BYD', modell: 'Seal', bonus: [11000, 10000, 11000], basis: 'byd-seal', masse: [4800, 1875, 1460], kofferraum_l: 485, cw: 0.219, wendekreis_m: 11.4, isofix: 3, waermepumpe: true, ncap: 'seal', von: { preis_eur: 'k-seal' }, schaetz: 'batterie_netto_kwh', varianten: [
    ['Comfort 61 kWh', 47990, 61.4, 460, 220, 7.5, 37, 750], ['Design 83 kWh', 49990, 82.5, 570, 180, 5.9, 37, 1500, { schaetz: 'anhaengelast_kg' }], ['Excellence AWD', 53990, 82.5, 520, 180, 3.8, 37, 1500] ] },
  { marke: 'BYD', modell: 'Sealion 7', bonus: [9000, 10000, 13000], basis: 'byd-sealion7', masse: [4830, 1925, 1620], kofferraum_l: 520, cw: 0.258, wendekreis_m: 11.7, isofix: 3, waermepumpe: true, ncap: 'sealion7', von: { preis_eur: 'k-sealion7', cw: 'evdb' }, schaetz: 'batterie_netto_kwh', varianten: [
    ['Comfort 83 kWh', 49990, 82.5, 482, 215, 6.7, 32, 750], ['Design AWD', 55990, 82.5, 456, 215, 4.5, 32, 1500], ['Excellence AWD', 60990, 91.3, 502, 215, 4.5, 24, 1500] ] },
  // ---------- Hyundai. Preislisten nennen Nennkapazität, netto daher aus evdb oder geschätzt ----------
  { marke: 'Hyundai', modell: 'Inster', basis: 'hy-inster', masse: [3825, 1610, 1575], kofferraum_l: 280, cw: 0.309, wendekreis_m: 10.9, sitze: 4, isofix: 2, waermepumpe: false, ncap: 'inster', von: { cw: 'hn-inster', batterie_netto_kwh: 'evdb' }, schaetz: 'wendekreis_m', varianten: [
    ['42 kWh', 24650, 42, 327, 140, 11.7, 30, 0], ['49 kWh', 26150, 49, 370, 150, 10.6, 30, 0] ] },
  { marke: 'Hyundai', modell: 'Ioniq 3', basis: 'hy-ioniq3', masse: [4155, 1800, 1505], kofferraum_l: 441, cw: 0.263, wendekreis_m: 11.98, isofix: 2, waermepumpe: false, ncap: 'ioniq3', von: { cw: 'hn-ioniq3', wendekreis_m: 'cw-ioniq3' }, schaetz: 'batterie_netto_kwh', varianten: [
    ['42 kWh', 28950, 42, 344, 170, 8.7, 29, 750], ['61 kWh', 32950, 61, 497, 170, 9.5, 30, 750] ] },
  { marke: 'Hyundai', modell: 'Kona Elektro', basis: 'hy-kona', masse: [4355, 1825, 1580], kofferraum_l: 466, cw: 0.27, wendekreis_m: 10.6, isofix: 2, waermepumpe: false, ncap: 'kona', von: { cw: 'evdb', batterie_netto_kwh: 'evdb', wendekreis_m: 'adac-kona' }, varianten: [
    ['49 kWh', 38340, 48.4, 380, 162, 9.9, 38.5, 300], ['65 kWh', 41340, 65.4, 510, 172, 8.1, 38.5, 750] ] },
  { marke: 'Hyundai', modell: 'Ioniq 5', basis: 'hy-ioniq5', masse: [4655, 1890, 1605], kofferraum_l: 520, cw: 0.288, wendekreis_m: 12, isofix: 2, waermepumpe: true, ncap: 'ioniq5', von: { cw: 'evdb', batterie_netto_kwh: 'evdb', wendekreis_m: 'adac-ioniq5n' }, schaetz: 'waermepumpe', varianten: [
    ['63 kWh', 45750, 60, 440, 185, 8.5, 18, 750, { waermepumpe: false, von: { waermepumpe: 'hy-ioniq5' }, schaetz: 'batterie_netto_kwh' }], ['84 kWh', 54100, 80, 570, 185, 7.5, 18, 1600], ['84 kWh AWD', 61650, 80, 546, 185, 5.3, 18, 1600] ] },
  { marke: 'Hyundai', modell: 'Ioniq 5 N', basis: 'hy-ioniq5n', masse: [4715, 1940, 1585], kofferraum_l: 480, cw: 0.31, wendekreis_m: 12, isofix: 2, waermepumpe: true, ncap: 'ioniq5', von: { batterie_netto_kwh: 'evdb', wendekreis_m: 'adac-ioniq5n' }, schaetz: 'cw waermepumpe', varianten: [
    ['84 kWh', 76500, 80, 448, 260, 3.5, 18, 0] ] },
  { marke: 'Hyundai', modell: 'Ioniq 6', basis: 'hy-ioniq6', masse: [4925, 1880, 1495], kofferraum_l: 401, cw: 0.21, wendekreis_m: 11.8, isofix: 2, waermepumpe: true, ncap: 'ioniq6', von: { cw: 'hn-ioniq6', batterie_netto_kwh: 'evdb', wendekreis_m: 'adac-ioniq6' }, schaetz: 'waermepumpe', varianten: [
    ['63 kWh', 45750, 60, 521, 185, 8.3, 18, 750, { waermepumpe: false, von: { waermepumpe: 'hy-ioniq6' }, schaetz: 'batterie_netto_kwh' }], ['84 kWh', 55600, 80, 680, 185, 7.4, 18, 1500], ['84 kWh AWD', 61650, 80, 650, 185, 5.1, 18, 1500] ] },
  { marke: 'Hyundai', modell: 'Ioniq 6 N', basis: 'hy-ioniq6n', masse: [4935, 1940, 1495], kofferraum_l: 371, cw: 0.27, wendekreis_m: 11.8, isofix: 2, waermepumpe: true, ncap: 'ioniq6', von: { batterie_netto_kwh: 'evdb' }, schaetz: 'cw wendekreis_m', varianten: [
    ['84 kWh', 76500, 80, 487, 257, 3.4, 18, 0] ] },
  // Kofferraum hinter der 2. Reihe, damit er mit Fünfsitzern vergleichbar ist. Mit 3. Reihe sind es 338 l.
  { marke: 'Hyundai', modell: 'Ioniq 9', basis: 'hy-ioniq9', masse: [5060, 1980, 1790], kofferraum_l: 908, cw: 0.26, wendekreis_m: 12.5, sitze: 7, isofix: 2, waermepumpe: true, ncap: 'ioniq9', von: { cw: 'hn-ioniq9', batterie_netto_kwh: 'evdb', wendekreis_m: 'adac-ioniq9' }, schaetz: 'isofix', varianten: [
    ['110 kWh', 70850, 110.3, 620, 190, 9.4, 24, 1600], ['110 kWh AWD', 82850, 110.3, 606, 200, 6.7, 24, 2500], ['Performance AWD', 88100, 110.3, 600, 200, 5.2, 24, 2500] ] },
  // ---------- Mercedes ----------
  { marke: 'Mercedes', modell: 'CLA', basis: 'wp-cla', masse: [4723, 1855, 1468], kofferraum_l: 405, cw: 0.21, wendekreis_m: 11.2, isofix: 2, waermepumpe: true, ncap: 'cla', von: { cw: 'jes-cw', wendekreis_m: 'adac-cla', dc_10_80_min: 'oe-cla' }, schaetz: 'isofix waermepumpe', varianten: [
    ['200', 49421, 58, 541, 210, 7.5, 22, 1500, { von: { preis_eur: 'kfz-cla' }, schaetz: 'dc_10_80_min' }], ['250+', 55728, 85, 792, 210, 6.7, 22, 1500, { von: { preis_eur: 'adac-cla' } }], ['350 4MATIC', 60381, 85, 773, 210, 4.9, 22, 1500, { von: { preis_eur: 'kfz-cla' } }] ] },
  { marke: 'Mercedes', modell: 'CLA Shooting Brake', basis: 'wp-cla', masse: [4723, 1855, 1468], kofferraum_l: 455, cw: 0.23, wendekreis_m: 11.2, isofix: 2, waermepumpe: true, ncap: 'cla', von: { preis_eur: 'vm-clasb', cw: 'jes-cw', dc_10_80_min: 'oe-cla' }, schaetz: 'isofix waermepumpe wendekreis_m', varianten: [
    ['250+', 57096, 85, 768, 210, 6.8, 22, 1500] ] },
  { marke: 'Mercedes', modell: 'C-Klasse elektrisch', basis: 'wp-c', masse: [4883, 1892, 1503], kofferraum_l: 470, cw: 0.22, stirnflaeche_m2: 2.41, wendekreis_m: 12.1, isofix: 2, waermepumpe: true, ncap: null, von: { preis_eur: 'mbp-c', anhaengelast_kg: 'mbp-c', stirnflaeche_m2: 'jes-cw' }, schaetz: 'isofix waermepumpe wendekreis_m dc_10_80_min', varianten: [
    ['400 4MATIC', 67711, 94, 762, 210, 4.0, 22, 1800] ] },
  { marke: 'Mercedes', modell: 'GLB', basis: 'adac-glb', masse: [4732, 1861, 1687], kofferraum_l: 540, cw: 0.28, wendekreis_m: 11.8, isofix: 2, waermepumpe: true, ncap: null, schaetz: 'cw isofix waermepumpe dc_10_80_min', varianten: [
    ['250+', 59048, 85, 631, 210, 7.4, 22, 1500], ['350 4MATIC', 62178, 85, 614, 210, 5.5, 22, 2000, { von: { preis_eur: 'adac-glb350', beschleunigung_0_100_s: 'adac-glb350', wltp_km: 'evdb', anhaengelast_kg: 'evdb' } }] ] },
  { marke: 'Mercedes', modell: 'GLC elektrisch', basis: 'wp-glc', masse: [4845, 1913, 1644], kofferraum_l: 570, cw: 0.26, wendekreis_m: 12.1, isofix: 2, waermepumpe: true, ncap: null, von: { preis_eur: 'az-glc', cw: 'jes-cw', wendekreis_m: 'adac-glc' }, schaetz: 'isofix waermepumpe', varianten: [
    ['250', 64736, 85, 650, 210, 5.9, 22, 2200, { schaetz: 'dc_10_80_min' }], ['300 4MATIC', 68306, 85, 616, 210, 4.7, 22, 2400, { schaetz: 'dc_10_80_min' }], ['400 4MATIC', 71281, 94, 713, 210, 4.3, 22, 2400, { von: { preis_eur: 'eco-glc', wltp_km: 'eco-glc', dc_10_80_min: 'eco-glc' } }] ] },
  // ---------- Tesla. Kofferraum mit Unterflurfach ----------
  { marke: 'Tesla', modell: 'Model 3', basis: 'mst-m3', masse: [4720, 1850, 1441], kofferraum_l: 594, cw: 0.22, wendekreis_m: 11.7, isofix: 2, waermepumpe: true, ncap: 'm3', von: { preis_eur: 'lkc-tesla', wltp_km: 'lkc-tesla', anhaengelast_kg: 'evdb', wendekreis_m: 'wp-m3' }, schaetz: 'cw isofix waermepumpe dc_10_80_min', varianten: [
    ['RWD', 36990, 60, 572, 201, 6.2, 27, 1000], ['Premium RWD', 44990, 75, 750, 201, 5.2, 25, 1000, { schaetz: 'batterie_netto_kwh' }], ['Premium AWD', 49990, 75, 716, 201, 4.4, 25, 1000, { schaetz: 'batterie_netto_kwh' }], ['Performance', 58490, 75, 571, 262, 3.1, 25, 1000, { schaetz: 'batterie_netto_kwh' }] ] },
  { marke: 'Tesla', modell: 'Model Y', basis: 'adac-my', masse: [4797, 1920, 1624], kofferraum_l: 854, cw: 0.23, wendekreis_m: 12.1, isofix: 2, waermepumpe: true, ncap: 'my', von: { preis_eur: 'lkc-tesla', wltp_km: 'lkc-tesla', beschleunigung_0_100_s: 'lkc-tesla', vmax_kmh: 'lkc-tesla', kofferraum_l: 'wp-my', cw: 'wp-my', waermepumpe: 'wp-my' }, schaetz: 'isofix dc_10_80_min', varianten: [
    ['RWD', 39990, 60, 534, 201, 7.2, 30, 1600, { von: { batterie_netto_kwh: 'lkc-tesla' } }], ['Premium RWD', 50990, 75, 622, 201, 5.9, 27, 1600], ['Premium AWD', 53990, 75, 622, 201, 4.8, 27, 1600, { schaetz: 'wltp_km' }], ['Performance', 62990, 75, 580, 250, 3.5, 27, 1600, { schaetz: 'batterie_netto_kwh' }] ] },
  // ---------- VW. Wärmepumpe kostet Aufpreis ----------
  { marke: 'VW', modell: 'ID. Polo', bonus: [0, 1500, 1500], basis: 'vw-polo', masse: [4053, 1816, 1530], kofferraum_l: 441, cw: 0.264, wendekreis_m: 10.9, isofix: 2, waermepumpe: false, ncap: 'polo', von: { cw: 'vwn-polo' }, schaetz: 'isofix', varianten: [
    ['Trend 37 kWh', 24995, 37, 334, 160, 10.6, 23, 750, { bestellbar: false }], ['Life 37 kWh', 29195, 37, 331, 160, 9.5, 23, 750], ['Life 52 kWh', 33795, 52, 454, 160, 7.1, 24, 1200, { von: { preis_eur: 'eadb-polo' } }] ] },
  { marke: 'VW', modell: 'ID. Cross', bonus: [0, 2500], basis: 'vw-cross', masse: [4153, 1794, 1581], kofferraum_l: 475, cw: 0.28, wendekreis_m: 10.8, isofix: 2, waermepumpe: false, ncap: 'cross', schaetz: 'cw isofix waermepumpe', varianten: [
    ['Trend 37 kWh', 27995, 37, 324, 160, 11.0, 23, 750], ['Life 52 kWh', 36525, 52, 427, 160, 7.1, 24, 1200, { von: { preis_eur: 'em-cross' } }] ] },
  { marke: 'VW', modell: 'ID.3 Neo', bonus: [3000, 3000, 3000], basis: 'vw-id3', masse: [4265, 1809, 1561], kofferraum_l: 383, cw: 0.265, wendekreis_m: 10.2, isofix: 2, waermepumpe: false, ncap: 'id3', schaetz: 'cw isofix waermepumpe anhaengelast_kg ncap', varianten: [
    ['Trend 50 kWh', 33995, 50, 418, 160, 8.6, 24, 0], ['Life 58 kWh', 39195, 58, 494, 160, 8.0, 26, 0, { von: { preis_eur: 'iev-id3' } }], ['Life 79 kWh', 44995, 79, 631, 160, 7.1, 29, 0, { von: { preis_eur: 'iev-id3' } }] ] },
  { marke: 'VW', modell: 'ID. Tiguan', bonus: [4000, 4000, 4000], basis: 'vw-tiguan', masse: [4618, 1855, 1635], kofferraum_l: 534, cw: 0.26, wendekreis_m: 10.2, isofix: 2, waermepumpe: false, ncap: 'id4', von: { cw: 'vwn-tiguan' }, schaetz: 'isofix waermepumpe ncap', varianten: [
    ['Trend 58 kWh', 42695, 58, 455, 160, 8.5, 26, 1800], ['Life 77 kWh', 51350, 77, 607, 180, 6.6, 29, 2000, { von: { preis_eur: 'ams-tiguan' } }], ['Life 77 kWh 4MOTION', 53775, 77, 566, 180, 6.2, 29, 2000, { wendekreis_m: 11.6, von: { preis_eur: 'ams-tiguan' } }] ] },
  { marke: 'VW', modell: 'ID.7', bonus: [5000, 6000], basis: 'vw-id7', masse: [4961, 1862, 1536], kofferraum_l: 532, cw: 0.234, wendekreis_m: 10.9, isofix: 2, waermepumpe: false, ncap: 'id7', von: { cw: 'wp-id7' }, schaetz: 'isofix waermepumpe', varianten: [
    ['Pro 77 kWh', 54505, 77, 601, 180, 6.5, 27, 2000], ['Pro S 86 kWh', 59495, 86, 711, 180, 6.6, 26, 2000, { von: { preis_eur: 'vm-id7', beschleunigung_0_100_s: 'wp-id7', dc_10_80_min: 'wp-id7' } }] ] },
  { marke: 'VW', modell: 'ID.7 Tourer', bonus: [5000, 6000], basis: 'vw-id7t', masse: [4961, 1862, 1551], kofferraum_l: 605, cw: 0.242, wendekreis_m: 10.9, isofix: 2, waermepumpe: false, ncap: 'id7', von: { cw: 'wp-id7' }, schaetz: 'isofix waermepumpe', varianten: [
    ['Pro 77 kWh', 55305, 77, 588, 180, 6.6, 27, 2000], ['Pro S 86 kWh', 60295, 86, 690, 180, 6.7, 26, 2000, { von: { preis_eur: 'adac-id7t', beschleunigung_0_100_s: 'wp-id7', dc_10_80_min: 'wp-id7' } }] ] },
];
