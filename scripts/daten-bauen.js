// Baut site/fahrzeuge.json aus data/fahrzeuge.js, data/gebraucht.js und data/tests.js. Aufruf: npm run daten
import { writeFileSync } from 'node:fs';
import { GEBRAUCHT, QUELLEN_ALT, NCAP_ALT } from '../data/gebraucht.js';
import { MESSUNGEN } from '../data/tests.js';
import { faktoren } from './messungen.js';
import { QUELLEN as QUELLEN_NEU, NCAP as NCAP_NEU, MODELLE, ABGERUFEN, BONUS, HAENDLER } from '../data/fahrzeuge.js';
import { FELDER, pruefe } from '../site/modell.js';

const SPALTEN = ['variante', 'preis_eur', 'batterie_netto_kwh', 'wltp_km', 'vmax_kmh', 'beschleunigung_0_100_s', 'dc_10_80_min', 'anhaengelast_kg'];
const BELEGT = [...Object.keys(FELDER), 'waermepumpe', 'ncap', 'version'];
const slug = s => s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/\+/g, '-plus').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const worte = s => (s ?? '').split(' ').filter(Boolean);
const fehler = [], liste = [], ALLE = [...MODELLE, ...GEBRAUCHT], QUELLEN = { ...QUELLEN_NEU, ...QUELLEN_ALT }, NCAP = { ...NCAP_NEU, ...NCAP_ALT };

for (const m of ALLE) for (const [nr, z] of m.varianten.entries()) {
  const x = z[SPALTEN.length] ?? {}, w = Object.fromEntries(SPALTEN.map((s, i) => [s, z[i]]));
  const id = m.id ?? slug(`${m.marke} ${m.modell} ${w.variante}`), [l, b, h] = m.masse, test = m.ncap && NCAP[m.ncap];
  const flaeche = x.stirnflaeche_m2 ?? m.stirnflaeche_m2;
  const v = { id, marke: m.marke, modell: m.modell, ...w, cw: x.cw ?? m.cw, stirnflaeche_m2: flaeche ?? Math.round(0.85 * b * h / 1e4) / 100, waermepumpe: x.waermepumpe ?? m.waermepumpe,
    sitze: m.sitze ?? 5, kofferraum_l: m.kofferraum_l, isofix: m.isofix, laenge_mm: l, wendekreis_m: x.wendekreis_m ?? m.wendekreis_m,
    ncap: test ? { jahr: test[1], protokoll: test[1] >= 2026 ? 2026 : 2025, werte: test[2] } : null, bestellbar: x.bestellbar ?? true };
  const bonus = m.bonus?.[nr]; if (m.bonus && m.bonus.length !== m.varianten.length) fehler.push(`${id}: bonus braucht einen Wert je Variante`);
  if (bonus) Object.assign(v, { bonus_eur: bonus, bonus_bis: BONUS[m.marke].bis });
  if (m.gebraucht) v.gebraucht = m.gebraucht;
  const rabatt = m.gebraucht ? null : HAENDLER[`${m.marke} ${m.modell}`] ?? HAENDLER[`${m.marke} *`];
  if (!rabatt && !m.gebraucht) fehler.push(`${id}: üblicher Rabatt fehlt in HAENDLER`);
  else if (rabatt) {
    const [ersparnis, von, bis, , enthalten] = rabatt, ab = Math.min(...m.varianten.map(y => y[1]));
    // Passt die Preisspanne der Quelle nicht zum Listenpreis, meint sie eine andere Version des Autos.
    if (bis > 100 && (ab < von || ab > bis)) fehler.push(`${id}: Preis ab ${ab} liegt außerhalb der Spanne ${von} bis ${bis} der Rabattquelle`);
    v.haendler_eur = Math.max(0, Math.round((ersparnis - enthalten) / ((von + bis) / 2) * w.preis_eur / 100) * 100);
  }
  const version = m.versionJe?.[nr] ?? m.version; if (version) v.version = { name: version[0], seit: version[1], ...(version[3] && { hinweis: version[3] }) };
  // Reihenfolge: Angaben der Variante schlagen die des Modells, "geschätzt" schlägt eine Quelle derselben Ebene.
  const geschaetzt = [], je = {};
  for (const f of BELEGT) {
    if (v[f] === null || v[f] === undefined) continue;
    const schaetz = worte(x.schaetz).includes(f) || (!x.von?.[f] && worte(m.schaetz).includes(f)) || (f === 'stirnflaeche_m2' && !flaeche) || (f === 'sitze' && !m.sitze);
    if (schaetz) { geschaetzt.push(f); continue; }
    const q = f === 'ncap' ? 'ncap' : f === 'version' ? version[2] : f === 'bonus_eur' ? BONUS[m.marke].quelle(m.basis) : f === 'haendler_eur' ? rabatt[3] : x.von?.[f] ?? m.von?.[f] ?? m.basis;
    if (q !== 'ncap' && !QUELLEN[q]) { fehler.push(`${id}: Quelle "${q}" unbekannt`); continue; }
    (je[q] ??= []).push(f);
  }
  for (const o of [m, x]) for (const f of [...Object.keys(o.von ?? {}), ...worte(o.schaetz)]) if (!BELEGT.includes(f)) fehler.push(`${id}: Feld "${f}" unbekannt`);
  v.quellen = Object.entries(je).map(([q, felder]) => { const [url, art, am] = q === 'ncap' ? [test[0], 'euroncap'] : QUELLEN[q]; return { url, art, abgerufen: am ?? ABGERUFEN, felder }; });
  v.geschaetzt = geschaetzt;
  liste.push(v);
}
// Messungen an die Autos hängen und den Autobahnverbrauch danach ausrichten
for (const m of MESSUNGEN) {
  const v = liste.find(x => x.id === m.id); if (!v) { fehler.push(`Messung für unbekanntes Auto ${m.id}`); continue; }
  if (!/^https?:\/\//.test(m.url) || !(m.kwh || m.km) || !['autobahn', 'ecotest', 'winter'].includes(m.art) || (m.passt !== 'genau' && !m.getestet)) fehler.push(`${m.id}: Messung von ${m.tester} ist unvollständig`);
  const { id, ...rest } = m; (v.messungen ??= []).push(rest);
}
const stand = faktoren(liste, MESSUNGEN);
for (const v of liste) fehler.push(...pruefe(v).map(f => `${v.id}: ${f}`));
const doppelt = liste.map(v => v.id).filter((x, i, a) => a.indexOf(x) !== i); if (doppelt.length) fehler.push('id doppelt: ' + doppelt);
if (fehler.length) { console.error(fehler.join('\n') + `\n${fehler.length} Fehler, nichts geschrieben`); process.exit(1); }
const benutzt = new Set(ALLE.flatMap(m => [(HAENDLER[`${m.marke} ${m.modell}`] ?? HAENDLER[`${m.marke} *`] ?? [])[3], m.basis, ...Object.values(m.von ?? {}), m.version?.[2], ...Object.values(m.versionJe ?? {}).map(x => x[2]), ...(m.bonus ? [BONUS[m.marke].quelle(m.basis)] : []), ...m.varianten.flatMap(z => Object.values(z[8]?.von ?? {}))]));
const unbenutzt = Object.keys(QUELLEN).filter(q => !benutzt.has(q)); if (unbenutzt.length) console.log('Quellen ohne Verwendung:', unbenutzt.join(', '));
writeFileSync(new URL('../site/fahrzeuge.json', import.meta.url), '[\n' + liste.map(v => JSON.stringify(v)).join(',\n') + '\n]\n');
console.log(`${liste.length} Varianten aus ${ALLE.length} Modellen geschrieben, davon ${GEBRAUCHT.length} gebraucht`);
console.log(`${MESSUNGEN.length} Messungen, davon ${stand.messungen} Autobahntests an ${stand.modelle} Modellen, Verbrauch im Mittel × ${stand.mitte}`);
