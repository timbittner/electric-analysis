import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STANDARD, AUFGABEN, verbrauch, reise, bewerte, pareto, pruefe, fixkostenProKm, kaufpreis, punkte } from '../site/modell.js';
const alle = JSON.parse(readFileSync(new URL('./testfahrzeuge.json', import.meta.url)));
const echt = JSON.parse(readFileSync(new URL('../site/fahrzeuge.json', import.meta.url)));
const v = alle.find(x => x.id === 'test-kompakt-58'), konf = f => { const k = structuredClone(STANDARD); f(k); return k; };

test('Standardgewichte ergeben 100, je Kategorie 25', () => {
  const s = [0, 0, 0, 0]; for (const a of AUFGABEN) s[a.kat] += STANDARD.aufgaben[a.id];
  assert.deepEqual(s, [25, 25, 25, 25]);
});
test('Verbrauch steigt mit Tempo und im Winter', () => {
  const t = [100, 130, 150, 160].map(x => verbrauch(v, x));
  assert.ok(t.every((x, i) => !i || x > t[i - 1]));
  assert.ok(verbrauch(v, 70, { winter: true }) > verbrauch(v, 70));
});
test('Verbrauch bei 130 liegt für alle Fahrzeuge im plausiblen Bereich', () => {
  for (const x of [...alle, ...echt]) { const w = verbrauch(x, 130) / 10; assert.ok(w > 13 && w < 33, `${x.id}: ${w}`); }
});
test('Reise: Stopps und Energiebilanz stimmen', () => {
  const r = reise(v, 800, 130, 70);
  assert.ok(Math.abs(r.kwh - 0.9 * v.batterie_netto_kwh - r.kwhUnterwegs) < 1e-9);
  assert.equal(r.stopps, Math.ceil(r.kwhUnterwegs / (0.7 * v.batterie_netto_kwh)));
  assert.equal(reise(v, 100, 130, 70).stopps, 0);
});
test('Vmax begrenzt das Tempo, schnelle Etappe wird K.-o.', () => {
  const langsam = { ...v, vmax_kmh: 150 };
  assert.equal(reise(langsam, 400, 160, 70).stunden, reise(langsam, 400, 150, 70).stunden);
  assert.equal(bewerte(langsam).aufgaben.find(a => a.id === 'vollgas').punkte, 0);
});
test('Fahren bis kaputt: Kaufpreis bleibt drin, Restwert spielt keine Rolle', () => {
  const k = STANDARD.kosten;
  assert.equal(fixkostenProKm(v, k).kauf, v.preis_eur / (k.jahre * k.kmJahr));
  assert.equal(fixkostenProKm(v, { ...k, restwert: 99 }).kauf, fixkostenProKm(v, k).kauf);
  assert.ok(fixkostenProKm(v, { ...k, modus: 'verkauf' }).kauf < fixkostenProKm(v, k).kauf);
});
test('Kostenanteile ergeben die Gesamtkosten, auch mit abgewählten Posten', () => {
  for (const aus of [[], ['kauf'], ['strom', 'wartung']]) {
    const b = bewerte(v, konf(k => { k.kosten.aus = aus; }));
    assert.ok(Math.abs(Object.values(b.anteile).reduce((s, x) => s + x, 0) - b.kosten100) < 1e-9);
  }
});
test('Abgewählte Aufgaben zählen weder im Score noch in den Kosten', () => {
  const nur = bewerte(v, konf(k => { k.aus = AUFGABEN.map(a => a.id).filter(x => x !== 'winter'); })), w = nur.aufgaben.find(a => a.id === 'winter');
  assert.ok(Math.abs(nur.score - w.punkte) < 1e-9); assert.ok(Math.abs(nur.kosten100 - w.kosten100) < 1e-9);
  const nichts = bewerte(v, konf(k => { k.aus = AUFGABEN.map(a => a.id); })); assert.equal(nichts.score, null); assert.equal(nichts.kosten100, null);
});
test('Fehlende Daten werden markiert statt mit 0 bewertet', () => {
  const b = bewerte({ ...v, ncap: null }); assert.ok(b.unvollstaendig); assert.ok(b.score > 0);
});
test('Pareto-Linie enthält genau die nicht dominierten Punkte', () => {
  const p = alle.map(x => { const b = bewerte(x); return { id: x.id, x: b.kosten100, y: b.score }; });
  const erwartet = p.filter(a => !p.some(b => b !== a && b.x <= a.x && b.y >= a.y && (b.x < a.x || b.y > a.y))).map(a => a.id).sort();
  assert.deepEqual(pareto(p).map(a => a.id).sort(), erwartet);
});
test('Punkte bleiben zwischen 0 und 100', () => { assert.equal(punkte(5, 10, 4) > 0, true); assert.equal(punkte(20, 10, 4), 0); assert.equal(punkte(1, 10, 4), 100); });
test('Prüfung: Testdaten gültig, echte Daten brauchen Quellen', () => {
  for (const x of alle) assert.deepEqual(pruefe(x), []);
  assert.ok(pruefe({ ...v, testdaten: false }).some(x => x.includes('Quelle')));
  assert.ok(pruefe({ ...v, wltp_km: 900 }).length); assert.ok(pruefe({ ...v, preis_eur: '34900' }).length);
  const felder = Object.keys(v).filter(x => !['id', 'marke', 'modell', 'variante', 'testdaten', 'bestellbar'].includes(x));
  const quellen = [{ url: 'https://example.com', art: 'hersteller', abgerufen: '2026-12-22', felder: [...felder, 'version'] }], gut = { ...v, testdaten: false, quellen, version: { name: 'Facelift', seit: '2026-03' } };
  assert.deepEqual(pruefe(gut), []); assert.deepEqual(pruefe({ ...gut, version: { name: 'Facelift', seit: '2026' } }), []);
  for (const version of [undefined, { name: 'Facelift' }, { name: 'Facelift', seit: '2026-13' }, { seit: '2026' }]) assert.ok(pruefe({ ...gut, version }).some(x => x.includes('version')));
});
test('Echte Daten: gültig, mit Quelle und aktuell aus data/fahrzeuge.js gebaut', async () => {
  for (const x of echt) assert.deepEqual(pruefe(x), [], x.id);
  assert.equal(new Set(echt.map(x => x.id)).size, echt.length); assert.ok(echt.every(x => !x.testdaten));
  const { MODELLE } = await import('../data/fahrzeuge.js');
  assert.deepEqual(echt.map(x => [x.modell, x.variante, x.preis_eur, x.wltp_km]), MODELLE.flatMap(m => m.varianten.map(z => [m.modell, z[0], z[1], z[3]])), 'npm run daten fehlt');
});
test('Euro NCAP: beide Verfahren werden gelesen, falsche Form wird gemeldet', () => {
  const neu = bewerte({ ...v, ncap: { jahr: 2026, protokoll: 2026, werte: [73, 83, 86, 95] } }).aufgaben.find(a => a.id === 'ncap');
  assert.ok(Math.abs(neu.punkte - (84.25 - 50) / 45 * 100) < 1e-9); assert.match(neu.info, /neues Verfahren/);
  assert.ok(pruefe({ ...v, ncap: { jahr: 2025, erwachsene: 80 } }).length);
});
test('Herstellerbonus: abschaltbar, läuft ab und zählt getrennt von der Förderung', () => {
  const w = { ...v, bonus_eur: 5000, bonus_bis: '2026-12-31' }, k = STANDARD.kosten;
  assert.equal(kaufpreis(w, k), v.preis_eur - 5000); assert.equal(kaufpreis(w, { ...k, rabatt: 'liste' }), v.preis_eur);
  assert.equal(kaufpreis(w, { ...k, heute: '2026-12-31' }), v.preis_eur - 5000); assert.equal(kaufpreis(w, { ...k, heute: '2027-01-01' }), v.preis_eur);
  assert.equal(kaufpreis(w, { ...k, foerderung: 6000 }), v.preis_eur - 11000);
  assert.ok(pruefe({ ...w, bonus_bis: undefined }).length); assert.ok(bewerte(w).kosten100 < bewerte(v).kosten100);
});
test('Restwert richtet sich nach dem Preis mit Bonus, sonst würde ein hoher Nachlass doppelt helfen', () => {
  const w = { ...v, bonus_eur: 10000, bonus_bis: '2026-12-31' }, k = { ...STANDARD.kosten, modus: 'verkauf', jahre: 5 };
  assert.ok(Math.abs(fixkostenProKm(w, k).kauf - (v.preis_eur - 10000) * (1 - k.restwert / 100) / (5 * k.kmJahr)) < 1e-9);
});
test('Reichweite am Stück: Zahl für das Diagramm, leer wenn das Auto das Tempo nicht schafft', () => {
  const weit = x => bewerte(x).aufgaben.find(a => a.id === 'vollgas').reichweite;
  assert.ok(weit({ ...v, vmax_kmh: 200 }) > 100); assert.equal(weit({ ...v, vmax_kmh: 150 }), null);
});
test('Üblicher Rabatt: kommt zum Bonus dazu, bleibt nach dessen Ende und ist einzeln abschaltbar', () => {
  const w = { ...v, bonus_eur: 3000, bonus_bis: '2026-12-31', haendler_eur: 2000 }, k = STANDARD.kosten, p = v.preis_eur;
  assert.equal(kaufpreis(w, k), p - 5000); assert.equal(kaufpreis(w, { ...k, rabatt: 'bonus' }), p - 3000); assert.equal(kaufpreis(w, { ...k, rabatt: 'liste' }), p);
  assert.equal(kaufpreis(w, { ...k, heute: '2027-01-01' }), p - 2000); assert.ok(pruefe({ ...w, haendler_eur: p }).length);
});
test('Echte Rabatte: jede Variante hat einen Wert, Summe mit Bonus höchstens ein Drittel', () => {
  for (const x of echt) { const a = ((x.bonus_eur ?? 0) + x.haendler_eur) / x.preis_eur; assert.ok(Number.isInteger(x.haendler_eur) && a >= 0 && a < 1 / 3, `${x.id} ${a}`); }
  for (const x of echt) for (const q of x.quellen) assert.equal(new Set(q.felder).size, q.felder.length, `${x.id}: Feld doppelt`);
  assert.ok(echt.filter(x => x.marke === 'Tesla').every(x => x.haendler_eur === 0));
});
