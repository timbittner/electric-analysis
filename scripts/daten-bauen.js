// Baut site/fahrzeuge.json aus den Dateien in data/. Aufruf: npm run daten
import { writeFileSync } from 'node:fs';
import { GEBRAUCHT, QUELLEN_ALT, NCAP_ALT } from '../data/gebraucht.js';
import { MESSUNGEN } from '../data/tests.js';
import { faktoren } from './messungen.js';
import { MARKT, MARKT_AUKTION, WERTE, QUELLEN_RESTWERT } from '../data/restwert.js';
import { LIEFERUNG } from '../data/lieferung.js';
import { QUELLEN as QUELLEN_NEU, NCAP as NCAP_NEU, MODELLE, ABGERUFEN, BONUS, HAENDLER } from '../data/fahrzeuge.js';
import { QUELLEN_WEITERE, NCAP_WEITERE, MODELLE_WEITERE } from '../data/weitere.js';
import { FELDER, pruefe } from '../site/modell.js';

const SPALTEN = ['variante', 'preis_eur', 'batterie_netto_kwh', 'wltp_km', 'vmax_kmh', 'beschleunigung_0_100_s', 'dc_10_80_min', 'anhaengelast_kg'];
const BELEGT = [...Object.keys(FELDER), 'waermepumpe', 'ncap', 'version'];
const slug = s => s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\+/g, '-plus').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const worte = s => (s ?? '').split(' ').filter(Boolean);
const fehler = [], liste = [], NEUE = [...MODELLE, ...MODELLE_WEITERE], ALLE = [...NEUE, ...GEBRAUCHT], QUELLEN = { ...QUELLEN_NEU, ...QUELLEN_WEITERE, ...QUELLEN_ALT, ...QUELLEN_RESTWERT }, NCAP = { ...NCAP_NEU, ...NCAP_WEITERE, ...NCAP_ALT };

for (const k in QUELLEN_WEITERE) if (QUELLEN_NEU[k]) fehler.push(`Quelle ${k} gibt es in fahrzeuge.js und weitere.js`);
// Ohne eigene Rabattquelle gilt die Grenze zum unteren Viertel aller weiteren Marken, oder der kleinste Rabatt der Marke, wenn der niedriger ist.
// Das ist bewusst niedrig und als Schätzwert markiert, damit kein Auto wegen eines geschätzten Rabatts vorn liegt.
const anteil = ([ersparnis, von, bis]) => ersparnis / ((von + bis) / 2), unten = (l, teil) => l.length ? l.map(anteil).sort((a, b) => a - b)[Math.floor(l.length * teil)] : null;
const mitRabatt = MODELLE_WEITERE.filter(m => m.rabatt), ersatz = marke => Math.min(unten(mitRabatt.filter(m => m.marke === marke).map(m => m.rabatt), 0) ?? 1, unten(mitRabatt.map(m => m.rabatt), 0.25) ?? 0);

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
  const rabatt = m.gebraucht ? null : m.rabatt ?? HAENDLER[`${m.marke} ${m.modell}`] ?? HAENDLER[`${m.marke} *`], ohneRabatt = !rabatt && MODELLE_WEITERE.includes(m); let andereVersion = false;
  if (ohneRabatt) v.haendler_eur = Math.round(ersatz(m.marke) * w.preis_eur / 100) * 100;
  else if (!rabatt && !m.gebraucht) fehler.push(`${id}: üblicher Rabatt fehlt in HAENDLER`);
  else if (rabatt) {
    const [ersparnis, von, bis, , enthalten = 0] = rabatt, ab = Math.min(...m.varianten.map(y => y[1]));
    // Passt die Preisspanne der Quelle nicht zum Listenpreis, meint sie eine andere Version des Autos.
    // Bei den weiteren Marken gilt der Anteil trotzdem, aber als Schätzwert, solange die Preise höchstens ein Zehntel auseinander liegen.
    if (bis > 100 && (ab < von || ab > bis)) if (MODELLE_WEITERE.includes(m) && ab > von * 0.9 && ab < bis) andereVersion = true; else fehler.push(`${id}: Preis ab ${ab} liegt außerhalb der Spanne ${von} bis ${bis} der Rabattquelle`);
    v.haendler_eur = Math.max(0, Math.round((ersparnis - enthalten) / ((von + bis) / 2) * w.preis_eur / 100) * 100);
  }
  const rest = m.gebraucht ? null : WERTE[`${m.marke} ${m.modell}`] ?? WERTE[`${m.marke} *`] ?? [];
  if (rest) {
    const werte = rest.map(([p, , bezug]) => bezug === 'auktion' ? p + MARKT - MARKT_AUKTION : p);
    v.restwert_3j = Math.round(10 * (werte.length ? (werte.reduce((s, p) => s + p, 0) / werte.length + MARKT) / 2 : MARKT)) / 10;
  }
  const lief = m.gebraucht ? null : m.lieferung?.monate ? { ...LIEFERUNG[`${m.marke} ${m.modell}`], monate: [...m.lieferung.monate, ...LIEFERUNG[`${m.marke} ${m.modell}`]?.monate ?? []] } : m.lieferung ?? LIEFERUNG[`${m.marke} ${m.modell}`];
  if (lief) {
    const zeilen = (lief.monate ?? []).filter(([, , , , nur]) => !nur || nur === id).map(([url, von, bis, stand]) => ({ url, von, bis, stand }));
    v.lieferung = { von: zeilen.length ? Math.min(...zeilen.map(q => q.von)) : null, bis: zeilen.length ? Math.max(...zeilen.map(q => q.bis)) : null, bestand: !!lief.bestand, ab: lief.ab ?? null,
      quellen: lief.bestand ? [{ url: lief.bestand[0], stand: lief.bestand[1] }] : zeilen, lager: lief.lager ? { anzahl: lief.lager[0], url: lief.lager[1], stand: lief.lager[2] } : null };
  }
  const version = m.versionJe?.[nr] ?? m.version; if (version) v.version = { name: version[0], seit: version[1], ...(version[3] && { hinweis: version[3] }) };
  // Reihenfolge: Angaben der Variante schlagen die des Modells, "geschätzt" schlägt eine Quelle derselben Ebene.
  const geschaetzt = [], je = {};
  for (const f of BELEGT) {
    if (v[f] === null || v[f] === undefined) continue;
    const schaetz = worte(x.schaetz).includes(f) || (!x.von?.[f] && worte(m.schaetz).includes(f)) || (f === 'stirnflaeche_m2' && !flaeche) || (f === 'sitze' && !m.sitze) || (f === 'haendler_eur' && (ohneRabatt || andereVersion));
    if (schaetz) { geschaetzt.push(f); continue; }
    const q = f === 'ncap' ? 'ncap' : f === 'version' ? version[2] : f === 'bonus_eur' ? BONUS[m.marke].quelle(m.basis) : f === 'haendler_eur' ? rabatt[3]  : x.von?.[f] ?? m.von?.[f] ?? m.basis;
    if (f === 'restwert_3j') { for (const r of new Set([...rest.map(r => r[1]), 'rw-dat'])) (je[r] ??= []).push(f); continue; }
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
for (const [art, o] of [['Lieferzeit', LIEFERUNG], ['Restwert', WERTE]]) for (const n in o) if (!n.endsWith('*') && !NEUE.some(m => `${m.marke} ${m.modell}` === n)) fehler.push(`${art} für unbekanntes Modell ${n}`);
for (const o of Object.values(LIEFERUNG)) for (const [, , , , nur] of o.monate ?? []) if (nur && !liste.some(v => v.id === nur)) fehler.push(`Lieferzeit für unbekannte Variante ${nur}`);
const stand = faktoren(liste, MESSUNGEN);
for (const v of liste) fehler.push(...pruefe(v).map(f => `${v.id}: ${f}`));
const doppelt = liste.map(v => v.id).filter((x, i, a) => a.indexOf(x) !== i); if (doppelt.length) fehler.push('id doppelt: ' + doppelt);
if (fehler.length) { console.error(fehler.join('\n') + `\n${fehler.length} Fehler, nichts geschrieben`); process.exit(1); }
const benutzt = new Set(['rw-dat', ...MODELLE_WEITERE.map(m => m.rabatt?.[3]), ...Object.values(WERTE).flat().map(r => r[1]), ...ALLE.flatMap(m => [(HAENDLER[`${m.marke} ${m.modell}`] ?? HAENDLER[`${m.marke} *`] ?? [])[3], m.basis, ...Object.values(m.von ?? {}), m.version?.[2], ...Object.values(m.versionJe ?? {}).map(x => x[2]), ...(m.bonus ? [BONUS[m.marke].quelle(m.basis)] : []), ...m.varianten.flatMap(z => Object.values(z[8]?.von ?? {}))])]);
const unbenutzt = Object.keys(QUELLEN).filter(q => !benutzt.has(q)); if (unbenutzt.length) console.log('Quellen ohne Verwendung:', unbenutzt.join(', '));
writeFileSync(new URL('../site/fahrzeuge.json', import.meta.url), '[\n' + liste.map(v => JSON.stringify(v)).join(',\n') + '\n]\n');
console.log(`${liste.length} Varianten aus ${ALLE.length} Modellen geschrieben, davon ${GEBRAUCHT.length} gebraucht`);
console.log(`${MESSUNGEN.length} Messungen, davon ${stand.messungen} Autobahntests an ${stand.modelle} Modellen, Verbrauch im Mittel × ${stand.mitte}`);
