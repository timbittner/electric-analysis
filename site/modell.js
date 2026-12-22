// Rechenmodell für Electric Analysis. Reine Funktionen, keine Abhängigkeit zur Seite.
// Alle Annahmen stehen in STANDARD (vom Nutzer einstellbar) oder PHYSIK (fest).

export const INDEX_VERSION = '0.6';

export const PHYSIK = {
  luftdichte: 1.2, luftdichteWinter: 1.29,  // kg/m³ bei ca. 20 °C und 0 °C
  antrieb: 0.9,                 // Wirkungsgrad Batterie bis Rad
  wltpAeroKmh: 78, wltpSchnittKmh: 46.5, // Ersatztempo für den Luftwiderstand im WLTP, Schätzwert
  nebenKw: 0.4, heizungKw: 2.5, heizungWpKw: 1.5,
  winterRollen: 1.1, winterAkku: 0.95,
  ladeverlustAc: 0.10, ladeverlustDc: 0.05,
  stoppMin: 6,                  // Abfahren, Anstecken, Zurückfahren je Ladestopp
  verkehrKmh: 100,              // Tempo auf Abschnitten mit Limit oder dichtem Verkehr
  anhaengerFaktor: 1.9,
  // Marktwert in % vom Listenpreis nach Jahren. 3 Jahre: DAT. 5 Jahre und das Niveau alter Autos (30 bis 35 %): Fraunhofer ISI. 0 und 15 Jahre: Annahme.
  wertverlauf: [[0, 80], [3, 51.7], [5, 42.5], [8, 33], [15, 15]],
  privatAbschlag: 0.08,         // so viel weniger als der Händler bekommt ein privater Verkäufer (DAT)
  alterungProJahr: 0.01, alterungProKm: 0.03 / 100000, // Kapazitätsverlust, trifft Aviloos Mediane (etwa 95 % bei 50.000 km, 90 % bei 150.000 km) grob
};

export const STANDARD = {
  tempo: { urlaub: 130, dienst: 150, vollgas: 160 },
  freieFahrt: 70,               // % der Autobahnstrecke, die sich das Wunschtempo fahren lässt
  aufgaben: { urlaub: 10, dienst: 10, vollgas: 5, winter: 15, stadt: 10, familie: 15, anhaenger: 10, ncap: 15, landstrasse: 10 },
  aus: [],                      // Ids abgewählter Aufgaben
  tests: true,                  // Autobahnverbrauch an unabhängige Messungen anpassen
  kosten: {
    modus: 'kaputt',            // 'kaputt' = Kaufpreis komplett abgefahren, 'verkauf' = Restwert abziehen
    jahre: 15, kmJahr: 15000,
    restwertArt: 'modell', restwert: 45, // 'modell' = geschätzt nach Alter und Modell, 'fest' = restwert in % vom gezahlten Preis
    foerderung: 0,              // staatlich, je nach Haushalt 3.000 bis 6.000 €
    rabatt: 'markt',            // 'markt' = Herstellerbonus und üblicher Händlerrabatt, 'bonus' = nur Hersteller, 'liste' = keiner
    versicherung: 700, wartung: 600,
    heimpreis: 0.32, heimanteil: 90, acPreis: 0.52, dcPreis: 0.59,
    aus: [],                    // 'kauf' | 'strom' | 'versicherung' | 'wartung'
  },
};

export const KATEGORIEN = ['Langstrecke', 'Alltag', 'Familie und Transport', 'Fahren und Sicherheit'];

const klemme = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
// Feste Grenzen statt "bestes Auto = 100", damit neue Fahrzeuge alte Scores nicht verschieben.
export const punkte = (wert, null_, hundert) => 100 * klemme((wert - null_) / (hundert - null_));
const da = (...x) => x.every(w => w !== null && w !== undefined);

/** Restkapazität einer gebrauchten Batterie, neu = 1. */
export const restkapazitaet = v => v.gebraucht ? Math.max(0.7, 1 - PHYSIK.alterungProJahr * v.gebraucht.alter_jahre - PHYSIK.alterungProKm * v.gebraucht.km) : 1;
const akku = v => v.batterie_netto_kwh * restkapazitaet(v);

/** Verbrauch ab Batterie in Wh/km. Der Luftwiderstand kommt aus cw × Fläche,
 *  alles Übrige wird so gewählt, dass die WLTP-Reichweite des Herstellers herauskommt. */
export function verbrauch(v, kmh, { winter = false } = {}) {
  const P = PHYSIK, luft = (dichte, t) => 0.5 * dichte * v.cw * v.stirnflaeche_m2 * (t / 3.6) ** 2 / 3.6 / P.antrieb;
  const wltp = v.batterie_netto_kwh * 1000 / v.wltp_km;
  const rest = Math.max(30, wltp - luft(P.luftdichte, P.wltpAeroKmh) - P.nebenKw * 1000 / P.wltpSchnittKmh);
  const nebenKw = P.nebenKw + (winter ? (v.waermepumpe ? P.heizungWpKw : P.heizungKw) : 0);
  // Messungen gibt es für Autobahntempo. Ab 120 km/h zählt die Abweichung voll, darunter weniger, bis 60 km/h gar nicht.
  const messung = 1 + ((v.messfaktor ?? 1) - 1) * klemme((kmh - 60) / 60);
  return messung * (luft(winter ? P.luftdichteWinter : P.luftdichte, kmh) + rest * (winter ? P.winterRollen : 1) + nebenKw * 1000 / kmh);
}

/** Autobahn: ein Teil der Strecke im Wunschtempo (höchstens Vmax), der Rest im Verkehrstempo. */
export function autobahn(v, tempo, freiProzent) {
  const f = freiProzent / 100, schnell = Math.min(tempo, v.vmax_kmh), P = PHYSIK;
  return {
    whKm: f * verbrauch(v, schnell) + (1 - f) * verbrauch(v, P.verkehrKmh),
    stundenKm: f / schnell + (1 - f) / P.verkehrKmh,
  };
}

/** Fahrt mit 100 % Start, Ladestopps 10 bis 80 %, Ankunft mit 10 %. */
export function reise(v, km, tempo, frei) {
  const a = autobahn(v, tempo, frei), bedarf = a.whKm * km / 1000;
  const start = 0.9 * akku(v), hub = 0.7 * akku(v);
  const nachladen = Math.max(0, bedarf - start), stopps = nachladen > 0 ? Math.ceil(nachladen / hub - 1e-9) : 0;
  const ladeMin = nachladen / hub * v.dc_10_80_min + stopps * PHYSIK.stoppMin;
  return { stunden: a.stundenKm * km + ladeMin / 60, stopps, ladeMin, kwh: bedarf, kwhUnterwegs: nachladen, whKm: a.whKm };
}

const hhmm = h => { const m = Math.round(h * 60); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')} h`; };
const reiseInfo = r => `${hhmm(r.stunden)}, ${r.stopps === 0 ? 'ohne Ladestopp' : r.stopps === 1 ? '1 Ladestopp' : r.stopps + ' Ladestopps'}`;
const lokal = (v, km, wh) => ({ kwh: wh * km / 1000, kwhUnterwegs: 0 });

// Jede Aufgabe liefert { punkte, info, kwh, kwhUnterwegs }. punkte = null heißt: Daten fehlen.
export const AUFGABEN = [
  { id: 'urlaub', kat: 0, name: 'Urlaubsfahrt', km: 800, tempo: true, regel: 'Reisezeit mit Laden, 0 Punkte ab 10:00 h, 100 bei 6:45 h. K.-o. unter 4 Sitzen oder 250 l Kofferraum.',
    rechne(v, k) {
      const r = reise(v, 800, k.tempo.urlaub, k.freieFahrt), ko = v.sitze < 4 || v.kofferraum_l < 250;
      return { ...r, punkte: ko ? 0 : punkte(r.stunden, 10, 6.75), info: ko ? 'K.-o.: zu wenig Platz' : reiseInfo(r) };
    } },
  { id: 'dienst', kat: 0, name: 'Dienstreise', km: 400, tempo: true, regel: 'Reisezeit mit Laden, 0 Punkte ab 4:45 h, 100 bei 3:00 h.',
    rechne(v, k) { const r = reise(v, 400, k.tempo.dienst, k.freieFahrt); return { ...r, punkte: punkte(r.stunden, 4.75, 3), info: reiseInfo(r) }; } },
  { id: 'vollgas', kat: 0, name: 'Schnelle Etappe', km: 200, tempo: true, regel: 'Reichweite 100 bis 10 % bei konstantem Tempo, 0 Punkte bei 120 km, 100 bei 400 km. K.-o., wenn das Auto das Tempo nicht erreicht.',
    rechne(v, k) {
      const t = k.tempo.vollgas, wh = verbrauch(v, Math.min(t, v.vmax_kmh)), km = 900 * akku(v) / wh, ko = v.vmax_kmh < t;
      const kwh = wh * 0.2;
      return { kwh, kwhUnterwegs: Math.max(0, kwh - 0.9 * akku(v)), reichweite: ko ? null : km, punkte: ko ? 0 : punkte(km, 120, 400), info: ko ? `K.-o.: Vmax ${v.vmax_kmh} km/h` : `${Math.round(km)} km am Stück` };
    } },
  { id: 'winter', kat: 1, name: 'Winterpendeln', km: 50, regel: 'Arbeitstage zu 50 km bei 0 °C ohne Nachladen, 0 Punkte bei 1 Tag, 100 bei 10 Tagen.',
    rechne(v) {
      const wh = verbrauch(v, 70, { winter: true }), tage = 0.8 * PHYSIK.winterAkku * akku(v) * 1000 / wh / 50;
      return { ...lokal(v, 50, wh), punkte: punkte(tage, 1, 10), info: `${tage.toFixed(1).replace('.', ',')} Tage ohne Laden` };
    } },
  { id: 'stadt', kat: 1, name: 'Stadt und Parken', km: 15, regel: 'Je zur Hälfte Wendekreis (12,5 bis 9,5 m) und Länge (5,00 bis 3,90 m).',
    rechne(v) {
      const e = lokal(v, 15, verbrauch(v, 35));
      if (!da(v.wendekreis_m, v.laenge_mm)) return { ...e, punkte: null, info: 'Daten fehlen' };
      return { ...e, punkte: (punkte(v.wendekreis_m, 12.5, 9.5) + punkte(v.laenge_mm, 5000, 3900)) / 2, info: `${(v.laenge_mm / 1000).toFixed(2).replace('.', ',')} m lang, ${String(v.wendekreis_m).replace('.', ',')} m Wendekreis` };
    } },
  { id: 'familie', kat: 2, name: 'Familienausflug', km: 120, regel: '60 % Kofferraum (250 bis 650 l), 40 % Isofix-Plätze (1 bis 3). K.-o. unter 4 Sitzen oder 2 Isofix-Plätzen.',
    rechne(v) {
      const e = lokal(v, 120, verbrauch(v, 90));
      if (!da(v.kofferraum_l, v.isofix, v.sitze)) return { ...e, punkte: null, info: 'Daten fehlen' };
      const ko = v.sitze < 4 || v.isofix < 2;
      return { ...e, punkte: ko ? 0 : 0.6 * punkte(v.kofferraum_l, 250, 650) + 0.4 * punkte(v.isofix, 1, 3), info: ko ? 'K.-o.: zu wenig Kindersitzplätze' : `${v.kofferraum_l} l, ${v.isofix}× Isofix` };
    } },
  { id: 'anhaenger', kat: 2, name: 'Anhänger ziehen', km: 200, regel: '60 % gebremste Anhängelast (750 bis 2.000 kg), 40 % Reichweite mit Anhänger (100 bis 300 km). K.-o. unter 750 kg.',
    rechne(v) {
      const wh = verbrauch(v, 85) * PHYSIK.anhaengerFaktor, kwh = wh * 0.2, km = 900 * akku(v) / wh;
      const e = { kwh, kwhUnterwegs: Math.max(0, kwh - 0.9 * akku(v)) };
      if (!da(v.anhaengelast_kg)) return { ...e, punkte: null, info: 'Daten fehlen' };
      const ko = v.anhaengelast_kg < 750;
      return { ...e, punkte: ko ? 0 : 0.6 * punkte(v.anhaengelast_kg, 750, 2000) + 0.4 * punkte(km, 100, 300), info: ko ? 'K.-o.: Anhängelast unter 750 kg' : `${v.anhaengelast_kg.toLocaleString('de-DE')} kg, ${Math.round(km)} km weit` };
    } },
  { id: 'ncap', kat: 3, name: 'Unfallschutz', km: 0, regel: 'Mittel der vier Euro-NCAP-Teilwerte, 0 Punkte bei 50 %, 100 bei 95 %. Seit 2026 testet Euro NCAP nach einem neuen Verfahren mit anderen Teilwerten, beide sind nur grob vergleichbar. Keine Fahrkosten.',
    rechne(v) {
      if (!v.ncap) return { kwh: 0, kwhUnterwegs: 0, punkte: null, info: 'Noch kein Euro-NCAP-Test' };
      const m = v.ncap.werte.reduce((s, x) => s + x, 0) / 4;
      return { kwh: 0, kwhUnterwegs: 0, punkte: punkte(m, 50, 95), info: `${Math.round(m)} % im Mittel (Test ${v.ncap.jahr}${v.ncap.protokoll >= 2026 ? ', neues Verfahren' : ''})` };
    } },
  { id: 'landstrasse', kat: 3, name: 'Landstraße mit Überholen', km: 60, regel: 'Beschleunigung 0 bis 100 km/h als Ersatz für 80 bis 120, 0 Punkte bei 10 s, 100 bei 4 s.',
    rechne(v) { return { ...lokal(v, 60, verbrauch(v, 85)), punkte: punkte(v.beschleunigung_0_100_s, 10, 4), info: `${String(v.beschleunigung_0_100_s).replace('.', ',')} s auf 100 km/h` }; } },
];

/** Läuft die Aktion am Stichtag noch? k.heute (JJJJ-MM-TT) setzt die Seite, ohne Stichtag gilt sie. */
export const bonusVon = (v, k) => k.rabatt !== 'liste' && v.bonus_eur && !(k.heute && v.bonus_bis && k.heute > v.bonus_bis) ? v.bonus_eur : 0;
export const haendlerVon = (v, k) => k.rabatt === 'markt' ? v.haendler_eur ?? 0 : 0;
export const rabattVon = (v, k) => bonusVon(v, k) + haendlerVon(v, k);
// Die staatliche Förderung gibt es nur für Neuwagen.
export const kaufpreis = (v, k) => Math.max(0, v.preis_eur - rabattVon(v, k) - (v.gebraucht ? 0 : k.foerderung));
/** Jahre, auf die sich der Preis verteilt. Wer bis zum Ende fährt, hat bei einem Gebrauchten nur noch die Restlaufzeit. */
export const nutzungsjahre = (v, k) => v.gebraucht && k.modus !== 'verkauf' ? Math.max(1, Math.min(k.jahre - v.gebraucht.alter_jahre, k.jahre - v.gebraucht.km / k.kmJahr)) : k.jahre;

// Zwischen den Stützstellen fällt der Wert jedes Jahr um den gleichen Prozentsatz, nach der letzten geht es so weiter.
function marktwert(jahre) {
  const p = PHYSIK.wertverlauf, n = p.findIndex(([j]) => j > jahre), i = n < 0 ? p.length - 2 : n - 1, [a, x] = p[i], [b, y] = p[i + 1];
  return x * (y / x) ** ((jahre - a) / (b - a));
}
/** Was das Auto beim Verkauf nach k.jahre noch bringt, höchstens der gezahlte Preis. */
export function restwert(v, k) {
  if (k.restwertArt === 'fest') return Math.min(kaufpreis(v, k), (v.preis_eur - rabattVon(v, k)) * k.restwert / 100);
  const alt = v.gebraucht?.alter_jahre ?? 0;
  const wert = v.gebraucht ? marktwert(alt + k.jahre) / marktwert(alt) : (v.restwert_3j ?? marktwert(3)) / 100 * marktwert(k.jahre) / marktwert(3);
  return Math.min(kaufpreis(v, k), v.preis_eur * wert * (1 - PHYSIK.privatAbschlag));
}

export function fixkostenProKm(v, k) {
  const an = x => !k.aus.includes(x), kmGesamt = nutzungsjahre(v, k) * k.kmJahr;
  const netto = kaufpreis(v, k);
  const rest = k.modus === 'verkauf' ? restwert(v, k) : 0;
  return {
    kauf: an('kauf') ? (netto - rest) / kmGesamt : 0,
    versicherung: an('versicherung') ? k.versicherung / k.kmJahr : 0,
    wartung: an('wartung') ? k.wartung / k.kmJahr : 0,
  };
}

export function stromkosten(kwh, kwhUnterwegs, k) {
  if (k.aus.includes('strom')) return 0;
  const alltag = k.heimpreis * k.heimanteil / 100 + k.acPreis * (1 - k.heimanteil / 100);
  return (kwh - kwhUnterwegs) * alltag / (1 - PHYSIK.ladeverlustAc) + kwhUnterwegs * k.dcPreis / (1 - PHYSIK.ladeverlustDc);
}

/** Score und Kosten eines Fahrzeugs. Beide benutzen dieselben Aufgabengewichte. */
export function bewerte(v, k = STANDARD) {
  const fix = fixkostenProKm(v, k.kosten), fixSumme = fix.kauf + fix.versicherung + fix.wartung;
  const auto = k.tests === false ? { ...v, messfaktor: 1 } : v;
  const aufgaben = AUFGABEN.map(a => {
    const e = a.rechne(auto, k), aktiv = !k.aus.includes(a.id) && k.aufgaben[a.id] > 0;
    const strom100 = a.km ? stromkosten(e.kwh, e.kwhUnterwegs, k.kosten) / a.km * 100 : null;
    return { id: a.id, kat: a.kat, name: a.name, km: a.km, aktiv, gewicht: aktiv ? k.aufgaben[a.id] : 0, punkte: e.punkte, info: e.info, stunden: e.stunden ?? null, reichweite: e.reichweite ?? null,
      strom100, kosten100: a.km ? strom100 + fixSumme * 100 : null, kwh100: a.km ? e.kwh / a.km * 100 : null };
  });
  const mittel = (liste, wert) => { const g = liste.reduce((s, a) => s + a.gewicht, 0); return g ? liste.reduce((s, a) => s + a.gewicht * wert(a), 0) / g : null; };
  const aktiv = aufgaben.filter(a => a.aktiv), mitDaten = aktiv.filter(a => a.punkte !== null), fahrten = aktiv.filter(a => a.km > 0);
  const strom = mittel(fahrten, a => a.strom100);
  return {
    fahrzeug: v, aufgaben, score: mittel(mitDaten, a => a.punkte), unvollstaendig: mitDaten.length < aktiv.length,
    kategorien: KATEGORIEN.map((_, i) => mittel(mitDaten.filter(a => a.kat === i), a => a.punkte)),
    kosten100: mittel(fahrten, a => a.kosten100),
    anteile: { kauf: fix.kauf * 100, strom, versicherung: fix.versicherung * 100, wartung: fix.wartung * 100 },
  };
}

/** Pareto-Linie: kein anderes Fahrzeug ist zugleich mindestens so gut und mindestens so günstig. */
export function pareto(punkteListe) {
  const linie = [];
  let best = -Infinity;
  for (const p of [...punkteListe].sort((a, b) => a.x - b.x || b.y - a.y)) if (p.y > best) { linie.push(p); best = p.y; }
  return linie;
}
/** Sortiert die Linie nach dem Abstand zur Ecke links oben. Die Ecke ist so günstig wie die günstigsten 5 % aller Autos und so gut wie die besten 5 %.
 *  Beide Achsen zählen gleich viel. Einzelne Ausreißer verschieben die Ecke kaum, weil nur die mittleren 90 % den Maßstab setzen.
 *  Unter etwa 20 Autos greift das nicht, dann zählt ein Ausreißer mit. */
export function nachMitte(linie, alle) {
  const quantil = (f, t) => { const s = alle.map(f).sort((a, b) => a - b), i = (s.length - 1) * t, u = Math.floor(i); return s[u] + ((s[u + 1] ?? s[u]) - s[u]) * (i - u); };
  const x0 = quantil(p => p.x, 0.05), y1 = quantil(p => p.y, 0.95), bx = quantil(p => p.x, 0.95) - x0 || 1, by = y1 - quantil(p => p.y, 0.05) || 1;
  const abstand = p => Math.hypot(Math.max(0, p.x - x0) / bx, Math.max(0, y1 - p.y) / by);
  return [...linie].sort((a, b) => abstand(a) - abstand(b) || a.x - b.x);
}

// ---------- Datenprüfung ----------
export const FELDER = {
  preis_eur: ['Listenpreis brutto ohne Boni', 3000, 300000], batterie_netto_kwh: ['Batterie netto', 15, 150], wltp_km: ['WLTP-Reichweite kombiniert', 100, 1000],
  vmax_kmh: ['Höchstgeschwindigkeit', 90, 350], beschleunigung_0_100_s: ['0 bis 100 km/h', 1.5, 25], cw: ['Luftwiderstandsbeiwert', 0.17, 0.45], stirnflaeche_m2: ['Stirnfläche', 1.8, 3.6],
  dc_10_80_min: ['Schnellladen 10 bis 80 %', 8, 90], sitze: ['Sitzplätze', 2, 9], kofferraum_l: ['Kofferraum', 50, 2500],
  isofix: ['Isofix-Plätze', 0, 6, 'optional'], anhaengelast_kg: ['Anhängelast gebremst', 0, 3500, 'optional'], laenge_mm: ['Länge', 2500, 6000, 'optional'], wendekreis_m: ['Wendekreis', 7, 15, 'optional'], bonus_eur: ['Nachlass des Herstellers', 0, 30000, 'optional'], haendler_eur: ['Üblicher Händlerrabatt', 0, 60000, 'optional'], restwert_3j: ['Restwert nach 3 Jahren', 20, 75, 'optional'],
};

const URLTEXT = /^https?:\/\/[^\s"'<>]+$/, MONAT = /^\d{4}-\d{2}$/;
function pruefeLieferung(l) {
  const g = x => Number.isInteger(x) && x >= 0 && x <= 60, q = x => URLTEXT.test(x?.url) && MONAT.test(x?.stand);
  return typeof l === 'object' && (l.bestand === true || (g(l.von) && g(l.bis) && l.von <= l.bis)) && Array.isArray(l.quellen) && l.quellen.length > 0 && l.quellen.every(x => q(x) && (x.bis === undefined || (g(x.von) && g(x.bis))))
    && (!l.ab || MONAT.test(l.ab)) && (!l.lager || (q(l.lager) && Number.isInteger(l.lager.anzahl)));
}
/** Gibt eine Liste von Fehlern zurück. Leer heißt verwendbar. */
export function pruefe(v) {
  const f = [];
  if (!v || typeof v !== 'object') return ['Eintrag ist kein Objekt'];
  for (const t of ['id', 'marke', 'modell', 'variante']) if (typeof v[t] !== 'string' || !v[t]) f.push(`${t} fehlt`);
  for (const [feld, [name, min, max, opt]] of Object.entries(FELDER)) {
    const w = v[feld];
    if (w === null || w === undefined) { if (!opt) f.push(`${feld} (${name}) fehlt`); }
    else if (typeof w !== 'number' || !(w >= min && w <= max)) f.push(`${feld} = ${w} liegt außerhalb von ${min} bis ${max}`);
  }
  if (typeof v.waermepumpe !== 'boolean') f.push('waermepumpe muss true oder false sein');
  if (v.ncap) {
    if (typeof v.ncap.jahr !== 'number') f.push('ncap.jahr fehlt');
    if (v.ncap.protokoll !== 2025 && v.ncap.protokoll !== 2026) f.push('ncap.protokoll muss 2025 (bis 2025) oder 2026 (ab 2026) sein');
    if (!Array.isArray(v.ncap.werte) || v.ncap.werte.length !== 4 || v.ncap.werte.some(x => typeof x !== 'number' || x < 0 || x > 100)) f.push('ncap.werte braucht vier Zahlen von 0 bis 100');
  }
  if (v.batterie_netto_kwh && v.wltp_km) { const w = v.batterie_netto_kwh / v.wltp_km * 100; if (w < 9 || w > 32) f.push(`Batterie und WLTP-Reichweite passen nicht zusammen (${w.toFixed(1)} kWh/100 km)`); }
  if (v.bonus_eur && !/^\d{4}-\d{2}-\d{2}$/.test(v.bonus_bis ?? '')) f.push('bonus_bis (Ende der Aktion, JJJJ-MM-TT) fehlt');
  if ((v.bonus_eur ?? 0) + (v.haendler_eur ?? 0) >= v.preis_eur) f.push('Rabatte sind höher als der Preis');
  if (v.gebraucht && !(v.gebraucht.alter_jahre > 0 && v.gebraucht.alter_jahre <= 15 && v.gebraucht.km > 0 && v.gebraucht.km <= 300000 && v.gebraucht.baujahr >= 2010)) f.push('gebraucht braucht alter_jahre, km und baujahr');
  if (v.messfaktor !== undefined && !(v.messfaktor >= 0.7 && v.messfaktor <= 1.5)) f.push(`messfaktor = ${v.messfaktor} liegt außerhalb von 0.7 bis 1.5`);
  if (v.lieferung && !pruefeLieferung(v.lieferung)) f.push('lieferung braucht von und bis in Monaten oder bestand, dazu quellen mit url und stand (JJJJ-MM)');
  if (!v.testdaten) {
    if (!v.version?.name || !/^\d{4}(-(0[1-9]|1[0-2]))?$/.test(v.version.seit ?? '')) f.push('version braucht name und seit (JJJJ oder JJJJ-MM)');
    const belegt = new Set();
    for (const q of v.quellen ?? []) {
      if (!/^https?:\/\//.test(q.url ?? '')) f.push('Quelle ohne URL');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(q.abgerufen ?? '')) f.push('Quelle ohne Abrufdatum (JJJJ-MM-TT)');
      if (!['hersteller', 'euroncap', 'sekundaer', 'evdb'].includes(q.art)) f.push('Quelle ohne art (hersteller, euroncap, sekundaer, evdb)');
      for (const x of q.felder ?? []) belegt.add(x);
    }
    for (const x of [...Object.keys(FELDER), 'waermepumpe', 'ncap', 'version']) if (v[x] !== null && v[x] !== undefined && !belegt.has(x) && !(v.geschaetzt ?? []).includes(x)) f.push(`${x} hat weder Quelle noch die Markierung "geschaetzt"`);
  }
  return f;
}
