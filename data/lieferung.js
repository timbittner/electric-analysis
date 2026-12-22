// Lieferzeiten der Neuwagen ab Werk, gesammelt am 22.12.2026 aus Suchtreffern. Zahlen ohne Datum sind weggelassen.
//
// monate   [Quelle, von, bis, Stand, id?]. Mit id gilt die Zeile nur für diese Variante, zusätzlich zu den allgemeinen Zeilen.
// bestand  Nicht mehr bestellbar, nur noch Autos beim Händler: [Quelle, Stand]
// ab       Bestellbar, aber noch nicht ausgeliefert: Monat der ersten Übergaben
// lager    Sofort verfügbare Neuwagen: [Anzahl, Quelle, Stand]. Gezählt hat ein Portal, die Zahl ändert sich täglich.
const CARWOW = 'https://www.carwow.de/ratgeber/elektroauto/lieferzeiten-elektroautos', FINN = 'https://www.finn.com/de-DE/auto/elektro/lieferzeiten-e-autos';
const EAL = 'https://e-auto-lieferzeit.de/', LUD = 'https://www.ludego.com/';

export const LIEFERUNG = {
  'BMW i3': { monate: [[CARWOW, 3, 4, '2026-12'], [FINN, 3, 4, '2026-12'], [EAL + 'lieferzeit/bmw/i3/', 5, 5, '2026-11'], [LUD + 'bmw/bmw-i3/', 5, 6, '2026-12']] },
  'BMW i4': { bestand: ['https://www.bmwblog.com/2026/12/20/bmw-i4-removed-configurator-europe/', '2026-12'] },
  'BMW i5 Limousine': { monate: [[CARWOW, 2, 6, '2026-12'], [FINN, 2, 6, '2026-12'], [EAL, 4, 4, '2026-12']] },
  'BMW i5 Touring': { monate: [[CARWOW, 2, 6, '2026-12'], [FINN, 2, 6, '2026-12'], [EAL, 4, 4, '2026-12']] },
  'BMW i7': { monate: [[CARWOW, 3, 4, '2026-12'], [FINN, 3, 4, '2026-12'], [EAL, 5, 5, '2026-12']] },
  'BMW iX1': { monate: [[CARWOW, 3, 6, '2026-12'], [FINN, 3, 6, '2026-12'], [EAL + 'lieferzeit/bmw/ix1/', 4, 4, '2026-10']] },
  'BMW iX2': { monate: [[CARWOW, 3, 6, '2026-12'], [FINN, 3, 6, '2026-12'], [EAL + 'lieferzeit/bmw/', 4, 4, '2026-11']] },
  'BMW iX3': { monate: [[CARWOW, 9, 12, '2026-12'], [FINN, 9, 12, '2026-12'], [EAL + 'lieferzeit/bmw/ix3/', 9, 9, '2026-11'], [EAL + 'lieferzeit/bmw/ix3/', 6, 6, '2026-11', 'bmw-ix3-40'], [EAL + 'lieferzeit/bmw/ix3/', 12, 12, '2026-11', 'bmw-ix3-50-xdrive']] },
  'BMW iX': { bestand: ['https://www.auto-motor-und-sport.de/elektroauto/produktionsende-2026-bmw-ix-nur-noch-aus-dem-bestand/', '2026-12'] },
  'BMW iX5': { ab: '2027-01', monate: [[FINN, 5, 6, '2026-12'], [EAL, 5, 5, '2026-12']] },
  'BYD Dolphin Surf': { monate: [[CARWOW, 4, 5, '2026-12'], [EAL, 6, 6, '2026-12'], [LUD + 'magazin/byd-black-weeks-2026/', 5, 7, '2026-12']] },
  'BYD Atto 2': { monate: [[CARWOW, 4, 5, '2026-12'], [FINN, 4, 5, '2026-12'], [EAL, 5, 5, '2026-12'], [LUD + 'byd/byd-atto-2/', 5, 7, '2026-12']] },
  'BYD Dolphin': { monate: [[CARWOW, 4, 5, '2026-12'], [FINN, 4, 5, '2026-12'], [EAL, 6, 6, '2026-12'], [LUD + 'byd/byd-dolphin/', 5, 7, '2026-12']] },
  'BYD Atto 3 Evo': { monate: [[CARWOW, 5, 6, '2026-12'], [FINN, 5, 6, '2026-12']] },
  'BYD Seal': { monate: [[CARWOW, 4, 5, '2026-12'], [FINN, 4, 5, '2026-12'], [EAL, 6, 6, '2026-12']] },
  'BYD Sealion 7': { monate: [[CARWOW, 4, 5, '2026-12'], [FINN, 4, 5, '2026-12'], [EAL, 6, 6, '2026-12']] },
  'Hyundai Inster': { monate: [[CARWOW, 5, 6, '2026-12'], [FINN, 3, 4, '2026-12']] },
  'Hyundai Ioniq 3': { monate: [[CARWOW, 4, 6, '2026-12'], [FINN, 3, 4, '2026-12'], [EAL + 'lieferzeit/hyundai/ioniq-3/', 5, 5, '2026-11']] },
  'Hyundai Kona Elektro': { monate: [[CARWOW, 3, 4, '2026-12'], [FINN, 3, 4, '2026-12'], [LUD + 'lieferzeiten-elektroautos/', 4, 6, '2026-10']] },
  'Hyundai Ioniq 5': { monate: [[CARWOW, 4, 6, '2026-12'], [FINN, 4, 6, '2026-12']] },
  'Hyundai Ioniq 5 N': { monate: [[CARWOW, 4, 6, '2026-12']] },
  'Hyundai Ioniq 6': { monate: [[FINN, 5, 6, '2026-12'], [EAL, 5, 5, '2026-12']] },
  'Hyundai Ioniq 6 N': { monate: [[CARWOW, 5, 6, '2026-12']] },
  'Hyundai Ioniq 9': { monate: [[FINN, 5, 6, '2026-12']] },
  'Mercedes CLA': { monate: [['https://ecomento.de/2026/10/26/mercedes-cla-und-glc-hohe-e-auto-nachfrage-sorgt-fuer-sechs-monate-lieferzeit/', 6, 6, '2026-10'], [FINN, 6, 6, '2026-12'], [EAL, 4, 4, '2026-12']], lager: [8, 'https://jesmb.de/37533/', '2026-12'] },
  'Mercedes CLA Shooting Brake': { monate: [['https://ecomento.de/2026/10/26/mercedes-cla-und-glc-hohe-e-auto-nachfrage-sorgt-fuer-sechs-monate-lieferzeit/', 6, 6, '2026-10']], lager: [4, 'https://jesmb.de/37533/', '2026-12'] },
  'Mercedes C-Klasse elektrisch': { monate: [['https://jesmb.de/37136/', 6, 6, '2026-11'], [EAL, 3, 3, '2026-12']], lager: [29, 'https://jesmb.de/37533/', '2026-12'] },
  'Mercedes GLB': { monate: [[EAL + 'lieferzeit/mercedes/glb-elektro/', 6, 6, '2026-11']] },
  'Mercedes GLC elektrisch': { monate: [['https://ecomento.de/2026/10/26/mercedes-cla-und-glc-hohe-e-auto-nachfrage-sorgt-fuer-sechs-monate-lieferzeit/', 6, 6, '2026-10'], [EAL, 6, 6, '2026-10']], lager: [1, 'https://jesmb.de/37533/', '2026-12'] },
  'Tesla Model 3': { monate: [[FINN, 3, 3, '2026-12'], [EAL, 3, 3, '2026-12']] },
  'Tesla Model Y': { monate: [[FINN, 2, 3, '2026-12'], [EAL + 'lieferzeit/tesla/model-y/', 3, 3, '2026-10']] },
  'VW ID. Polo': { monate: [[CARWOW, 16, 16, '2026-12'], ['https://www.auto-motor-und-sport.de/neuheiten/bis-zu-12-monate-warum-die-lieferzeit-fuer-einen-id-polo-so-lang-ist/', 4, 12, '2026-11'], [EAL + 'lieferzeit/vw/id-polo/', 13, 13, '2026-11'], [LUD + 'magazin/vw-id-polo-lieferzeit-update/', 5, 14, '2026-12'], [LUD + 'magazin/vw-id-polo-lieferzeit-update/', 21, 21, '2026-12', 'vw-id-polo-trend-37-kwh']], lager: [55, LUD + 'magazin/vw-id-polo-lieferzeit-update/', '2026-11'] },
  'VW ID. Cross': { monate: [[LUD + 'magazin/vw-id-cross-lieferzeit-update/', 4, 12, '2026-12'], [LUD + 'magazin/vw-id-cross-lieferzeit-update/', 12, 12, '2026-12', 'vw-id-cross-trend-37-kwh'], [EAL + 'lieferzeit/vw/id-cross/', 6, 6, '2026-11']] },
  'VW ID.3 Neo': { monate: [[CARWOW, 2, 5, '2026-12'], [LUD + 'magazin/vw-id-3-neo-lieferzeit-update/', 3, 7, '2026-12'], [EAL + 'lieferzeit/vw/id3/', 4, 4, '2026-12']], lager: [410, LUD + 'magazin/vw-id-3-neo-lieferzeit-update/', '2026-11'] },
  'VW ID. Tiguan': { ab: '2027-02', monate: [[LUD + 'magazin/vw-id-tiguan-lieferzeit-update/', 5, 8, '2026-12'], [EAL + 'lieferzeit/vw/id-tiguan/', 6, 6, '2026-12']] },
  'VW ID.7': { monate: [[CARWOW, 4, 7, '2026-12'], [EAL, 4, 4, '2026-12']] },
  'VW ID.7 Tourer': { monate: [[CARWOW, 5, 6, '2026-12'], [LUD + 'lieferzeiten-elektroautos/', 2, 2, '2026-11']] },
};
