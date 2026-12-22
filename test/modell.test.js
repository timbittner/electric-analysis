import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { restwert, STANDARD, AUFGABEN, verbrauch, reise, bewerte, pareto, nachMitte, pruefe, fixkostenProKm, kaufpreis, punkte, nutzungsjahre, restkapazitaet } from '../site/modell.js';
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
  for (const x of [...alle, ...echt]) { const w = verbrauch(x, 130) / 10; assert.ok(w > 13 && w < (x.sitze >= 8 ? 44 : 33), `${x.id}: ${w}`); }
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
test('Bester Kompromiss: der Knick gewinnt, Ausreißer und Maßeinheit ändern nichts', () => {
  const p = [[10, 10], [12, 50], [14, 80], [25, 88], [40, 95], [30, 40], [35, 60], [20, 20]].map(([x, y], id) => ({ id, x, y })), ids = l => nachMitte(pareto(l), l).map(q => q.id);
  assert.equal(ids(p)[0], 2); assert.deepEqual(new Set(ids(p)), new Set([0, 1, 2, 3, 4]));
  assert.deepEqual(ids(p.map(q => ({ ...q, x: q.x * 1000 }))), ids(p));
  const viele = [0, 1, 2, 3, 4].flatMap(n => p.map(q => ({ id: q.id + n * 10, x: q.x + n * 0.1, y: q.y - n * 0.1 })));
  assert.deepEqual(ids([...viele, { id: 99, x: 400, y: 5 }]), ids(viele));
  assert.deepEqual(ids([p[0]]), [0]); assert.equal(ids([p[0], p[4]]).length, 2);
});
test('Echte Daten: gültig, mit Quelle und aktuell aus data/ gebaut', async () => {
  for (const x of echt) assert.deepEqual(pruefe(x), [], x.id);
  assert.equal(new Set(echt.map(x => x.id)).size, echt.length); assert.ok(echt.every(x => !x.testdaten));
  const { MODELLE } = await import('../data/fahrzeuge.js'), { MODELLE_WEITERE } = await import('../data/weitere.js'), { GEBRAUCHT } = await import('../data/gebraucht.js');
  assert.deepEqual(echt.map(x => [x.modell, x.variante, x.preis_eur, x.wltp_km]), [...MODELLE, ...MODELLE_WEITERE, ...GEBRAUCHT].flatMap(m => m.varianten.map(z => [m.modell, z[0], z[1], z[3]])), 'npm run daten fehlt');
  for (const x of echt.filter(x => x.gebraucht)) assert.ok(x.gebraucht.baujahr + x.gebraucht.alter_jahre === 2026 && !x.haendler_eur && !x.bonus_eur && x.id.startsWith('g-'), x.id);
  assert.ok(echt.every(x => x.messfaktor > 0.85 && x.messfaktor < 1.2), 'Messfaktor unplausibel');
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
  const w = { ...v, bonus_eur: 10000, bonus_bis: '2026-12-31' }, k = { ...STANDARD.kosten, modus: 'verkauf', jahre: 5, restwertArt: 'fest' };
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
  for (const x of echt.filter(x => !x.gebraucht)) { const a = ((x.bonus_eur ?? 0) + x.haendler_eur) / x.preis_eur; assert.ok(Number.isInteger(x.haendler_eur) && a >= 0 && a < 1 / 3, `${x.id} ${a}`); }
  for (const x of echt) for (const q of x.quellen) assert.equal(new Set(q.felder).size, q.felder.length, `${x.id}: Feld doppelt`);
  assert.ok(echt.filter(x => x.marke === 'Tesla').every(x => !x.haendler_eur));
});
test('Messungen: Temperatur zählt mit, eine einzelne Messung nur halb, ohne Test gilt das Mittel', async () => {
  const { abweichung, faktoren } = await import('../scripts/messungen.js'), nah = (x, y) => assert.ok(Math.abs(x - y) < 2e-3, `${x} statt ${y}`);
  const auto = (id, modell) => ({ ...v, id, modell }), a = auto('a', 'A'), a2 = auto('a2', 'A'), b = auto('b', 'B'), c = auto('c', 'C');
  const warm = verbrauch(v, 130) / 10, kalt = verbrauch(v, 130, { winter: true }) / 10, m = (id, x, rest = {}) => ({ id, art: 'autobahn', kwh: warm * x, kmh: 130, temp: 20, passt: 'genau', ...rest });
  nah(abweichung(m('a', 1.1), a), 1.1); nah(abweichung({ ...m('a', 1), kwh: kalt, temp: 0 }, a), 1); nah(abweichung(m('a', 1 / 0.9, { lv: true }), a), 1);
  assert.equal(abweichung(m('a', 1, { passt: 'anders' }), a), null); nah(abweichung({ ...m('a', 1), kwh: undefined, km: v.batterie_netto_kwh / warm * 100 }, a), 1); assert.equal(abweichung({ ...m('a', 1), art: 'winter' }, a), null);
  const autos = [a, a2, b, c], r = faktoren(autos, [m('a', 1.21), m('b', 1)]);
  nah(r.mitte, 1.105); assert.deepEqual(autos.map(x => x.messart), ['eigen', 'modell', 'eigen', 'mittel']);
  nah(a.messfaktor, Math.sqrt(1.21 * 1.105)); assert.ok(a2.messfaktor > c.messfaktor && a2.messfaktor < a.messfaktor); nah(c.messfaktor, 1.105); assert.ok(b.messfaktor > 1 && b.messfaktor < 1.105);
});
test('Messfaktor wirkt auf der Autobahn, nicht in der Stadt, und ist abschaltbar', () => {
  const w = { ...v, messfaktor: 1.1 };
  assert.ok(Math.abs(verbrauch(w, 130) / verbrauch(v, 130) - 1.1) < 1e-9); assert.equal(verbrauch(w, 50), verbrauch(v, 50));
  assert.equal(bewerte(w, { ...STANDARD, tests: false }).score, bewerte(v).score); assert.ok(bewerte(w).score < bewerte(v).score);
});
test('Gebrauchte: Restlaufzeit, gealterte Batterie, keine Förderung', () => {
  const g = { ...v, gebraucht: { alter_jahre: 3, km: 45000, baujahr: 2023 } }, k = STANDARD.kosten;
  assert.equal(nutzungsjahre(g, k), 12); assert.equal(nutzungsjahre({ ...g, gebraucht: { ...g.gebraucht, km: 90000 } }, k), 9);
  assert.equal(nutzungsjahre(g, { ...k, modus: 'verkauf', jahre: 5 }), 5); assert.equal(nutzungsjahre(v, k), 15);
  assert.equal(kaufpreis(g, { ...k, foerderung: 6000 }), v.preis_eur); assert.ok(restkapazitaet(g) < 1 && restkapazitaet(g) > 0.9); assert.equal(restkapazitaet(v), 1);
  const weit = x => bewerte(x).aufgaben.find(a => a.id === 'vollgas').reichweite;
  assert.ok(Math.abs(weit(g) / weit(v) - restkapazitaet(g)) < 1e-9); assert.ok(pruefe({ ...g, gebraucht: { alter_jahre: 3 } }).length);
});
test('Restwert je Modell: fällt mit den Jahren, folgt dem Modellwert, nie über dem Kaufpreis', () => {
  const k = j => ({ ...STANDARD.kosten, modus: 'verkauf', jahre: j, foerderung: 0 }), jung = { ...v, gebraucht: null }, w = [1, 2, 3, 4, 5, 8, 12, 20].map(j => restwert(jung, k(j)));
  for (let i = 1; i < w.length; i++) assert.ok(w[i] < w[i - 1] && w[i] > 0);
  assert.ok(Math.abs(restwert({ ...jung, restwert_3j: 51.7 }, k(3)) - v.preis_eur * 0.517 * 0.92) < 1e-6);
  assert.ok(restwert({ ...jung, restwert_3j: 55 }, k(5)) > restwert({ ...jung, restwert_3j: 45 }, k(5)));
  assert.equal(restwert({ ...jung, haendler_eur: v.preis_eur * 0.6 }, k(1)), v.preis_eur * 0.4);
});
test('Gebrauchte verlieren vom heutigen Preis aus weiter, aber langsamer als Neuwagen', () => {
  const k = { ...STANDARD.kosten, modus: 'verkauf', jahre: 5, foerderung: 0 }, alt = { ...v, gebraucht: { baujahr: 2022, alter_jahre: 4, km: 60000 } };
  assert.ok(restwert(alt, k) / alt.preis_eur > restwert({ ...v, gebraucht: null }, k) / v.preis_eur);
  assert.ok(restwert(alt, k) < alt.preis_eur);
});
test('Lieferzeit: Spanne und Quellen werden geprüft', () => {
  const l = { von: 3, bis: 6, bestand: false, ab: null, lager: null, quellen: [{ url: 'https://a.de/x', von: 3, bis: 6, stand: '2026-12' }] }, ok = x => !pruefe({ ...v, lieferung: { ...l, ...x } }).some(f => f.startsWith('lieferung'));
  assert.ok(ok({})); assert.ok(ok({ von: null, bis: null, bestand: true, quellen: [{ url: 'https://a.de/x', stand: '2026-12' }] }));
  for (const x of [{ von: 7 }, { bis: '6' }, { quellen: [] }, { quellen: [{ url: 'javascript:x', stand: '2026-12' }] }, { ab: 'bald' }, { lager: { anzahl: '<b>', url: 'https://a.de/', stand: '2026-12' } }]) assert.ok(!ok(x), JSON.stringify(x));
});
