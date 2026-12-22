// Aufruf: npm run pruefen [-- pfad/zur/datei.json]
import { readFileSync } from 'node:fs';
import { pruefe } from '../site/modell.js';
const datei = process.argv[2] ?? new URL('../site/fahrzeuge.json', import.meta.url);
const liste = JSON.parse(readFileSync(datei, 'utf8')), ids = new Set();
let fehler = 0;
for (const v of liste) {
  const f = pruefe(v);
  if (ids.has(v.id)) f.push('id doppelt vergeben');
  ids.add(v.id);
  if (f.length) { fehler += f.length; console.error(`${v.id}:\n  ${f.join('\n  ')}`); }
}
console.log(`${liste.length} Fahrzeuge geprüft, ${fehler} Fehler`);
process.exit(fehler ? 1 : 0);
