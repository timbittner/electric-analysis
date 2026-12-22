import { STANDARD, AUFGABEN, KATEGORIEN, FELDER, bewerte, bonusVon, haendlerVon, kaufpreis, nutzungsjahre, pareto, nachMitte, pruefe, restkapazitaet, restwert } from './modell.js';

const $ = id => document.getElementById(id), kopie = x => JSON.parse(JSON.stringify(x));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const z = (x, n = 0) => x === null || x === undefined ? '–' : x.toLocaleString('de-DE', { minimumFractionDigits: n, maximumFractionDigits: n });
const euro = x => z(x, 2) + ' €', name = v => `${v.testdaten || v.modell.startsWith(v.marke) ? '' : v.marke + ' '}${v.modell} ${v.variante}${v.gebraucht ? ' ' + v.gebraucht.baujahr : ''}`;
const zeit = h => { const m = Math.round(h * 60); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')} h`; };
const datum = s => s.split('-').reverse().join('.'), heute = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const hilfe = t => `<button type="button" class="q" aria-label="Erklärung" data-tipp="${esc(t)}">?</button>`;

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
const LADETEXT = 'Unterwegs auf langen Strecken lädst du immer am Schnelllader für 59 ct.';
// Die vier Fragen im Kopf: [Wert, Beschriftung, Erklärung]
const FRAGEN = [
  { id: 'profil', titel: 'Wie fährst du?', tipp: 'Legt fest, welche Aufgaben im Score wie stark zählen. Einzeln änderbar in den Feineinstellungen.', wahl: [
    ['standard', 'Gemischt', 'Alle neun Aufgaben zählen: Langstrecke, Alltag, Familie und Sicherheit je zu einem Viertel.'], ['viel', 'Viel Autobahn', '60 % Langstrecke. Reisezeit, Ladestopps und Reichweite bei hohem Tempo entscheiden.'],
    ['pendler', 'Pendeln', '60 % Alltag. Reichweite im Winter, Wendekreis und Länge entscheiden.'], ['familie', 'Familie', 'Kofferraum, Kindersitze, Urlaubsfahrt und Unfallschutz entscheiden. Beschleunigung zählt nicht.']] },
  { id: 'laden', titel: 'Wo lädst du?', tipp: 'Bestimmt den Strompreis im Alltag. Preise änderbar in den Feineinstellungen.', wahl: [
    ['wallbox', 'Zuhause', `90 % zuhause für 32 ct/kWh, 10 % öffentlich für 52 ct. ${LADETEXT}`], ['pv', 'Mit Solar', `90 % zuhause, durch eigenen Solarstrom im Schnitt 16 ct/kWh. ${LADETEXT}`],
    ['laterne', 'Öffentlich', `Keine eigene Lademöglichkeit, alles an öffentlichen Säulen für 52 ct/kWh. ${LADETEXT}`], ['schnell', 'Nur Schnelllader', 'Jede Ladung am Schnelllader für 59 ct/kWh.']] },
  { id: 'modus', titel: 'Wie lange behältst du es?', tipp: 'Bestimmt, wie viel vom Kaufpreis auf jeden Kilometer entfällt.', wahl: [
    ['kaputt', 'Bis es kaputt ist', '15 Jahre mit 15.000 km im Jahr. Der ganze Kaufpreis verteilt sich auf 225.000 km, ein Restwert zählt nicht. Bei Gebrauchten zählen nur die Jahre und Kilometer, die noch übrig sind.'], ['verkauf', '5 Jahre, dann verkaufen', 'Nur der Wertverlust zählt. Der Verkaufspreis ist je Modell und Alter geschätzt, ein Neuwagen bringt nach fünf Jahren etwa 39 % vom Listenpreis.']] },
];
const FOERDERTIPP = 'Zuschuss vom Staat für Neuwagen, nur für private Käufer mit höchstens 80.000 € zu versteuerndem Haushaltseinkommen, mit zwei Kindern 90.000 €. Es gibt 3.000 € für jeden, 500 € je Kind (höchstens 1.000 €), dazu 1.000 € bis 60.000 € Einkommen oder 2.000 € bis 45.000 €.';
const POSTEN = { kauf: ['Kaufpreis', 'Kaufpreis nach Rabatt und Förderung, verteilt auf alle Kilometer. Beim Verkauf zählt nur der Wertverlust.'], strom: ['Strom', 'Strom für die Aufgaben, mit Ladeverlusten.'], versicherung: ['Versicherung', 'Für alle Autos gleich hoch angesetzt, Typklassen fehlen noch.'], wartung: ['Wartung', 'Wartung, Reifen und Reparatur, für alle Autos gleich hoch angesetzt.'] };
const GELD = [['jahre', 'Haltedauer in Jahren', 1, 30, 1, 'So lange fährst du das Auto. Bei "Bis es kaputt ist" zählt das Alter ab Neuzulassung.'], ['kmJahr', 'Kilometer pro Jahr', 1000, 100000, 1000, 'Mehr Kilometer verteilen den Kaufpreis auf mehr Strecke, jeder Kilometer wird billiger.'], ['restwert', 'Restwert in %', 0, 90, 1, 'So viel vom Preis nach Rabatt bekommst du beim Verkauf zurück, bei jedem Auto gleich viel.'],
  ['versicherung', 'Versicherung, € pro Jahr', 0, 5000, 50, 'Haftpflicht und Kasko zusammen.'], ['wartung', 'Wartung, € pro Jahr', 0, 5000, 50, 'Inspektion, Reifen und Reparaturen im Jahresschnitt.']];
const STROM = [['heimpreis', 'Zuhause, € je kWh', 0, 2, 0.01, 'Dein Haushaltsstrom oder Autostromtarif.'], ['heimanteil', 'Anteil zuhause in %', 0, 100, 5, 'So viel vom Alltagsstrom lädst du zuhause, den Rest an normalen öffentlichen Säulen.'], ['acPreis', 'Öffentlich, € je kWh', 0, 2, 0.01, 'Preis an normalen Säulen mit bis zu 22 kW.'], ['dcPreis', 'Schnelllader, € je kWh', 0, 2, 0.01, 'Preis an der Autobahn. Gilt für alles, was du auf langen Strecken nachlädst.']];

const stellen = schritt => schritt % 1 === 0 ? 0 : schritt * 10 % 1 === 0 ? 1 : 2; // so viele Nachkommastellen braucht die Achse
const ACHSEN = {
  kosten: { titel: 'Kosten pro 100 km', wert: b => b.kosten100, text: x => euro(x), tick: (x, s) => z(x, stellen(s)) + ' €', bei: 'bei gleichen Kosten' },
  preis: { titel: 'Kaufpreis nach Rabatt und Förderung', wert: b => kaufpreis(b.fahrzeug, S.k.kosten), text: x => z(x) + ' €', tick: (x, s) => z(x / 1000, stellen(s / 1000)) + ' Tsd. €', bei: 'bei gleichem Preis' },
};
const aufgabe = (b, id) => b.aufgaben.find(a => a.id === id);
// Was nach oben zeigt. dir = -1 heißt: weniger ist besser, die Skala steht dann kopf. tempo nennt die Aufgabe, deren Tempo gilt.
const MASSE = {
  score: { titel: () => 'Score', dir: 1, wert: b => b.score, text: x => z(x), tick: (x, s) => z(x, stellen(s)), balken: x => x, ecke: 'kann viel, kostet wenig', kann: b => `kann ${b} mehr`, voll: b => !b.unvollstaendig },
  zeit: { titel: () => `Reisezeit für 800 km bei ${S.k.tempo.urlaub} km/h`, dir: -1, tempo: 'urlaub', wert: b => aufgabe(b, 'urlaub').stunden, text: zeit, tick: zeit, balken: x => (12 - x) / 6 * 100, ecke: 'schnell da, kostet wenig', kann: b => `ist ${b} schneller am Ziel`, voll: () => true },
  weit: { titel: () => `Reichweite am Stück bei ${S.k.tempo.vollgas} km/h`, dir: 1, tempo: 'vollgas', wert: b => aufgabe(b, 'vollgas').reichweite, text: x => z(x) + ' km', tick: x => z(x) + ' km', balken: x => x / 4.5, ecke: 'kommt weit, kostet wenig', kann: b => `kommt ${b} weiter`, voll: () => true },
};
const monat = s => s.split('-').reverse().join('/'), km = x => z(x) + ' km', jahre = x => z(x, x % 1 ? 1 : 0) + (x === 1 ? ' Jahr' : ' Jahre');
const stand = v => v.gebraucht ? `${v.version ? v.version.name + ', ' : ''}${jahre(v.gebraucht.alter_jahre)} alt, ${km(v.gebraucht.km)}` : v.version ? `${v.version.name}, seit ${monat(v.version.seit)}` : '';
const STANDTIPP = 'Welcher Bauzustand gemeint ist. "Seit" nennt den Monat, ab dem es das Auto mit genau diesen Werten in Deutschland gibt. Der Preis gilt für einen Neuwagen.', ALTTIPP = 'Typischer Preis in Deutschland für dieses Alter und diese Laufleistung. Einzelne Angebote weichen ab. Die gealterte Batterie ist eingerechnet.';
const ZUSTAND = [['neu', 'Neu', 'Neuwagen ein- oder ausblenden.'], ['gebraucht', 'Gebraucht', 'Gebrauchtwagen ein- oder ausblenden. Im Diagramm sind sie eckig.']];
const RESTTIPP = 'Geschätzt: Marktpreise von E-Autos nach drei und fünf Jahren, angepasst an Modelle mit eigenen Zahlen, abzüglich 8 % für den Verkauf von privat. Gilt für etwa 15.000 bis 20.000 km im Jahr. Wer mehr fährt, bekommt weniger.';
const LIEFERTIPP = 'Zeit von der Bestellung bis zur Übergabe. Es zählt die längste Angabe, die wir für ein Modell gefunden haben. Gebrauchte und Autos aus dem Bestand gelten als sofort lieferbar.';
// Monate bis zur Übergabe nach der längsten Angabe. null = keine Angabe gefunden.
const warten = v => v.gebraucht || v.lieferung?.bestand ? 0 : v.lieferung?.bis ?? null;
const spanne = (a, b) => a === b ? `${a} Monate` : `${a} bis ${b} Monate`;
const lieferzeit = v => { const l = v.lieferung; return v.gebraucht || !l ? '' : l.bestand ? 'nur noch Bestand' : l.bis ? spanne(l.von, l.bis) : ''; };
const SPALTEN = [
  { id: 'score', name: 'Score', wert: b => b.score, ab: true, tipp: '0 bis 100 Punkte. Gewichteter Mittelwert der neun Aufgaben.' },
  { id: 'kosten', name: '€ pro 100 km', wert: b => b.kosten100, tipp: 'Kaufpreis, Strom, Versicherung und Wartung zusammen, gemittelt über die Aufgaben.' },
  { id: 'preis', name: 'Kaufpreis', wert: b => kaufpreis(b.fahrzeug, S.k.kosten), tipp: 'Neu: Listenpreis abzüglich Rabatt und Förderung. Gebraucht: typischer Marktpreis.' },
  ...KATEGORIEN.map((name, i) => ({ id: 'k' + i, name, wert: b => b.kategorien[i], ab: true, tipp: `0 bis 100 Punkte aus: ${AUFGABEN.filter(a => a.kat === i).map(a => a.name).join(', ')}.` })),
];
const KURZ = 12;

const anfang = () => ({ k: kopie(STANDARD), profil: 'standard', laden: 'wallbox', x: 'kosten', y: 'score', wahl: null, ohne: [], ohneZustand: [], liefer: 0, sort: { id: 'score', ab: true }, folge: 'auf' });
let S = anfang(), autos = [], erg = [], linie = [], alleZeilen = false, blick = null, karte = null;

// Gespeicherte Einstellungen über die Standardwerte legen, damit neue Felder nicht fehlen.
function uebernimm(d) {
  if (!d?.k) return;
  const n = anfang(), k = d.k;
  n.k = { ...n.k, ...k, tempo: { ...n.k.tempo, ...k.tempo }, aufgaben: { ...n.k.aufgaben, ...k.aufgaben }, kosten: { ...n.k.kosten, ...k.kosten } };
  if (!['markt', 'bonus', 'liste'].includes(k.kosten?.rabatt)) n.k.kosten.rabatt = k.kosten?.bonus === false ? 'liste' : 'markt';
  delete n.k.kosten.bonus;
  S = { ...n, profil: d.profil ?? 'eigen', laden: d.laden ?? 'eigen', x: ACHSEN[d.x] ? d.x : 'kosten', y: MASSE[d.y] ? d.y : d.x === 'zeit' ? 'zeit' : 'score', wahl: d.wahl ?? null, ohne: Array.isArray(d.ohne) ? d.ohne : [], ohneZustand: Array.isArray(d.ohneZustand) ? d.ohneZustand : [], liefer: [3, 6].includes(d.liefer) ? d.liefer : 0, sort: SPALTEN.some(s => s.id === d.sort?.id) ? { id: d.sort.id, ab: !!d.sort.ab } : n.sort, folge: ['ab', 'mitte'].includes(d.folge) ? d.folge : 'auf' };
}
const merke = () => { try { localStorage.setItem('ea-einstellungen', JSON.stringify(S)); } catch {} };

function baue() {
  const foerderung = [0, 3000, 3500, 4000, 4500, 5000, 5500, 6000];
  $('fragen').innerHTML = FRAGEN.map(f => `<fieldset><legend>${f.titel} <em id="${f.id}-eigen" hidden>angepasst</em>${hilfe(f.tipp)}</legend><div class="wahl">${f.wahl.map(([w, n, t]) => `<label data-tipp="${esc(t)}"><input type="radio" name="${f.id}" id="${f.id}-${w}" value="${w}" aria-description="${esc(t)}"><span>${n}</span></label>`).join('')}</div></fieldset>`).join('')
    + `<fieldset><legend>Was geht vom Preis ab? ${hilfe('Zieht Rabatte und Förderung vom Listenpreis ab. Überführung kommt immer dazu.')}</legend><div class="preis"><label id="rabatt-l">Rabatt <select id="rabatt"><option value="markt">wie üblich</option><option value="bonus">nur Hersteller</option><option value="liste">keiner</option></select></label><label data-tipp="${esc(FOERDERTIPP)}">Staatliche Förderung <select id="foerderung" aria-description="${esc(FOERDERTIPP)}">${foerderung.map(x => `<option value="${x}">${x ? z(x) + ' €' : 'keine'}</option>`).join('')}</select></label></div></fieldset>`;
  $('tempo').innerHTML = AUFGABEN.filter(a => a.tempo).map(a => `<div class="tempo" role="radiogroup" aria-label="Tempo ${a.name}"><span>${a.name}</span><span class="schilder">${[110, 130, 150, 160].map(t => `<label data-tipp="${a.name} mit ${t} km/h auf freier Strecke."><input type="radio" id="t-${a.id}-${t}" name="t-${a.id}" value="${t}" aria-label="${t} km/h"><span>${t}</span></label>`).join('')}</span></div>`).join('');
  $('diagrammtempo').innerHTML = `<span class="schilder">${[110, 130, 150, 160].map(t => `<label data-tipp="Wunschtempo ${t} km/h. Gilt auch für diese Aufgabe im Score."><input type="radio" id="d-${t}" name="d-tempo" value="${t}" aria-label="${t} km/h"><span>${t}</span></label>`).join('')}</span>`;
  $('aufgaben').innerHTML = KATEGORIEN.map((kat, i) => `<div class="kat">${kat} <span id="kat-${i}"></span></div>` + AUFGABEN.filter(a => a.kat === i).map(a => `<div class="zeile" id="z-${a.id}" data-tipp="${esc(a.regel)}"><input type="checkbox" id="an-${a.id}" aria-description="${esc(a.regel)}"><span><label for="an-${a.id}">${a.name}</label>${hilfe(a.regel)}</span><input type="range" id="g-${a.id}" min="0" max="40" step="5" aria-label="Gewicht ${a.name}"><output id="o-${a.id}"></output></div>`).join('')).join('');
  $('posten').innerHTML = Object.entries(POSTEN).map(([id, [n, t]]) => `<label data-tipp="${esc(t)}"><input type="checkbox" id="p-${id}" aria-description="${esc(t)}">${n}</label>`).join('');
  const felder = l => l.map(([id, n, min, max, s, t]) => `<div class="zahl" id="f-${id}" data-tipp="${esc(t)}"><span><label for="k-${id}">${n}</label>${hilfe(t)}</span><input type="number" inputmode="decimal" id="k-${id}" min="${min}" max="${max}" step="${s}" aria-description="${esc(t)}"></div>`).join('');
  $('geld').innerHTML = `<div class="zahl" id="f-restwertart" data-tipp="${esc(RESTTIPP)}"><span><label for="restwertart">Restwert</label>${hilfe(RESTTIPP)}</span><select id="restwertart" aria-description="${esc(RESTTIPP)}"><option value="modell">je Modell geschätzt</option><option value="fest">fester Anteil</option></select></div>` + felder(GELD); $('strom').innerHTML = felder(STROM);
  $('regeln').innerHTML = AUFGABEN.map(a => `<li><b>${a.name}${a.km ? `, ${a.km} km` : ''}.</b> ${a.regel}</li>`).join('');
}

function zeigeEinstellungen() {
  const k = S.k, summe = AUFGABEN.reduce((s, a) => s + (k.aus.includes(a.id) ? 0 : k.aufgaben[a.id]), 0) || 1;
  const ist = { profil: S.profil, laden: S.laden, modus: k.kosten.modus };
  for (const f of FRAGEN) { let treffer = false; for (const [w] of f.wahl) { const an = ist[f.id] === w; $(`${f.id}-${w}`).checked = an; treffer ||= an; } $(f.id + '-eigen').hidden = treffer; }
  $('rabatt').value = k.kosten.rabatt; $('tests').checked = k.tests !== false;
  const fs = $('foerderung'); if (![...fs.options].some(o => +o.value === k.kosten.foerderung)) fs.add(new Option(z(k.kosten.foerderung) + ' €', k.kosten.foerderung)); fs.value = k.kosten.foerderung;
  for (const a of AUFGABEN) {
    const an = !k.aus.includes(a.id);
    if (a.tempo) { const r = $(`t-${a.id}-${k.tempo[a.id]}`); if (r) r.checked = true; }
    $('an-' + a.id).checked = an; $('g-' + a.id).value = k.aufgaben[a.id]; $('g-' + a.id).disabled = !an;
    $('o-' + a.id).textContent = an ? z(k.aufgaben[a.id] / summe * 100) + ' %' : '–'; $('z-' + a.id).classList.toggle('aus', !an);
  }
  KATEGORIEN.forEach((_, i) => { $('kat-' + i).textContent = z(AUFGABEN.filter(a => a.kat === i && !k.aus.includes(a.id)).reduce((s, a) => s + k.aufgaben[a.id], 0) / summe * 100) + ' %'; });
  $('frei').value = k.freieFahrt; $('freiw').textContent = k.freieFahrt + ' %';
  $('restwertart').value = k.kosten.restwertArt; $('f-restwertart').hidden = k.kosten.modus !== 'verkauf'; $('f-restwert').hidden = k.kosten.modus !== 'verkauf' || k.kosten.restwertArt !== 'fest';
  $('liefer').value = S.liefer;
  for (const p in POSTEN) $('p-' + p).checked = !k.kosten.aus.includes(p);
  for (const [id] of [...GELD, ...STROM]) if (document.activeElement !== $('k-' + id)) $('k-' + id).value = k.kosten[id];
  $('xachse').value = S.x; $('yachse').value = S.y;
  const t = MASSE[S.y].tempo; $('diagrammtempo').hidden = !t;
  if (t) for (const e of $('diagrammtempo').querySelectorAll('input')) e.checked = +e.value === k.tempo[t];
}

// y ist immer so gedreht, dass mehr besser ist. Den lesbaren Wert liefert wertText.
const punktListe = () => { const M = MASSE[S.y]; return erg.map(b => { const y = M.wert(b); return { b, id: b.fahrzeug.id, x: ACHSEN[S.x].wert(b), y: y === null ? null : y * M.dir, voll: M.voll(b) }; }).filter(p => p.x !== null && p.y !== null); };
const wertText = p => MASSE[S.y].text(p.y * MASSE[S.y].dir);

function rechne() {
  S.k.kosten.heute = heute();
  erg = autos.filter(v => !S.ohne.includes(v.marke) && !S.ohneZustand.includes(v.gebraucht ? 'gebraucht' : 'neu') && (!S.liefer || (warten(v) ?? 99) <= S.liefer)).map(v => bewerte(v, S.k)).sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
  linie = pareto(punktListe().filter(p => p.voll));
  if (!erg.some(b => b.fahrzeug.id === S.wahl)) S.wahl = (linie[Math.floor(linie.length / 2)] ?? { id: erg[0]?.fahrzeug.id }).id;
  const n = linie.length;
  $('titel').textContent = !n ? 'Nichts zu vergleichen' : n === 1 ? `${name(linie[0].b.fahrzeug)} schlägt alle` : `${n} von ${erg.length} E-Autos sind unschlagbar`;
  $('unter').textContent = !n ? S.y === 'weit' && erg.length ? `Keins der gewählten Autos fährt ${S.k.tempo.vollgas} km/h.` : 'Wähle mehr Marken, eine längere Lieferzeit oder eine Aufgabe mit Fahrstrecke aus.' : n === 1 ? 'Kein anderes Auto ist bei dieser Einstellung in einem der beiden Punkte besser.' : `Kein anderes Auto ${S.y === 'score' ? 'mit vollständigen Daten ' : ''}${MASSE[S.y].kann(ACHSEN[S.x].bei)}.`;
  zeichne(); beste(); tabelle(); detail(); merke();
}

const schritt = (spanne, n) => { const r = spanne / n, e = 10 ** Math.floor(Math.log10(r)); return [1, 2, 2.5, 5, 10].map(m => m * e).find(s => s >= r); };
function zeichne() {
  const svg = $('chart'), W = svg.clientWidth, H = svg.clientHeight, A = ACHSEN[S.x], M = MASSE[S.y], alle = punktListe();
  if (!W || !H) return;
  // Sehr teure Ausreißer würden den Rest zusammendrücken. Am Rand steht nur ihre Zahl, ausgewählte bleiben sichtbar.
  const sx0 = alle.map(p => p.x).sort((a, b) => a - b), q = t => sx0[Math.floor((sx0.length - 1) * t)], grenze = sx0.length < 20 ? Infinity : q(0.75) + 1.5 * (q(0.75) - q(0.25));
  // Nummern, die im Diagramm Platz haben. Liegen zwei übereinander, bleibt die andere ein kleiner Punkt, bis man hineinzoomt.
  const mitNr = new Set();
  let P = alle.filter(p => p.x <= grenze || p.id === S.wahl); const weg = alle.filter(p => !P.includes(p)).sort((a, b) => a.x - b.x);
  const auf = new Set(linie.map(p => p.id)); $('zoom').hidden = !P.length;
  if (!P.length) { karte = null; svg.innerHTML = `<text x="${W / 2}" y="${H / 2}" text-anchor="middle">Keine Daten für diese Auswahl</text>`; return; }
  const L = S.y === 'score' ? 34 : S.y === 'zeit' ? 56 : 60, R = 8, T = 34, B = 48, xs = P.map(p => p.x), ys = P.map(p => p.y);
  let sx = schritt((Math.max(...xs) - Math.min(...xs)) || Math.max(...xs) || 1, W < 560 ? 5 : 6);
  const randx = (Math.max(...xs) - Math.min(...xs)) * 0.05 || sx * 0.4;
  let x0 = Math.max(0, Math.min(...xs) - randx), x1 = Math.max(...xs) + randx;
  let sy = S.y === 'zeit' ? 0.5 : schritt((Math.max(...ys) - Math.min(...ys)) || 10, 6), luft = (Math.max(...ys) - Math.min(...ys)) * 0.07 || sy * 0.4;
  let y0 = Math.max(M.dir > 0 ? 0 : -Infinity, Math.min(...ys) - luft), y1 = Math.min(S.y === 'score' ? 100 : Infinity, Math.max(...ys) + luft);
  // Ohne Zoom passt alles bis auf die Ausreißer ins Bild. Mit Zoom gilt der gewählte Ausschnitt, der auch bis zu den Ausreißern reicht.
  karte = { L, R, T, B, W, H, ganz: { x0, x1, y0, y1 }, rand: Math.max(x1, ...alle.map(p => p.x + sx * 0.4)) };
  if (blick) {
    ({ x0, x1, y0, y1 } = blick); sx = schritt(x1 - x0, W < 560 ? 4 : 6); sy = S.y === 'zeit' ? [1 / 60, 1 / 30, 1 / 12, 1 / 6, 1 / 4, 1 / 2].find(s => (y1 - y0) / s <= 7) ?? 1 : schritt(y1 - y0, 6);
    P = alle.filter(p => p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1);
  }
  svg.classList.toggle('gezoomt', !!blick); $('zoom-ganz').disabled = $('zoom-raus').disabled = !blick; $('zoom-rein').disabled = !!blick && (x1 - x0) / (karte.ganz.x1 - karte.ganz.x0) < 1.01 / ZOOM;
  const X = x => L + (x - x0) / (x1 - x0) * (W - L - R), Y = y => H - B - (y - y0) / (y1 - y0) * (H - T - B);
  const folge = reihe(), nummer = id => folge.findIndex(p => p.id === id) + 1;
  for (const p of [...folge].sort((a, b) => (b.id === S.wahl) - (a.id === S.wahl))) if (P.some(o => o.id === p.id) && ![...mitNr].some(id => { const o = linie.find(l => l.id === id); return Math.hypot(X(o.x) - X(p.x), Y(o.y) - Y(p.y)) < 23; })) mitNr.add(p.id);
  const klein = P.length > 120 ? (W < 560 ? 4 : 5.5) : 6.5, gross = p => mitNr.has(p.id) ? 11 : auf.has(p.id) ? klein + 1 : klein;
  const ecke = !blick && !linie.some(p => X(p.x) < L + 185 && Y(p.y) < T + 40);
  const med = a => { const s = [...a].sort((p, q) => p - q), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const gx = Math.min(W - R, X(med(xs))), gy = Math.min(H - B, Y(med(ys)));
  let h = `<clipPath id="ausschnitt"><rect x="${L}" y="${T}" width="${W - L - R}" height="${H - T - B}"/></clipPath><rect x="${L}" y="${T}" width="${Math.max(0, gx - L)}" height="${Math.max(0, gy - T)}" rx="6" fill="var(--gut)"/>`;
  for (let y = Math.ceil(y0 / sy - 1e-6) * sy || 0; y <= y1 + sy / 1e3; y += sy) h += `<line x1="${L}" x2="${W - R}" y1="${Y(y)}" y2="${Y(y)}" stroke="var(--linie)"/><text class="achse" x="${L - 8}" y="${Y(y) + 4}" text-anchor="end">${M.tick(y * M.dir, sy)}</text>`;
  const jede = Math.ceil(((x1 - x0) / sx + 1) / ((W - L) / 72));
  const xa = Math.ceil(x0 / sx - 1e-6) * sx || 0;
  for (let i = 0, x = xa; x <= x1 + sx / 1e3; x = xa + ++i * sx) if (i % jede === 0) h += `<text class="achse" x="${X(x)}" y="${H - B + 20}" text-anchor="${X(x) > W - R - 20 ? 'end' : X(x) < L + 12 && blick ? 'start' : 'middle'}">${A.tick(x, sx)}</text>`;
  h += `<text class="achse" x="${(L + W - R) / 2}" y="${H - 4}" text-anchor="middle">${A.titel}</text><text class="achse" x="0" y="14">${M.titel()}${M.dir < 0 ? ', kürzer ist oben' : ''}</text>${!ecke ? '' : `<text class="ecke" x="${L + 10}" y="${T + 21}" data-tipp="Je weiter links oben, desto besser.">${M.ecke}</text>`}`;
  h += `<polyline points="${linie.map(p => X(p.x) + ',' + Y(p.y)).join(' ')}" fill="none" stroke="var(--blau)" stroke-width="2" stroke-dasharray="2 5" stroke-linecap="round" clip-path="url(#ausschnitt)"/>`;
  // Beschriftung: erste freie Position, unschlagbare und das gewählte zuerst, sonst höchstens 10. Der Rest hat den Hover-Text.
  const rang = p => (p.id === S.wahl) * 4 + (p.id === folge[0]?.id) * 2 + auf.has(p.id), boxen = P.map(p => { const r = mitNr.has(p.id) ? 11 : 8; return [X(p.x) - r, Y(p.y) - r, X(p.x) + r, Y(p.y) + r]; }), texte = {};
  if (ecke) boxen.push([L, T, L + 195, T + 30]);
  if (weg.length && !blick) { h += `<text class="achse" x="${W - R}" y="${T + 18}" text-anchor="end" text-decoration="underline" data-tipp="Passen nicht ins Diagramm: ${esc(weg.map(p => name(p.b.fahrzeug)).join(', '))}. Du findest sie unten in der Tabelle, oder zoome hinein und schiebe das Diagramm nach links.">+${weg.length} teurere ›</text>`; boxen.push([W - R - 110, T, W, T + 26]); }
  linie.slice(1).forEach((p, i) => { const q = linie[i], ax = X(q.x), ay = Y(q.y), bx = X(p.x), by = Y(p.y), n = Math.ceil(Math.hypot(bx - ax, by - ay) / 6); for (let j = 1; j < n; j++) { const x = ax + (bx - ax) * j / n, y = ay + (by - ay) * j / n; boxen.push([x - 2, y - 2, x + 2, y + 2]); } });
  const mess = zeichne.c ??= document.createElement('canvas').getContext('2d'); mess.font = '600 14px Barlow, Arial'; let rest = P.length <= 25 ? 25 : W < 560 ? 0 : 10;
  for (const p of [...P].sort((a, b) => rang(b) - rang(a))) {
    if (!rang(p) && rest <= 0) break;
    const v = p.b.fahrzeug, t = W < 560 ? name(v).slice(v.testdaten || v.modell.startsWith(v.marke) ? 0 : v.marke.length + 1) : name(v), w = mess.measureText(t).width + 4, x = X(p.x), y = Y(p.y), r = p.id === S.wahl ? 20 : gross(p) + 5;
    for (const [dx, dy] of [[-w - r, -8], [-w / 2, -r - 16], [r, -8], [-w - 8, -24], [-w / 2, 12], [8, -24], [8, 9], [-w - 8, 9]]) {
      const b = [x + dx, y + dy, x + dx + w, y + dy + 16];
      if (b[0] < L || b[2] > W || b[1] < T || b[3] > H - B || boxen.some(o => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1])) continue;
      boxen.push(b); if (!rang(p)) rest--; texte[p.id] = `<text x="${b[0] + 2}" y="${b[1] + 13}" ${rang(p) ? 'font-weight="600"' : 'style="fill:var(--leise)"'}>${esc(t)}</text>`; break;
    }
  }
  const marke = (x, y, r, eckig) => eckig ? `<rect x="${x - r * 0.88}" y="${y - r * 0.88}" width="${r * 1.76}" height="${r * 1.76}" transform="rotate(45 ${x} ${y})"` : `<circle cx="${x}" cy="${y}" r="${r}"`;
  P.sort((a, b) => auf.has(a.id) - auf.has(b.id) || mitNr.has(a.id) - mitNr.has(b.id) || (a.id === S.wahl) - (b.id === S.wahl));
  h += P.map(p => { const f = auf.has(p.id) ? 'var(--blau)' : 'var(--punkt)', hohl = !p.voll;
    return `<g class="wagen" data-id="${esc(p.id)}" tabindex="0" role="button" aria-label="${auf.has(p.id) ? `Nummer ${nummer(p.id)}, ` : ''}${esc(name(p.b.fahrzeug))}, ${stand(p.b.fahrzeug)}, ${M.titel()} ${wertText(p)}, ${A.text(p.x)}">${p.id === S.wahl ? `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="${mitNr.has(p.id) ? 15 : 13}" fill="none" stroke="var(--ink)" stroke-width="2.5"/>` : ''}${marke(X(p.x), Y(p.y), gross(p), p.b.fahrzeug.gebraucht)} fill="${hohl ? 'var(--bg)' : f}" stroke="${hohl ? f : 'var(--bg)'}" stroke-width="2"/>${mitNr.has(p.id) ? `<text class="nr" x="${X(p.x)}" y="${Y(p.y) + 4.5}" text-anchor="middle">${nummer(p.id)}</text>` : ''}<circle class="treffer" cx="${X(p.x)}" cy="${Y(p.y)}" r="15" fill="transparent"/>${texte[p.id] ?? ''}</g>`; }).join('');
  svg.innerHTML = h; $('legende-fehlt').hidden = P.every(p => p.voll); $('legende-alt').hidden = !P.some(p => p.b.fahrzeug.gebraucht);
}

// Reihenfolge der Unschlagbaren. Die Nummer steht in der Liste, im Diagramm und in der Tabelle.
const reihe = () => S.folge === 'ab' ? [...linie].reverse() : S.folge === 'mitte' && linie.length ? nachMitte(linie, punktListe().filter(p => p.voll)) : linie, nummer = id => reihe().findIndex(p => p.id === id) + 1;
function beste() {
  const A = ACHSEN[S.x];
  $('folge').value = S.folge; $('folge').closest('label').hidden = linie.length < 2;
  $('beste').innerHTML = reihe().map((p, i) => `<li class="${p.id === S.wahl ? 'an' : ''}"><button type="button" data-id="${esc(p.id)}"><span><i class="nr">${i + 1}</i>${esc(name(p.b.fahrzeug))}</span><b>${wertText(p)}</b><small>${esc(stand(p.b.fahrzeug))}<span>${A.text(p.x)}</span></small><u style="--w:${Math.max(3, Math.min(100, MASSE[S.y].balken(p.y * MASSE[S.y].dir)))}%"></u></button></li>`).join('');
}

// Wortanfänge vergleichen, damit "Model 3" nicht jedes Auto von 2023 findet. Akzente und Punkte zählen nicht.
const suchworte = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f.]/g, '').split(/\s+/).filter(Boolean);
function tabelle() {
  const auf = new Set(linie.map(p => p.id)), sp = SPALTEN.find(s => s.id === S.sort.id), r = S.sort.ab ? -1 : 1;
  const liste = [...erg].sort((a, b) => { const x = sp.wert(a), y = sp.wert(b); return x === null ? 1 : y === null ? -1 : (x - y) * r; });
  $('rang').tHead.innerHTML = `<tr><th></th><th><button type="button" disabled>Auto</button></th>${SPALTEN.map(s => `<th ${s.id === sp.id ? `aria-sort="${S.sort.ab ? 'descending' : 'ascending'}"` : ''}><button type="button" data-sort="${s.id}" data-tipp="${esc(s.tipp)} Klick S.sort.">${s.name}${s.id === sp.id ? (S.sort.ab ? ' ↓' : ' ↑') : ''}</button></th>`).join('')}</tr>`;
  const i0 = liste.findIndex(b => b.fahrzeug.id === S.wahl), worte = suchworte($('suche').value), sucht = worte.length > 0;
  const trifft = b => { const n = suchworte(name(b.fahrzeug)), alle = [...n, ...n.flatMap(w => w.split('-'))]; return worte.every(w => alle.some(x => x.startsWith(w))); };
  $('rang').tBodies[0].innerHTML = liste.map((b, i) => ({ b, i })).filter(({ b, i }) => sucht ? trifft(b) : alleZeilen || i < KURZ || i === i0).map(({ b, i }) => { const v = b.fahrzeug, id = v.id;
    return `<tr data-id="${esc(id)}" class="${id === S.wahl ? 'an' : ''}"><td>${i + 1}</td><td><button type="button" class="${auf.has(id) ? 'auf' : ''}" data-tipp="${auf.has(id) ? `Unschlagbar, Nummer ${nummer(id)} in der Liste oben. ` : b.unvollstaendig ? 'Daten fehlen, der Score ist nur grob vergleichbar. ' : ''}${v.bestellbar === false ? 'Zurzeit nicht bestellbar. ' : ''}Klick zeigt die Einzelwertung.">${auf.has(id) ? `<i class="nr">${nummer(id)}</i>` : ''}${esc(name(v))}${b.unvollstaendig ? '&nbsp;*' : ''}<small>${esc(stand(v))}</small></button></td><td><b>${z(b.score)}</b></td><td>${z(b.kosten100, 2)}</td><td>${z(kaufpreis(v, S.k.kosten))} €</td>${b.kategorien.map(x => `<td class="k" style="--w:${x ?? 0}%">${z(x)}</td>`).join('')}</tr>`; }).join('');
  if (sucht && !$('rang').tBodies[0].rows.length) $('rang').tBodies[0].innerHTML = `<tr><td></td><td colspan="${SPALTEN.length + 1}">Kein Auto gefunden. Vielleicht ist die Marke ausgeblendet.</td></tr>`;
  $('mehr').hidden = sucht || liste.length <= KURZ; $('mehr').textContent = alleZeilen ? `Nur die ersten ${KURZ} zeigen` : `Alle ${liste.length} Autos zeigen`;
}

const ART = { hersteller: 'Hersteller', euroncap: 'Euro NCAP', sekundaer: 'Presse, Portal oder Wikipedia', evdb: 'evdb, freie Datenbank' };
const feldname = (f, v) => f === 'preis_eur' && v?.gebraucht ? 'Typischer Gebrauchtpreis' : FELDER[f]?.[0] ?? { waermepumpe: 'Wärmepumpe', ncap: 'Euro NCAP', version: 'Version' }[f] ?? f;
function herkunft(v) {
  if (!v.quellen?.length) return '';
  const l = v.quellen.map(q => `<li><a href="${/^https?:/.test(q.url) ? esc(q.url) : '#'}" target="_blank" rel="noopener">${esc(new URL(q.url).hostname.replace(/^www\./, ''))}</a>, ${ART[q.art] ?? esc(q.art)}, ${esc(datum(q.abgerufen))}: ${esc(q.felder.map(f => feldname(f, v)).join(', '))}</li>`).join('');
  return `<details style="margin-top:26px"><summary>Quellen (${v.geschaetzt?.length ?? 0} Werte geschätzt)</summary><div><ul>${l}${v.geschaetzt?.length ? `<li><b>Geschätzt oder ohne Beleg:</b> ${esc(v.geschaetzt.map(f => feldname(f, v)).join(', '))}</li>` : ''}</ul></div></details>`;
}

// Was unabhängige Tester gemessen haben und wie weit die Rechnung dadurch abweicht.
const WAS = { autobahn: m => `bei ${m.kmh} km/h`, ecotest: () => 'im ADAC-Mischzyklus mit Ladeverlusten', winter: m => 'im Wintertest' + (m.kmh ? ` bei ${m.kmh} km/h` : '') };
function messungen(v) {
  const f = v.messfaktor, l = v.messungen ?? []; if (!f) return '';
  const p = z(Math.abs(f - 1) * 100), wert = p === '0' ? 'unverändert' : `um ${p} % ${f > 1 ? 'erhöht' : 'gesenkt'}`;
  const satz = `Autobahnverbrauch ${wert}, ${v.messart === 'eigen' ? 'nach Tests dieses Autos' : v.messart === 'modell' ? 'nach Tests ähnlicher Versionen' : 'das ist der Mittelwert aller getesteten Modelle, weil ein Autobahntest fehlt'}.` + (S.k.tests === false ? ' Zurzeit ausgeschaltet.' : '');
  return `<details style="margin-top:26px"><summary>Unabhängige Tests (${l.length})</summary><div><p style="margin-bottom:8px">${satz}</p><ul>${l.map(m => `<li><b>${[m.kwh && z(m.kwh, 1) + ' kWh/100 km', m.km && z(m.km) + ' km'].filter(Boolean).join(', ')}</b> ${WAS[m.art](m)}${m.temp === null || m.temp === undefined ? '' : `, ${z(m.temp)} °C`}. ${esc(m.passt === 'genau' ? '' : `Gemessen am ${m.getestet}. `)}<a href="${/^https?:/.test(m.url) ? esc(m.url) : '#'}" target="_blank" rel="noopener">${esc(m.tester)}</a></li>`).join('')}</ul></div></details>`;
}

function lieferung(v) {
  const l = v.lieferung; if (!l) return '';
  const link = q => `<a href="${/^https?:/.test(q.url) ? esc(q.url) : '#'}" target="_blank" rel="noopener">${esc(q.url.replace(/^https?:\/\/(www\.)?/, '').split('/')[0])}</a>, Stand ${esc(monat(q.stand))}`;
  const satz = (l.bestand ? 'Neu bestellen geht nicht mehr, es gibt nur noch Autos beim Händler.' : 'Zeit von der Bestellung bis zur Übergabe. Die Angaben gelten meist für die ganze Baureihe, einzelne Varianten weichen ab.') + (l.ab ? ` Die ersten Autos kommen ab ${monat(l.ab)} zu den Händlern.` : '');
  return `<details style="margin-top:26px"><summary>Lieferzeit (${lieferzeit(v) || 'unbekannt'})</summary><div><p style="margin-bottom:8px">${esc(satz)}</p><ul>${l.quellen.map(q => `<li>${q.bis ? `<b>${spanne(q.von, q.bis)}</b> ` : ''}${link(q)}</li>`).join('')}${l.lager ? `<li><b>${z(l.lager.anzahl)} sofort verfügbar</b> laut ${link(l.lager)}</li>` : ''}</ul></div></details>`;
}

function detail() {
  const b = erg.find(x => x.fahrzeug.id === S.wahl); if (!b) { $('detail').innerHTML = ''; return; }
  const v = b.fahrzeug, k = S.k.kosten, A = ACHSEN[S.x], p = punktListe().find(q => q.id === S.wahl), auf = linie.some(q => q.id === S.wahl), bonus = bonusVon(v, k), haendler = haendlerVon(v, k);
  const besser = p && !auf && p.voll ? linie.filter(q => q.x <= p.x && q.y >= p.y).pop() : null;
  const summe = Object.values(b.anteile).reduce((s, x) => s + (x ?? 0), 0) || 1;
  const preisText = v.gebraucht ? `Durchschnitt der Inserate für Baujahr ${v.gebraucht.baujahr}${v.gebraucht.preis_fuer ? `, gemischt über ${v.gebraucht.preis_fuer}` : ''}, im Mittel ${km(v.gebraucht.km)}. ${k.modus === 'verkauf' ? '' : `Er verteilt sich auf die ${jahre(Math.round(nutzungsjahre(v, k)))}, die das Auto noch vor sich hat. `}Die Batterie hat gerechnet noch ${z(restkapazitaet(v) * 100)} % ihrer Kapazität.` : `Listenpreis ${z(v.preis_eur)} €` + (bonus ? `, minus ${z(bonus)} € Bonus von ${v.marke}, gültig bis ${datum(v.bonus_bis)}` : '') + (haendler ? `, minus etwa ${z(haendler)} € üblicher ${v.marke === 'Mercedes' ? 'Nachlass von Mercedes' : 'Händlerrabatt'}` : '') + (k.foerderung ? `, minus ${z(k.foerderung)} € Förderung` : '') + '. Ohne Überführung.' + (v.bonus_eur && !bonus && k.rabatt !== 'liste' ? ` Der Bonus von ${v.marke} ist am ${datum(v.bonus_bis)} ausgelaufen.` : '') + (k.rabatt === 'markt' && v.haendler_eur === 0 ? ` ${v.marke} gibt hier üblicherweise keinen weiteren Rabatt.` : '');
  $('detail').innerHTML = `<div class="innen"><div class="kopf"><div><h2>${esc(name(v))}</h2>${v.version ? `<p style="margin-top:6px"><b data-tipp="${esc(v.gebraucht ? ALTTIPP : STANDTIPP)}" class="stand">${esc(stand(v))}</b> ${esc(v.version.hinweis ?? '')}</p>` : ''}<p style="margin-top:6px">${p && !p.voll ? 'Hier fehlen Daten. Der Score beruht nur auf den übrigen Aufgaben.' : auf ? 'Unschlagbar bei dieser Einstellung.' : besser ? `Besser ist <b>${esc(name(besser.b.fahrzeug))}</b>: ${S.y === 'score' ? 'Score ' : ''}${wertText(besser)} bei ${A.text(besser.x)}.` : ''}</p></div>
  <div class="zahlen"><div data-tipp="Gewichteter Mittelwert der neun Aufgaben, 0 bis 100 Punkte."><b>${z(b.score)}</b><span>Score</span></div><div data-tipp="Kaufpreis, Strom, Versicherung und Wartung zusammen. Aufteilung siehe unten."><b>${b.kosten100 === null ? '–' : euro(b.kosten100)}</b><span>pro 100 km</span></div><div data-tipp="${esc(preisText)}"><b>${z(kaufpreis(v, k))} €</b><span>${v.gebraucht ? 'typischer Preis' : bonus || haendler || k.foerderung ? `statt ${z(v.preis_eur)} €` : 'Kaufpreis'}</span></div>${lieferzeit(v) ? `<div data-tipp="${esc(v.lieferung.bestand ? 'Nicht mehr bestellbar. Es gibt nur noch Autos, die schon beim Händler stehen.' : 'Von der Bestellung bis zur Übergabe, kürzeste und längste Angabe. Quellen siehe unten.')}"><b>${v.lieferung.bestand ? 'Bestand' : v.lieferung.von === v.lieferung.bis ? v.lieferung.bis : `${v.lieferung.von}–${v.lieferung.bis}`}</b><span>${v.lieferung.bestand ? 'nicht mehr bestellbar' : 'Monate Lieferzeit'}</span></div>` : ''}</div></div>
  <div class="kats">${KATEGORIEN.map((kat, i) => `<div><h3><span>${kat}</span><span>${z(b.kategorien[i])}</span></h3>${b.aufgaben.filter(a => a.kat === i).map(a => { const t = AUFGABEN.find(x => x.id === a.id).regel + (a.kwh100 ? ` Verbrauch hier ${z(a.kwh100, 1)} kWh/100 km.` : '') + (a.aktiv ? '' : ' Zählt zurzeit nicht mit.');
    return `<div class="balken ${a.aktiv ? '' : 'aus'}" data-tipp="${esc(t)}"><div><span>${a.name}${hilfe(t)}</span><b>${z(a.punkte)}</b></div><i style="--w:${a.punkte ?? 0}%"></i><small>${esc(a.info)}</small></div>`; }).join('')}</div>`).join('')}</div>
  ${b.kosten100 === null ? '' : `<div class="geld"><h3>${euro(b.kosten100)} pro 100 km setzen sich zusammen aus</h3><div class="stapel">${Object.values(b.anteile).map((x, i) => x ? `<i class="f${i}" style="width:${x / summe * 100}%"></i>` : '').join('')}</div><div class="posten">${Object.entries(b.anteile).map(([id, x], i) => x ? `<span class="f${i}" data-tipp="${esc(POSTEN[id][1])}">${id === 'kauf' && k.modus === 'verkauf' ? 'Wertverlust' : POSTEN[id][0]} <b>${euro(x)}</b></span>` : '').join('')}</div>${k.modus === 'verkauf' && !k.aus.includes('kauf') ? `<p style="margin-top:12px">Beim Verkauf nach ${jahre(k.jahre).replace('Jahre', 'Jahren')} bringt das Auto noch etwa <b>${z(Math.round(restwert(v, k) / 100) * 100)} €</b>. ${hilfe(k.restwertArt === 'fest' ? `Fester Anteil von ${z(k.restwert)} % vom Preis nach Rabatt.` : RESTTIPP)}</p>` : ''}</div>`}${lieferung(v)}${messungen(v)}${herkunft(v)}</div>`;
}

// Marken ein- und ausblenden. Die Linie gilt dann nur für die sichtbaren Fahrzeuge.
const markenZahl = () => { const alle = new Set(autos.map(v => v.marke)), an = [...alle].filter(m => !S.ohne.includes(m)); $('markenknopf').textContent = an.length === alle.size ? `Alle ${alle.size} Marken` : an.length && an.length < 3 ? an.sort().join(' und ') : `${an.length} von ${alle.size} Marken`; };
function zeigeMarken() {
  const alle = [...new Set(autos.map(v => v.marke))].sort((a, b) => a.localeCompare(b, 'de')), mit = [...new Set(autos.filter(v => bonusVon(v, { rabatt: 'bonus', heute: heute() })).map(v => v.marke))].sort(), bis = autos.find(v => v.bonus_eur)?.bonus_bis;
  $('markenknopf').hidden = alle.length < 2; markenZahl();
  $('marken').innerHTML = alle.map(m => `<label data-tipp="${esc(m)} ein- oder ausblenden. Ausgeblendete Marken zählen beim Vergleich nicht mit."><input type="checkbox" value="${esc(m)}" ${S.ohne.includes(m) ? '' : 'checked'}><span>${esc(m)}</span></label>`).join('');
  const arten = ZUSTAND.filter(([w]) => autos.some(v => !!v.gebraucht === (w === 'gebraucht')));
  $('liefer-l').hidden = !autos.some(v => v.lieferung); $('liefer-l').dataset.tipp = LIEFERTIPP; $('liefer').setAttribute('aria-description', LIEFERTIPP);
  $('zustand').hidden = arten.length < 2;
  $('zustand').innerHTML = arten.map(([w, n, t]) => `<label data-tipp="${esc(t)}"><input type="checkbox" id="z-${w}" value="${w}" ${S.ohneZustand.includes(w) ? '' : 'checked'}><span>${n}</span></label>`).join('');
  const t = `Gilt nur für Neuwagen. Zieht ab, was beim Kauf ohne Finanzierung üblich ist: den Bonus des Herstellers${mit.length ? ` (${mit.join(' und ')}, bis ${datum(bis)})` : ''} und dazu den mittleren Händlerrabatt. Der Händlerrabatt ist ein Schätzwert je Modell. Verhandeln kann mehr oder weniger bringen.`;
  $('rabatt-l').dataset.tipp = t; $('rabatt').setAttribute('aria-description', t);
}

function neu(voll = true) { zeigeEinstellungen(); if (voll) rechne(); }
const waehle = (id, hin) => { S.wahl = id; const p = blick && punktListe().find(q => q.id === id); if (p && (p.x < blick.x0 || p.x > blick.x1 || p.y < blick.y0 || p.y > blick.y1)) blick = null; zeichne(); beste(); tabelle(); detail(); merke(); if (hin) $('detail').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'start' }); };

// Ein Hover-Text für alles mit data-tipp. Maus: beim Überfahren. Tastatur: beim Fokus. Touch: Tipp auf das Fragezeichen.
function tipps() {
  const tipp = $('tipp'); let zu = null;
  const inhalt = e => {
    if (!e.classList.contains('wagen')) return esc(e.dataset.tipp);
    const p = punktListe().find(q => q.id === e.dataset.id); if (!p) return '';
    return `<b>${esc(name(p.b.fahrzeug))}</b>${esc(stand(p.b.fahrzeug))}<br>Score ${z(p.b.score)}, ${euro(p.b.kosten100)} pro 100 km<br>${z(kaufpreis(p.b.fahrzeug, S.k.kosten))} €, 800 km in ${zeit(aufgabe(p.b, 'urlaub').stunden)}${lieferzeit(p.b.fahrzeug) ? '<br>Lieferzeit: ' + lieferzeit(p.b.fahrzeug) : ''}${p.b.unvollstaendig ? '<br>Daten fehlen' : ''}`;
  };
  const zeig = e => { zu = e; const t = inhalt(e); if (!t) return weg(); tipp.innerHTML = t; tipp.hidden = false;
    const r = (e.querySelector?.('.treffer') ?? e).getBoundingClientRect(), b = tipp.offsetWidth, h = tipp.offsetHeight, u = r.top - h - 8;
    tipp.style.left = Math.max(8, Math.min(r.left + Math.min(r.width, 260) / 2 - b / 2, innerWidth - b - 8)) + 'px'; tipp.style.top = (u > 8 ? u : Math.min(r.bottom + 8, innerHeight - h - 8)) + 'px'; };
  const weg = () => { zu = null; tipp.hidden = true; }, ziel = e => e.target.closest?.('[data-tipp],.wagen');
  document.addEventListener('pointerover', e => { if (e.pointerType === 'touch') return; const t = ziel(e); t ? t !== zu && zeig(t) : weg(); });
  document.documentElement.addEventListener('pointerleave', weg);
  document.addEventListener('focusin', e => { const t = ziel(e); t && e.target.matches(':focus-visible') ? zeig(t) : weg(); });
  document.addEventListener('focusout', weg); addEventListener('scroll', weg, { passive: true, capture: true });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') weg(); });
  document.addEventListener('click', e => { const q = e.target.closest?.('.q, .legende [data-tipp], .zahlen [data-tipp], .posten [data-tipp], svg text[data-tipp]'); if (q) { e.preventDefault(); zeig(q); } else if (e.pointerType === 'touch') weg(); });
}

// Zoom: Knöpfe, Doppelklick, Strg und Mausrad, zwei Finger. Gezoomt verschiebt Ziehen den Ausschnitt.
const ZOOM = 12; // stärkste Vergrößerung
let gezogen = false, wartet = 0;
const zeichneBald = () => { wartet ||= requestAnimationFrame(() => { wartet = 0; zeichne(); }); };
/** faktor < 1 geht näher ran. px, py ist der Punkt, der stehen bleibt, dx, dy die Verschiebung, alles in Pixeln. */
function zoome(faktor, px, py, dx = 0, dy = 0) {
  if (!karte) return;
  const { L, R, T, B, W, H, ganz, rand } = karte, a = blick ?? ganz, gx = ganz.x1 - ganz.x0, gy = ganz.y1 - ganz.y0;
  const f = Math.max(1 / ZOOM / ((a.x1 - a.x0) / gx), faktor), bx = (a.x1 - a.x0) * f, by = (a.y1 - a.y0) * f;
  if (bx >= gx * 0.995) { if (blick) { blick = null; zeichneBald(); } return; }
  const u = Math.min(1, Math.max(0, (px - L) / (W - L - R))), v = Math.min(1, Math.max(0, (H - B - py) / (H - T - B)));
  const x0 = a.x0 + u * (a.x1 - a.x0) - u * bx - dx / (W - L - R) * bx, y0 = a.y0 + v * (a.y1 - a.y0) - v * by + dy / (H - T - B) * by;
  const xs = Math.max(ganz.x0, Math.min(rand - bx, x0)), ys = Math.max(ganz.y0, Math.min(ganz.y1 - by, y0));
  blick = { x0: xs, x1: xs + bx, y0: ys, y1: ys + by }; zeichneBald();
}
function zoomen(c) {
  const finger = new Map(); let start = null;
  const ort = e => { const r = c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  // Die Knöpfe zoomen auf das gewählte Auto, denn in der Bildmitte liegt oft keins.
  const mitte = f => {
    if (!karte) return;
    const { L, R, T, B, W, H, ganz } = karte, a = blick ?? ganz, p = punktListe().find(q => q.id === S.wahl), da = p && p.x >= a.x0 && p.x <= a.x1 && p.y >= a.y0 && p.y <= a.y1;
    const mx = (L + W - R) / 2, my = (T + H - B) / 2, px = da ? L + (p.x - a.x0) / (a.x1 - a.x0) * (W - L - R) : mx, py = da ? H - B - (p.y - a.y0) / (a.y1 - a.y0) * (H - T - B) : my;
    zoome(f, px, py, f < 1 ? (mx - px) * 0.5 : 0, f < 1 ? (my - py) * 0.5 : 0);
  };
  $('zoom-rein').onclick = () => mitte(1 / 1.6); $('zoom-raus').onclick = () => mitte(1.6); $('zoom-ganz').onclick = () => { blick = null; zeichne(); };
  c.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); const p = ort(e); zoome(Math.exp(Math.max(-30, Math.min(30, e.deltaY)) * 0.008), p.x, p.y); }, { passive: false });
  c.addEventListener('dblclick', e => { const p = ort(e); zoome(1 / 2, p.x, p.y); });
  c.addEventListener('touchstart', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
  c.addEventListener('pointerdown', e => { if (e.button) return; finger.set(e.pointerId, ort(e)); if (finger.size === 1) { gezogen = false; start = ort(e); } });
  c.addEventListener('pointermove', e => {
    const alt = finger.get(e.pointerId); if (!alt) return;
    const neu = ort(e);
    if (finger.size === 1 && (!blick || (!gezogen && Math.hypot(neu.x - start.x, neu.y - start.y) < 6))) return;
    if (!gezogen) { gezogen = true; for (const id of finger.keys()) c.setPointerCapture(id); }
    finger.set(e.pointerId, neu);
    if (finger.size === 1) return zoome(1, neu.x, neu.y, neu.x - alt.x, neu.y - alt.y);
    const anderer = [...finger].find(([id]) => id !== e.pointerId)[1], weit = p => Math.max(20, Math.hypot(p.x - anderer.x, p.y - anderer.y));
    zoome(weit(alt) / weit(neu), (neu.x + anderer.x) / 2, (neu.y + anderer.y) / 2, (neu.x - alt.x) / 2, (neu.y - alt.y) / 2);
  });
  const los = e => finger.delete(e.pointerId); c.addEventListener('pointerup', los); c.addEventListener('pointercancel', los); c.addEventListener('pointerleave', e => { if (!c.hasPointerCapture(e.pointerId)) los(e); });
}

function ereignisse() {
  $('konf').addEventListener('submit', e => e.preventDefault());
  $('konf').addEventListener('input', e => {
    const { id, name: feld, value: w } = e.target, k = S.k, um = (l, x, an) => an ? l.filter(y => y !== x) : [...new Set([...l, x])];
    if (feld === 'profil') { k.aufgaben = { ...PROFILE[w] }; k.aus = []; S.profil = w; }
    else if (feld === 'laden') { S.laden = w; Object.assign(k.kosten, LADEN[w]); }
    else if (feld === 'modus') { k.kosten.modus = w; k.kosten.jahre = w === 'kaputt' ? 15 : 5; }
    else if (id === 'restwertart') k.kosten.restwertArt = w;
    else if (id === 'rabatt') k.kosten.rabatt = w;
    else if (id === 'foerderung') k.kosten.foerderung = +w;
    else if (id.startsWith('t-')) { const [, a, t] = id.split('-'); k.tempo[a] = +t; }
    else if (id === 'frei') k.freieFahrt = +w;
    else if (id === 'tests') k.tests = e.target.checked;
    else if (id.startsWith('an-')) { k.aus = um(k.aus, id.slice(3), e.target.checked); S.profil = 'eigen'; }
    else if (id.startsWith('g-')) { k.aufgaben[id.slice(2)] = +w; S.profil = 'eigen'; }
    else if (id.startsWith('p-')) k.kosten.aus = um(k.kosten.aus, id.slice(2), e.target.checked);
    else if (id.startsWith('k-')) { // Ungültige Zwischenstände beim Tippen nicht übernehmen
      if (w === '' || !(+w >= +e.target.min && +w <= +e.target.max)) return;
      k.kosten[id.slice(2)] = +w; if (STROM.some(f => f[0] === id.slice(2))) S.laden = 'eigen';
    } else return;
    neu();
  });
  $('konf').addEventListener('focusout', e => { if (e.target.type === 'number') setTimeout(zeigeEinstellungen); });
  $('reset').onclick = () => { const { wahl, ohne, ohneZustand, liefer, sort, folge } = S; S = { ...anfang(), wahl, ohne, ohneZustand, liefer, sort, folge }; blick = null; neu(); };
  $('marken').onchange = e => { const m = e.target.value; S.ohne = e.target.checked ? S.ohne.filter(x => x !== m) : [...S.ohne, m]; markenZahl(); rechne(); };
  $('markenknopf').onclick = () => { const auf = $('markenwahl').hidden; $('markenwahl').hidden = !auf; $('markenknopf').setAttribute('aria-expanded', auf); };
  $('marken-alle').onclick = () => { S.ohne = []; zeigeMarken(); rechne(); };
  $('marken-keine').onclick = () => { S.ohne = [...new Set(autos.map(v => v.marke))]; zeigeMarken(); rechne(); };
  $('suche').oninput = tabelle;
  $('zustand').onchange = e => { const m = e.target.value; S.ohneZustand = e.target.checked ? S.ohneZustand.filter(x => x !== m) : [...S.ohneZustand, m]; rechne(); };
  $('liefer').onchange = e => { S.liefer = +e.target.value; rechne(); };
  $('xachse').onchange = e => { S.x = e.target.value; blick = null; rechne(); };
  $('yachse').onchange = e => { S.y = e.target.value; blick = null; neu(); };
  $('folge').onchange = e => { S.folge = e.target.value; zeichne(); beste(); tabelle(); merke(); };
  $('diagrammtempo').onchange = e => { S.k.tempo[MASSE[S.y].tempo] = +e.target.value; neu(); };
  $('beste').onclick = e => { const t = e.target.closest('button'); if (t) waehle(t.dataset.id); };
  $('mehr').onclick = () => { alleZeilen = !alleZeilen; tabelle(); };
  $('rang').onclick = e => {
    const s = e.target.closest('[data-sort]')?.dataset.sort; if (s) { S.sort = { id: s, ab: S.sort.id === s ? !S.sort.ab : !!SPALTEN.find(x => x.id === s).ab }; tabelle(); merke(); $('rang').querySelector(`[data-sort="${s}"]`).focus({ preventScroll: true }); return; }
    const t = e.target.closest('tbody tr[data-id]'); if (t) waehle(t.dataset.id, true); };
  const c = $('chart'), wagen = e => e.target.closest?.('.wagen');
  zoomen(c);
  c.onclick = e => { if (gezogen) { gezogen = false; return; } const g = wagen(e); if (g) waehle(g.dataset.id); };
  c.onkeydown = e => { const g = wagen(e); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); const id = g.dataset.id; waehle(id); c.querySelector(`[data-id="${CSS.escape(id)}"]`)?.focus(); } };
  $('vorlage').onclick = () => { $('json').value = JSON.stringify(autos, null, 1); };
  $('lade').onclick = () => {
    try {
      const l = JSON.parse($('json').value); if (!Array.isArray(l) || !l.length) throw new Error('Es muss eine nicht leere Liste sein.');
      const ids = new Set(), f = l.flatMap((v, i) => { const x = pruefe(v); if (ids.has(v?.id)) x.push('id doppelt'); ids.add(v?.id); return x.map(t => `${v?.id ?? 'Eintrag ' + (i + 1)}: ${t}`); });
      if (f.length) { $('meldung').textContent = `${f.length} Fehler, nichts übernommen:\n${f.slice(0, 20).join('\n')}`; return; }
      autos = l; S.ohne = []; S.ohneZustand = []; S.liefer = 0; $('liefer').value = 0; zeigeMarken(); rechne(); $('meldung').textContent = `${l.length} Fahrzeuge übernommen.`;
    } catch (e) { $('meldung').textContent = 'Nicht lesbar: ' + e.message; }
  };
  addEventListener('claude:export', e => e.detail.setRows('#rang', erg.map((b, i) => ({ Rang: i + 1, Auto: name(b.fahrzeug), Version: stand(b.fahrzeug), Lieferzeit: lieferzeit(b.fahrzeug), ...Object.fromEntries(SPALTEN.map(s => [s.name, z(s.wert(b), s.id === 'kosten' ? 2 : 0)])), Unschlagbar: linie.some(p => p.id === b.fahrzeug.id) ? 'ja' : '' }))));
}

async function start(d) {
  baue();
  try { uebernimm(JSON.parse(localStorage.getItem('ea-einstellungen'))); } catch {}
  uebernimm(d); ereignisse(); tipps(); zeigeEinstellungen();
  try { const r = await fetch('fahrzeuge.json'); if (!r.ok) throw new Error(r.status); autos = await r.json(); }
  catch { $('titel').textContent = 'Fahrzeugdaten konnten nicht geladen werden'; $('unter').textContent = 'Lade die Seite neu. Lokal braucht sie einen kleinen Webserver, siehe README.'; return; }
  zeigeMarken(); rechne();
  // Leere Datei heißt kein Impressum. Der Text kommt beim Veröffentlichen hinein, siehe README.
  fetch('impressum.txt').then(r => r.ok ? r.text() : '').then(t => { $('impressumtext').textContent = t.trim(); $('impressum').hidden = !t.trim(); }).catch(() => {});
  const ro = new ResizeObserver(zeichne); ro.observe($('chart')); document.fonts?.ready.then(zeichne);
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => S);
if (hot?.ready) hot.ready(start); else start(hot?.data);
