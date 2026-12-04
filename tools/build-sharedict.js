/* Erzeugt das Wörterbuch für das Teilen-Format „D“ (sharedict.js) aus den Vorlagen.
   ACHTUNG: Das Wörterbuch ist eingefroren. Einmal veröffentlicht, darf sharedict.js nie mehr geändert werden,
   sonst lassen sich bereits geteilte Links nicht mehr öffnen. Für ein neues Wörterbuch ein neues Format (z. B. „E“)
   mit eigener Datei anlegen und das alte zum Entpacken behalten.
   Aufruf: node tools/build-sharedict.js > /tmp/dict.txt */
global.self = global;
global.SRHT_POD = require('../pod.js'); require('../dlk.js');
const S = require('../share.js'), T = require('../templates.js'), D = require('../devices.js');
const CAT = { device: D, grab: D.clamps, arrester: D.arresters, karabiner: D.karabiners, ring: D.plates, pulley: D.pulleys, absorber: D.absorbers };
const catName = o => { const m = (CAT[o.type] || []).find(d => d.id === o.model); return m && m.name; };
const MAX = 28000;
const parts = [];
for (const [, f] of Object.entries(T)) {
  const sc = f(); delete sc.id; if (sc.meta) sc.meta.notes = '';
  parts.push(JSON.stringify(S.compact(sc, catName)));
}
// Katalog-Kennungen (seltener) vorn, Vorlagen (häufig) hinten – kürzere Abstände für Häufiges
let dict = '';
for (const [t, list] of Object.entries(CAT)) dict += [...list].filter(m => m && m.id).map(m => `{"M":"${m.id}"}`).join(',');
dict += parts.join('');
while (Buffer.byteLength(dict) > MAX) dict = dict.slice(1000);
process.stdout.write(dict);
