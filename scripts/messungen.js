// Vergleicht unabhängige Autobahntests mit der Rechnung und leitet daraus messfaktor je Auto ab.
import { verbrauch, PHYSIK } from '../site/modell.js';

const median = l => { const s = [...l].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const rund = x => Math.round(x * 1000) / 1000;
const OHNE_ANGABE = 10; // °C, etwa Jahresmittel, wenn der Tester keine Temperatur nennt

/** Gemessener durch gerechneter Verbrauch bei gleichem Tempo und gleicher Temperatur. null, wenn die Messung nicht taugt. */
export function abweichung(m, v) {
  if (m.art !== 'autobahn' || m.passt === 'anders' || !(m.kmh >= 110 && m.kmh <= v.vmax_kmh) || !(m.kwh || m.km)) return null;
  const auto = { ...v, messfaktor: 1 }, kalt = Math.min(1, Math.max(0, (20 - (m.temp ?? OHNE_ANGABE)) / 20));
  const gerechnet = (verbrauch(auto, m.kmh) * (1 - kalt) + verbrauch(auto, m.kmh, { winter: true }) * kalt) / 10;
  return (m.kwh ? m.kwh * (m.lv ? 1 - PHYSIK.ladeverlustAc : 1) : (m.akku ?? v.batterie_netto_kwh) / m.km * 100) / gerechnet;
}

/** Schon derselbe Wagen streut zwischen zwei Tests um 10 %. Deshalb zieht die mittlere Abweichung aller Modelle wie eine
 *  weitere Messung mit: Ein Test zählt halb, viele zählen fast ganz. Ähnliche Autos und Schwestermodelle haben halbes Gewicht. */
export function faktoren(autos, messungen) {
  const modell = v => `${v.marke} ${v.modell} ${v.gebraucht ? 'alt' : 'neu'}`, je = new Map(autos.map(v => [v.id, []]));
  const nachId = new Map(autos.map(v => [v.id, v])), gruppen = new Map();
  for (const m of messungen) {
    const v = nachId.get(m.id), x = v && abweichung(m, v); if (!x || x < 0.7 || x > 1.5) continue;
    je.get(m.id).push({ x, g: m.passt === 'genau' ? 1 : 0.5 });
    gruppen.set(modell(v), [...(gruppen.get(modell(v)) ?? []), { x, id: m.id }]);
  }
  const mitte = gruppen.size ? median([...gruppen.values()].map(l => median(l.map(e => e.x)))) : 1;
  for (const v of autos) {
    const l = [...je.get(v.id), ...(gruppen.get(modell(v)) ?? []).filter(e => e.id !== v.id).map(e => ({ x: e.x, g: 0.5 }))];
    const g = l.reduce((s, e) => s + e.g, 1), summe = l.reduce((s, e) => s + e.g * Math.log(e.x), Math.log(mitte));
    Object.assign(v, { messfaktor: rund(Math.exp(summe / g)), messart: je.get(v.id).some(e => e.g === 1) ? 'eigen' : l.length ? 'modell' : 'mittel' });
  }
  return { mitte: rund(mitte), modelle: gruppen.size, messungen: [...gruppen.values()].flat().length };
}
