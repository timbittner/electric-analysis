import { STANDARD, AUFGABEN, KATEGORIEN, INDEX_VERSION, FELDER, bewerte, pareto, pruefe } from './modell.js';

const $ = id => document.getElementById(id), kopie = x => JSON.parse(JSON.stringify(x));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const z = (x, n = 0) => x === null || x === undefined ? '–' : x.toLocaleString('de-DE', { minimumFractionDigits: n, maximumFractionDigits: n });
const euro = x => z(x, 2) + ' €', name = v => `${v.testdaten ? '' : v.marke + ' '}${v.modell} ${v.variante}`;
const zeit = h => { const m = Math.round(h * 60); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')} h`; };

const PROFILE = {
  standard: STANDARD.aufgaben,
  viel: { urlaub: 20, dienst: 25, vollgas: 15, winter: 5, stadt: 0, familie: 5, anhaenger: 0, ncap: 15, landstrasse: 15 },
  pendler: { urlaub: 5, dienst: 5, vollgas: 0, winter: 35, stadt: 25, familie: 5, anhaenger: 0, ncap: 15, landstrasse: 10 },
  familie: { urlaub: 25, dienst: 0, vollgas: 0, winter: 10, stadt: 5, familie: 30, anhaenger: 10, ncap: 20, landstrasse: 0 },
};
const LADEN = {
  wallbox: { heimpreis: 0.32, heimanteil: 90, acPreis: 0.52, dcPreis: 0.59 }, pv: { heimpreis: 0.16, heimanteil: 90, acPreis: 0.52, dcPreis: 0.59 },
  laterne: { heimpreis: 0.32, heimanteil: 0, acPreis: 0.52, dcPreis: 0.59 }, schnell: { heimpreis: 0.32, heimanteil: 0, acPreis: 0.59, dcPreis: 0.59 },
};
const POSTEN = { kauf: 'Kaufpreis', strom: 'Strom', versicherung: 'Versicherung', wartung: 'Wartung' };
const GELD = [['jahre', 'Haltedauer in Jahren', 1, 30, 1], ['kmJahr', 'Kilometer pro Jahr', 1000, 100000, 1000], ['restwert', 'Restwert in %', 0, 90, 1], ['foerderung', 'Förderung und Boni in €', 0, 20000, 500], ['versicherung', 'Versicherung pro Jahr in €', 0, 5000, 50], ['wartung', 'Wartung und Reparatur pro Jahr in €', 0, 5000, 50]];
const STROM = [['heimpreis', 'Zuhause, € je kWh', 0, 2, 0.01], ['heimanteil', 'Anteil zuhause in %', 0, 100, 5], ['acPreis', 'Öffentlich AC, € je kWh', 0, 2, 0.01], ['dcPreis', 'Schnelllader, € je kWh', 0, 2, 0.01]];
const ACHSEN = {
  kosten: { titel: 'Kosten pro 100 km', wert: b => b.kosten100, text: x => euro(x), tick: x => z(x) + ' €' },
  zeit: { titel: 'Reisezeit für 800 km, mit Laden', wert: b => b.aufgaben[0].stunden, text: zeit, tick: zeit },
  preis: { titel: 'Listenpreis', wert: b => b.fahrzeug.preis_eur, text: x => z(x) + ' €', tick: x => z(x / 1000) + ' Tsd. €' },
};

const anfang = () => ({ k: kopie(STANDARD), profil: 'standard', laden: 'wallbox', x: 'kosten', wahl: null, ohne: [] });
let S = anfang(), autos = [], erg = [];

// Gespeicherte Einstellungen über die Standardwerte legen, damit neue Felder nicht fehlen.
function uebernimm(d) {
  if (!d?.k) return;
  const n = anfang(), k = d.k;
  n.k = { ...n.k, ...k, tempo: { ...n.k.tempo, ...k.tempo }, aufgaben: { ...n.k.aufgaben, ...k.aufgaben }, kosten: { ...n.k.kosten, ...k.kosten } };
  S = { ...n, profil: d.profil ?? 'eigen', laden: d.laden ?? 'eigen', x: ACHSEN[d.x] ? d.x : 'kosten', wahl: d.wahl ?? null, ohne: Array.isArray(d.ohne) ? d.ohne : [] };
}
const merke = () => { try { localStorage.setItem('ea-einstellungen', JSON.stringify(S)); } catch {} };

function baue() {
  $('ver').textContent = 'v' + INDEX_VERSION;
  $('tempo').innerHTML = AUFGABEN.filter(a => a.tempo).map(a => `<div class="tempo" role="radiogroup" aria-label="Tempo ${a.name}"><span>${a.name}</span><span class="schilder">${[110, 130, 150, 160].map(t => `<label><input type="radio" id="t-${a.id}-${t}" name="t-${a.id}" value="${t}" aria-label="${t} km/h"><span>${t}</span></label>`).join('')}</span></div>`).join('');
  $('aufgaben').innerHTML = KATEGORIEN.map((kat, i) => `<div class="kat">${kat} <span id="kat-${i}"></span></div>` + AUFGABEN.filter(a => a.kat === i).map(a => `<div class="zeile" id="z-${a.id}"><input type="checkbox" id="an-${a.id}"><label for="an-${a.id}">${a.name}</label><input type="range" id="g-${a.id}" min="0" max="40" step="5" aria-label="Gewicht ${a.name}"><output id="o-${a.id}"></output></div>`).join('')).join('');
  $('posten').innerHTML = Object.entries(POSTEN).map(([id, n]) => `<label><input type="checkbox" id="p-${id}">${n}</label>`).join('');
  const felder = l => l.map(([id, n, min, max, s]) => `<div class="zahl" id="f-${id}"><label for="k-${id}">${n}</label><input type="number" inputmode="decimal" id="k-${id}" min="${min}" max="${max}" step="${s}"></div>`).join('');
  $('geld').innerHTML = felder(GELD); $('strom').innerHTML = felder(STROM);
  $('regeln').innerHTML = AUFGABEN.map(a => `<li><b>${a.name}${a.km ? `, ${a.km} km` : ''}.</b> ${a.regel}</li>`).join('');
}

function zeigeEinstellungen() {
  const k = S.k, summe = AUFGABEN.reduce((s, a) => s + (k.aus.includes(a.id) ? 0 : k.aufgaben[a.id]), 0) || 1;
  for (const a of AUFGABEN) {
    const an = !k.aus.includes(a.id);
    if (a.tempo) { const r = $(`t-${a.id}-${k.tempo[a.id]}`); if (r) r.checked = true; }
    $('an-' + a.id).checked = an; $('g-' + a.id).value = k.aufgaben[a.id]; $('g-' + a.id).disabled = !an;
    $('o-' + a.id).textContent = an ? z(k.aufgaben[a.id] / summe * 100) + '%' : '–'; $('z-' + a.id).classList.toggle('aus', !an);
  }
  KATEGORIEN.forEach((_, i) => { $('kat-' + i).textContent = z(AUFGABEN.filter(a => a.kat === i && !k.aus.includes(a.id)).reduce((s, a) => s + k.aufgaben[a.id], 0) / summe * 100) + ' %'; });
  $('frei').value = k.freieFahrt; $('freiw').textContent = k.freieFahrt + ' %';
  $('modus').value = k.kosten.modus; $('f-restwert').hidden = k.kosten.modus !== 'verkauf'; $('f-restwert').style.display = k.kosten.modus === 'verkauf' ? '' : 'none';
  $('modustext').textContent = k.kosten.modus === 'kaputt' ? `Kein Restwert. Der Kaufpreis verteilt sich auf ${z(k.kosten.jahre * k.kosten.kmJahr)} km.` : `Nur der Wertverlust zählt, verteilt auf ${z(k.kosten.jahre * k.kosten.kmJahr)} km.`;
  for (const p in POSTEN) $('p-' + p).checked = !k.kosten.aus.includes(p);
  for (const [id] of [...GELD, ...STROM]) if (document.activeElement !== $('k-' + id)) $('k-' + id).value = k.kosten[id];
  $('profil').value = S.profil; $('laden').value = S.laden; $('xachse').value = S.x;
}

const punktListe = () => erg.map(b => ({ b, id: b.fahrzeug.id, x: ACHSEN[S.x].wert(b), y: b.score })).filter(p => p.x !== null && p.y !== null);
let linie = [];

function rechne() {
  erg = autos.filter(v => !S.ohne.includes(v.marke)).map(v => bewerte(v, S.k)).sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
  linie = pareto(punktListe().filter(p => !p.b.unvollstaendig));
  if (!erg.some(b => b.fahrzeug.id === S.wahl)) S.wahl = (linie[Math.floor(linie.length / 2)] ?? { id: erg[0]?.fahrzeug.id }).id;
  const n = linie.length;
  if (n) {
    const teuer = linie[n - 1], guenstig = linie[0], A = ACHSEN[S.x];
    $('titel').textContent = `${n} von ${erg.length} Fahrzeugen ${n === 1 ? 'liegt' : 'liegen'} auf der Pareto-Linie`;
    $('unter').textContent = n > 1 ? `${name(guenstig.b.fahrzeug)} (Score ${z(guenstig.y)}, ${A.text(guenstig.x)}) bis ${name(teuer.b.fahrzeug)} (Score ${z(teuer.y)}, ${A.text(teuer.x)}). Zu jedem anderen mit vollständigen Daten gibt es einen Wagen, der mindestens so gut und nicht teurer oder langsamer ist.` : 'Ein Wagen schlägt alle anderen auf beiden Achsen.';
  } else { $('titel').textContent = 'Nichts zu vergleichen'; $('unter').textContent = 'Wähle mindestens eine Marke und eine Aufgabe mit Fahrstrecke aus.'; }
  zeichne(); tabelle(); detail(); merke();
}

const schritt = (spanne, n) => { const r = spanne / n, e = 10 ** Math.floor(Math.log10(r)); return [1, 2, 2.5, 5, 10].map(m => m * e).find(s => s >= r); };
function zeichne() {
  const svg = $('chart'), W = svg.clientWidth, H = svg.clientHeight, A = ACHSEN[S.x], alle = punktListe();
  if (!W || !H) return;
  // Sehr teure Ausreißer würden den Rest zusammendrücken. Sie stehen dann als Text unter dem Diagramm.
  const sx0 = alle.map(p => p.x).sort((a, b) => a - b), q = t => sx0[Math.floor((sx0.length - 1) * t)], grenze = sx0.length < 20 ? Infinity : q(0.75) + 1.5 * (q(0.75) - q(0.25));
  const P = alle.filter(p => p.x <= grenze || p.id === S.wahl), weg = alle.filter(p => !P.includes(p)).sort((a, b) => a.x - b.x);
  $('weg').hidden = !weg.length; $('weg').textContent = weg.length ? `Rechts außerhalb des Diagramms: ${weg.map(p => `${name(p.b.fahrzeug)} (Score ${z(p.y)}, ${A.text(p.x)})`).join(', ')}` : '';
  if (!P.length) { svg.innerHTML = `<text x="${W / 2}" y="${H / 2}" text-anchor="middle">Keine Daten für diese Auswahl</text>`; return; }
  const L = 40, R = 14, T = 14, B = 48, xs = P.map(p => p.x), ys = P.map(p => p.y);
  const sx = S.x === 'zeit' ? 0.5 : schritt((Math.max(...xs) - Math.min(...xs)) || Math.max(...xs) || 1, W < 560 ? 3 : 6);
  const x0 = Math.max(0, Math.floor((Math.min(...xs) - sx * 0.4) / sx) * sx), x1 = Math.ceil((Math.max(...xs) + sx * 0.4) / sx) * sx;
  const y0 = Math.max(0, Math.floor((Math.min(...ys) - 4) / 10) * 10), y1 = Math.min(100, Math.ceil((Math.max(...ys) + 4) / 10) * 10);
  const X = x => L + (x - x0) / (x1 - x0) * (W - L - R), Y = y => H - B - (y - y0) / (y1 - y0) * (H - T - B);
  const med = a => { const s = [...a].sort((p, q) => p - q), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  let h = `<rect x="${L}" y="${T}" width="${X(med(xs)) - L}" height="${Math.max(0, Y(med(ys)) - T)}" fill="var(--gut)"/>`;
  for (let y = y0; y <= y1; y += 10) h += `<line x1="${L}" x2="${W - R}" y1="${Y(y)}" y2="${Y(y)}" stroke="var(--linie)"/><text class="achse" x="${L - 8}" y="${Y(y) + 4}" text-anchor="end">${y}</text>`;
  const jede = Math.ceil(((x1 - x0) / sx + 1) / ((W - L) / 72));
  for (let i = 0, x = x0; x <= x1 + sx / 1e3; x = x0 + ++i * sx) if (i % jede === 0) h += `<text class="achse" x="${X(x)}" y="${H - B + 20}" text-anchor="middle">${A.tick(x)}</text>`;
  h += `<text class="achse" x="${(L + W - R) / 2}" y="${H - 6}" text-anchor="middle">${A.titel}</text><text class="achse" x="${L + 8}" y="${T + 16}">Score</text>`;
  h += `<polyline points="${linie.map(p => X(p.x) + ',' + Y(p.y)).join(' ')}" fill="none" stroke="var(--blau)" stroke-width="2" stroke-dasharray="2 5" stroke-linecap="round"/>`;
  // Beschriftung: erste freie Position, Pareto-Fahrzeuge zuerst. Ohne Platz bleibt nur der Tooltip.
  const auf = new Set(linie.map(p => p.id)), boxen = P.map(p => [X(p.x) - 8, Y(p.y) - 8, X(p.x) + 8, Y(p.y) + 8]), texte = {};
  linie.slice(1).forEach((p, i) => { const q = linie[i], ax = X(q.x), ay = Y(q.y), bx = X(p.x), by = Y(p.y), n = Math.ceil(Math.hypot(bx - ax, by - ay) / 6); for (let j = 1; j < n; j++) { const x = ax + (bx - ax) * j / n, y = ay + (by - ay) * j / n; boxen.push([x - 2, y - 2, x + 2, y + 2]); } });
  const mess = zeichne.c ??= document.createElement('canvas').getContext('2d'); mess.font = '600 14px Barlow, Arial';
  for (const p of [...P].sort((a, b) => auf.has(b.id) - auf.has(a.id))) {
    const w = mess.measureText(name(p.b.fahrzeug)).width + 4, x = X(p.x), y = Y(p.y);
    for (const [dx, dy] of [[-w / 2, -26], [12, -8], [-w - 12, -8], [-w / 2, 11], [8, -24], [-w - 8, -24], [8, 9], [-w - 8, 9]]) {
      const b = [x + dx, y + dy, x + dx + w, y + dy + 16];
      if (b[0] < L || b[2] > W || b[1] < T || b[3] > H - B || boxen.some(o => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1])) continue;
      boxen.push(b); texte[p.id] = `<text x="${b[0] + 2}" y="${b[1] + 13}" ${auf.has(p.id) ? 'font-weight="600"' : 'style="fill:var(--leise)"'}>${esc(name(p.b.fahrzeug))}</text>`; break;
    }
  }
  h += P.map(p => { const f = auf.has(p.id) ? 'var(--blau)' : 'var(--punkt)', hohl = p.b.unvollstaendig;
    return `<g class="wagen" data-id="${esc(p.id)}" tabindex="0" role="button" aria-label="${esc(name(p.b.fahrzeug))}, Score ${z(p.y)}, ${A.text(p.x)}">${p.id === S.wahl ? `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="12" fill="none" stroke="var(--ink)" stroke-width="2"/>` : ''}<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="7" fill="${hohl ? 'var(--bg)' : f}" stroke="${hohl ? f : 'var(--bg)'}" stroke-width="2"/><circle class="treffer" cx="${X(p.x)}" cy="${Y(p.y)}" r="18" fill="transparent"/>${texte[p.id] ?? ''}</g>`; }).join('');
  svg.innerHTML = h;
}

function tabelle() {
  const auf = new Set(linie.map(p => p.id));
  $('rang').tHead.innerHTML = `<tr><th>Rang</th><th>Fahrzeug</th><th>Score</th><th>Kosten pro 100 km</th><th>Listenpreis</th>${KATEGORIEN.map(k => `<th>${k}</th>`).join('')}<th class="l">Pareto</th></tr>`;
  $('rang').tBodies[0].innerHTML = erg.map((b, i) => `<tr data-id="${esc(b.fahrzeug.id)}" class="${b.fahrzeug.id === S.wahl ? 'an' : ''}"><td>${i + 1}</td><td><button type="button">${esc(name(b.fahrzeug))}</button>${b.fahrzeug.bestellbar === false ? ' <span class="hinweis">nicht bestellbar</span>' : ''}</td><td><b>${z(b.score)}</b></td><td>${b.kosten100 === null ? '–' : euro(b.kosten100)}</td><td>${z(b.fahrzeug.preis_eur)} €</td>${b.kategorien.map(x => `<td>${z(x)}</td>`).join('')}<td class="l">${b.unvollstaendig ? 'Daten fehlen' : auf.has(b.fahrzeug.id) ? 'ja' : ''}</td></tr>`).join('');
}

function detail() {
  const b = erg.find(x => x.fahrzeug.id === S.wahl); if (!b) { $('detail').innerHTML = ''; return; }
  const p = punktListe().find(q => q.id === S.wahl), auf = linie.some(q => q.id === S.wahl);
  const besser = p && !auf && !b.unvollstaendig ? linie.filter(q => q.x <= p.x && q.y >= p.y).pop() : null;
  const max = Math.max(...Object.values(b.anteile).map(x => x ?? 0), 0.01);
  $('detail').innerHTML = `<h2>${esc(name(b.fahrzeug))}: Score ${z(b.score)}, ${b.kosten100 === null ? 'keine Fahrkosten' : euro(b.kosten100) + ' pro 100 km'}</h2>
  <p style="margin-top:8px">${b.unvollstaendig ? 'Mindestens eine Aufgabe hat keine Daten. Der Score beruht nur auf den übrigen und ist nicht direkt vergleichbar.' : auf ? 'Liegt auf der Pareto-Linie. Mehr Score gibt es nur gegen Aufpreis oder mehr Zeit auf der gewählten Achse.' : besser ? `${esc(name(besser.b.fahrzeug))} schlägt ihn mit Score ${z(besser.y)} bei ${ACHSEN[S.x].text(besser.x)}.` : ''}</p>
  <div class="detail"><div><h3>Punkte je Aufgabe</h3>${b.aufgaben.map(a => `<div class="balken ${a.aktiv ? '' : 'aus'}"><span>${a.name}</span><div class="bahn"><i style="width:${a.punkte ?? 0}%"></i></div><b>${z(a.punkte)}</b><small>${esc(a.info)}${a.kwh100 ? `, ${z(a.kwh100, 1)} kWh/100 km` : ''}${a.aktiv ? '' : ', abgewählt'}</small></div>`).join('')}</div>
  <div><h3>Kosten pro 100 km</h3>${Object.entries(b.anteile).map(([id, x]) => `<div class="balken" style="grid-template-columns:110px minmax(0,1fr) 64px"><span>${id === 'kauf' && S.k.kosten.modus === 'verkauf' ? 'Wertverlust' : POSTEN[id]}</span><div class="bahn" style="grid-row:auto;grid-column:auto"><i style="width:${(x ?? 0) / max * 100}%"></i></div><b>${x === null ? '–' : euro(x)}</b></div>`).join('')}</div></div>${herkunft(b.fahrzeug)}`;
}

// Marken ein- und ausblenden. Die Pareto-Linie gilt dann nur für die sichtbaren Fahrzeuge.
function zeigeMarken() {
  const alle = [...new Set(autos.map(v => v.marke))].sort(); $('marken').hidden = alle.length < 2;
  $('marken').innerHTML = alle.map(m => `<label><input type="checkbox" value="${esc(m)}" ${S.ohne.includes(m) ? '' : 'checked'}>${esc(m)}</label>`).join('');
}
const ART = { hersteller: 'Hersteller', euroncap: 'Euro NCAP', sekundaer: 'Presse, Portal oder Wikipedia', evdb: 'evdb, freie Datenbank' };
const feldname = f => FELDER[f]?.[0] ?? { waermepumpe: 'Wärmepumpe', ncap: 'Euro NCAP' }[f] ?? f;
function herkunft(v) {
  if (!v.quellen?.length) return '';
  const l = v.quellen.map(q => `<li><a href="${/^https?:/.test(q.url) ? esc(q.url) : '#'}" target="_blank" rel="noopener">${esc(new URL(q.url).hostname.replace(/^www\./, ''))}</a>, ${ART[q.art] ?? esc(q.art)}, abgerufen ${esc(q.abgerufen.split('-').reverse().join('.'))}. ${esc(q.felder.map(feldname).join(', '))}</li>`).join('');
  return `<details><summary>Quellen, davon ${v.geschaetzt?.length ?? 0} Werte geschätzt</summary><ul>${l}${v.geschaetzt?.length ? `<li><b>Geschätzt oder ohne Beleg:</b> ${esc(v.geschaetzt.map(feldname).join(', '))}</li>` : ''}</ul></details>`;
}

function neu(voll = true) { zeigeEinstellungen(); if (voll) rechne(); }
const waehle = id => { S.wahl = id; zeichne(); tabelle(); detail(); merke(); };

function ereignisse() {
  $('konf').addEventListener('submit', e => e.preventDefault());
  $('konf').addEventListener('input', e => {
    const id = e.target.id, w = e.target.value, k = S.k, um = (l, x, an) => an ? l.filter(y => y !== x) : [...new Set([...l, x])];
    if (id.startsWith('t-')) { const [, a, t] = id.split('-'); k.tempo[a] = +t; }
    else if (id === 'frei') k.freieFahrt = +w;
    else if (id.startsWith('an-')) k.aus = um(k.aus, id.slice(3), e.target.checked);
    else if (id.startsWith('g-')) { k.aufgaben[id.slice(2)] = +w; S.profil = 'eigen'; }
    else if (id.startsWith('p-')) k.kosten.aus = um(k.kosten.aus, id.slice(2), e.target.checked);
    else if (id === 'profil') { if (PROFILE[w]) { k.aufgaben = { ...PROFILE[w] }; k.aus = []; S.profil = w; } }
    else if (id === 'modus') { k.kosten.modus = w; k.kosten.jahre = w === 'kaputt' ? 15 : 5; }
    else if (id === 'laden') { S.laden = w; Object.assign(k.kosten, LADEN[w] ?? {}); }
    else if (id.startsWith('k-')) { // Ungültige Zwischenstände beim Tippen nicht übernehmen
      if (w === '' || !(+w >= +e.target.min && +w <= +e.target.max)) return;
      k.kosten[id.slice(2)] = +w; if (STROM.some(f => f[0] === id.slice(2))) S.laden = 'eigen';
    } else return;
    neu();
  });
  $('konf').addEventListener('focusout', e => { if (e.target.type === 'number') setTimeout(zeigeEinstellungen); });
  $('reset').onclick = () => { const { wahl, ohne } = S; S = { ...anfang(), wahl, ohne }; neu(); };
  $('marken').onchange = e => { const m = e.target.value; S.ohne = e.target.checked ? S.ohne.filter(x => x !== m) : [...S.ohne, m]; rechne(); };
  $('xachse').onchange = e => { S.x = e.target.value; rechne(); };
  $('rang').onclick = e => { const t = e.target.closest('tbody tr'); if (t) waehle(t.dataset.id); };
  const c = $('chart'), tipp = $('tipp'), wagen = e => e.target.closest?.('.wagen');
  c.onclick = e => { const g = wagen(e); if (g) waehle(g.dataset.id); };
  c.onkeydown = e => { const g = wagen(e); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); const id = g.dataset.id; waehle(id); c.querySelector(`[data-id="${CSS.escape(id)}"]`)?.focus(); } };
  const zeig = (g, x, y) => { const p = punktListe().find(q => q.id === g.dataset.id); if (!p) return;
    tipp.innerHTML = `<b>${esc(name(p.b.fahrzeug))}</b>Score ${z(p.y, 1)}<br>${ACHSEN[S.x].titel}: ${ACHSEN[S.x].text(p.x)}${p.b.unvollstaendig ? '<br>Daten unvollständig' : ''}`; tipp.hidden = false;
    tipp.style.left = Math.max(8, Math.min(x + 14, innerWidth - tipp.offsetWidth - 8)) + 'px'; tipp.style.top = Math.max(8, y - tipp.offsetHeight - 14) + 'px'; };
  c.onpointermove = e => { const g = wagen(e); g ? zeig(g, e.clientX, e.clientY) : tipp.hidden = true; };
  c.onpointerleave = c.onfocusout = () => { tipp.hidden = true; };
  c.onfocusin = e => { const g = wagen(e); if (g) { const r = g.querySelector('.treffer').getBoundingClientRect(); zeig(g, r.right, r.top); } };
  $('vorlage').onclick = () => { $('json').value = JSON.stringify(autos, null, 1); };
  $('lade').onclick = () => {
    try {
      const l = JSON.parse($('json').value); if (!Array.isArray(l) || !l.length) throw new Error('Es muss eine nicht leere Liste sein.');
      const ids = new Set(), f = l.flatMap((v, i) => { const x = pruefe(v); if (ids.has(v?.id)) x.push('id doppelt'); ids.add(v?.id); return x.map(t => `${v?.id ?? 'Eintrag ' + (i + 1)}: ${t}`); });
      if (f.length) { $('meldung').textContent = `${f.length} Fehler, nichts übernommen:\n${f.slice(0, 20).join('\n')}`; return; }
      autos = l; S.ohne = []; zeigeMarken(); rechne(); $('meldung').textContent = `${l.length} Fahrzeuge übernommen.`;
    } catch (e) { $('meldung').textContent = 'Nicht lesbar: ' + e.message; }
  };
}

async function start(d) {
  baue();
  try { uebernimm(JSON.parse(localStorage.getItem('ea-einstellungen'))); } catch {}
  uebernimm(d); ereignisse(); zeigeEinstellungen();
  try { const r = await fetch('fahrzeuge.json'); if (!r.ok) throw new Error(r.status); autos = await r.json(); }
  catch { $('titel').textContent = 'Fahrzeugdaten konnten nicht geladen werden'; $('unter').textContent = 'Lade die Seite neu. Lokal braucht sie einen kleinen Webserver, siehe README.'; return; }
  zeigeMarken(); rechne();
  const ro = new ResizeObserver(zeichne); ro.observe($('chart')); document.fonts?.ready.then(zeichne);
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => S);
if (hot?.ready) hot.ready(start); else start(hot?.data);
