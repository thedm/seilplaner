/* Seilplaner – automatische Prüfung (ohne Abhängigkeiten): node tests/run.js
   1. Referenzfälle: Ergebnis von Hand hergeleitet (Formel steht beim Fall), unabhängig vom Löser.
   2. Vorlagen: Kräfte aller Vorlagen in allen Modi gegen den gespeicherten Stand tests/vorlagen.json.
      Das zeigt nur ungewollte ÄNDERUNGEN, nicht die Richtigkeit. Gewollte Änderung: node tests/run.js --update, Unterschiede prüfen.
   3. Teilen-Links, Versionsnummern, Offline-Dateiliste, Skript-Syntax. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..'), f = p => path.join(ROOT, p), read = p => fs.readFileSync(f(p), 'utf8');
global.self = global; global.SRHT_POD = require(f('pod.js')); require(f('dlk.js'));
const S = require(f('solver.js')), T = require(f('templates.js')), SH = require(f('share.js')), DZ = require(f('sharedz.js'));
let ok = 0; const errs = [];
const check = (name, cond, info = '') => { if (cond) ok++; else errs.push(`${name}${info ? ' – ' + info : ''}`); };
const near = (name, v, soll, tol = 0.01) => check(name, Math.abs(v - soll) <= Math.max(Math.abs(soll) * tol, 1), `ist ${(+v).toFixed(1)} N, soll ${soll.toFixed(1)} N`);
const test = (name, fn) => { try { fn(name); } catch (e) { errs.push(`${name} – Abbruch: ${e.message}`); } };

/* ---------- 1. Referenzfälle ---------- */
const N = (id, type, x, y, o = {}) => Object.assign({ id, type, x, y, mode: 'auto' }, o), R = (id, a, b, o = {}) => Object.assign({ id, a, b, kind: 'rope', color: 'a' }, o), SL = (id, a, b) => ({ id, a, b, kind: 'sling' });
const run = (nodes, segments, settings = {}) => S.solve({ nodes, segments, settings: Object.assign({ g: 9.81, factor: 1, sf: 10, phase: 'hold', friction: true }, settings) });
const W = 100 * 9.81, rad = d => d * Math.PI / 180, noErr = r => !r.warnings.some(w => w.lvl === 'err');

test('Last hängt senkrecht: T = m·g', n => { const r = run([N('A', 'anchor', 0, 5), N('L', 'load', 0, 0, { mass: 100 })], [R('s', 'A', 'L')]); near(n, r.tension.get('s'), W); check(n + ' (gehalten)', r.held && noErr(r) && !r.eq); });
for (const [ph, F] of [['hold', W], ['raise', W / 0.9], ['lower', W * 0.9]])
  test(`Umlenkung 180°, Rolle η = 0,9, ${ph}: T_Zug = T, T/η, T·η`, n => { // Halten: Last am festen Gerät statt an der Zugmannschaft
    const r = run([N('A', 'pulley', 0, 5, { fixed: true, reff: 90 }), N('L', 'load', 0, 0, { mass: 100 }), ph === 'hold' ? N('H', 'anchor', 0, 1) : N('H', 'haul', 0, 1)], [R('s', 'A', 'L'), R('h', 'A', 'H')], { phase: ph });
    near(n, r.tension.get('h'), F); near(n + ' (Kraft an der Rolle)', r.nodeLoad.get('A'), W + F);
  });
test('Umlenkung 90° über Karabiner η = 0,5: T/0,5^(90/180)', n => { const r = run([N('A', 'karabiner', 0, 5, { fixed: true }), N('L', 'load', 0, 0, { mass: 100 }), N('H', 'haul', -5, 5)], [R('s', 'A', 'L'), R('h', 'A', 'H')], { phase: 'raise' }); near(n, r.tension.get('h'), W / Math.SQRT1_2); });
for (const a of [60, 90, 120])
  test(`V-Verankerung ${a}° Öffnung: T = W / (2·cos(α/2))`, n => { const h = 3, x = h * Math.tan(rad(a / 2)), r = run([N('A', 'anchor', -x, h), N('B', 'anchor', x, h), N('L', 'load', 0, 0, { mass: 100 })], [SL('a', 'A', 'L'), SL('b', 'B', 'L')]); near(n + ' links', r.tension.get('a'), W / (2 * Math.cos(rad(a / 2)))); near(n + ' rechts', r.tension.get('b'), W / (2 * Math.cos(rad(a / 2)))); });
test('V-Verankerung unsymmetrisch 30°/45°: Sinussatz', n => { const h = 3, r = run([N('A', 'anchor', -h * Math.tan(rad(30)), h), N('B', 'anchor', h, h), N('L', 'load', 0, 0, { mass: 100 })], [SL('a', 'A', 'L'), SL('b', 'B', 'L')]); near(n + ' A', r.tension.get('a'), W * Math.sin(rad(45)) / Math.sin(rad(75))); near(n + ' B', r.tension.get('b'), W * Math.sin(rad(30)) / Math.sin(rad(75))); });
const z3 = (fr, x = 0, H = 'haul') => run([N('A', 'pulley', 0, 6, { fixed: true, reff: 90 }), N('K', 'grab', x, 2), N('P', 'pulley', x, 3, { reff: 90 }), N('H', H, 0, 5), N('L', 'load', x, 0, { mass: 100 })],
  [R('s1', 'L', 'K'), R('s2', 'K', 'A'), R('s3', 'A', 'P'), R('s4', 'P', 'H'), SL('k', 'P', 'K')], { phase: 'raise', friction: fr });
test('Z-System 3:1 ohne Reibung: Zugkraft = W/3, lose Rolle = 2/3·W', n => { const r = z3(false); near(n, r.haul, W / 3); near(n + ' (Schlinge)', r.tension.get('k'), 2 * W / 3); });
test('Z-System 3:1, η = 0,9 je Rolle: F = W / (1 + η + η²)', n => { // Strang 2 = T, Strang 3 = T/η, Zug = T/η²; Summe an der Klemme = W
  const e = 0.9; near(n, z3(true).haul, W / (1 + e + e * e)); });
test('Abfahrgerät 20:1: Bremshand = W/20', n => { const r = run([N('D', 'device', 0, 5, { fixed: true, ratio: 20 }), N('B', 'brake', 0.5, 3), N('L', 'load', 0, 0, { mass: 100 })], [R('s', 'D', 'L'), R('b', 'D', 'B')], { phase: 'lower' }); near(n, r.tension.get('b'), W / 20); });
test('Aufziehen durch Gerät ohne Rolle, 50 %: Zugkraft = 2·W', n => { const r = run([N('D', 'device', 0, 5, { fixed: true }), N('B', 'brake', 0, 3), N('L', 'load', 0, 0, { mass: 100 })], [R('s', 'D', 'L'), R('b', 'D', 'B')], { phase: 'raise' }); near(n, r.tension.get('b'), 2 * W); });

// Ruhelage (automatische Gleichgewichtssuche)
test('Ruhelage: seitlich gezeichnete Last pendelt unter den Anschlag', n => { const r = run([N('A', 'anchor', 0, 5), N('L', 'load', 3, 1, { mass: 100 })], [R('s', 'A', 'L')]), q = r.eq && r.eq.get('L'); check(n, q && Math.abs(q.x) < 0.02 && Math.abs(q.y) < 0.02, JSON.stringify(q)); near(n + ' (T)', r.tension.get('s'), W); });
test('Ruhelage: Last über dem Anschlag gezeichnet kippt nach unten (keine labile Lage)', n => { const r = run([N('A', 'anchor', 0, 5), N('L', 'load', 0.4, 8, { mass: 100 })], [R('s', 'A', 'L')]), q = r.eq && r.eq.get('L'); check(n, q && q.y < 5 - 2.9, JSON.stringify(q)); });
test('Ruhelage: Laufrolle auf Seil, ungleich hohe Anschläge: cos α = D/L, T = W/(2·sin α)', n => {
  const P = [3, -3], D = 10, L = Math.hypot(3, 3) + Math.hypot(7, 5), c = D / L, r = run([N('A', 'anchor', 0, 0), N('B', 'anchor', D, 2), N('P', 'pulley', ...P), N('L', 'load', 3, -5, { mass: 100 })], [R('a', 'A', 'P'), R('b', 'P', 'B'), SL('k', 'P', 'L')], { friction: false });
  near(n, r.tension.get('a'), W / (2 * Math.sqrt(1 - c * c))); check(n + ' (Lage gefunden)', !!r.eq); });
test('Ruhelage: schräg gezeichnetes Z-System rechnet wie das senkrechte (±3 %)', n => { const r = z3(false, 0.4); near(n, r.haul, W / 3, 0.03); check(n + ' (gefunden)', !!r.eq && noErr(r)); });
test('Ruhelage: Seillängen bleiben gleich (≤ 5 mm)', n => { const r = z3(false, 0.4), q = r.eq || new Map(), p = (id, x, y) => q.get(id) || { x, y }, K = p('K', 0.4, 2), P = p('P', 0.4, 3), d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y); const l = (K, P) => d(K, { x: 0, y: 6 }) + d(P, { x: 0, y: 6 }) + d(P, { x: 0, y: 5 }); check(n, Math.abs(l(K, P) - l({ x: 0.4, y: 2 }, { x: 0.4, y: 3 })) < 0.005); });
test('Keine Ruhelage: Rolle würde bis an die Umlenkung gezogen – Fehler bleibt stehen', n => { // zwei Stränge nach rechts, einer nach links (Skateblock ohne Tragseil)
  const r = run([N('A', 'anchor', -5, 0), N('P', 'pulley', 0, -0.2), N('U', 'pulley', 5, 0, { fixed: true }), N('L', 'load', 0, -2, { mass: 100 })], [R('a', 'A', 'P'), R('b', 'P', 'U'), R('c', 'U', 'P', { knotB: 'dachter' }), SL('k', 'P', 'L')], { friction: false });
  check(n, !!r.eq || !noErr(r), 'weder Ruhelage noch Fehlermeldung'); });
test('Schlaffes Sicherungsseil trägt nicht, übernimmt aber beim Ausfall', n => { const mk = fail => run([N('A', 'anchor', 0, 5), N('B', 'anchor', 0, 5.5), N('L', 'load', 0, 0, { mass: 100 })], [R('s', 'A', 'L', { failed: fail }), R('t', 'B', 'L', { slack: true, color: 'b' })]); near(n, mk(false).tension.get('t'), 0); const r = mk(true); near(n + ' (Übernahme)', r.tension.get('t'), W); check(n + ' (gehalten)', r.held); });
test('Einziges Seil fällt aus: Absturz wird gemeldet', n => { const r = run([N('A', 'anchor', 0, 5), N('L', 'load', 0, 0, { mass: 100 })], [R('s', 'A', 'L', { failed: true })]); check(n, !r.held && !noErr(r)); });

test('Issue #3: Z-System mit I’D S als Rücklaufsperre – Flaschenzug belastet, Zugkraft ≈ W/3', n => {
  const link = JSON.parse(fs.readFileSync(path.join(__dirname, 'links.json'), 'utf8'))[0][1], s = SH.expand(JSON.parse(new TextDecoder().decode(DZ.inflate(SH.dec41(link.slice(1, -1))))), () => ''); s.settings = Object.assign({ g: 9.81, factor: 1 }, s.settings, { phase: 'raise', friction: false });
  const r = S.solve(s); near(n, r.haul, 200 * 9.81 / 3, 0.05); check(n + ' (ohne Fehler)', noErr(r)); });

/* ---------- 2. Vorlagen ---------- */
const SNAP = path.join(__dirname, 'vorlagen.json'), now = {};
for (const k of Object.keys(T)) for (const phase of ['hold', 'lower', 'raise']) for (const friction of [true, false]) {
  const key = `${k} | ${phase} | ${friction ? 'mit' : 'ohne'} Reibung`;
  test(key, () => {
    const s = T[k](); s.settings = Object.assign({}, s.settings, { phase, friction }); const r = S.solve(s);
    check(key + ' (Zahlen gültig)', [...r.tension.values(), ...r.nodeLoad.values()].every(Number.isFinite));
    now[key] = { held: r.held, err: r.warnings.filter(w => w.lvl === 'err').length, T: Object.fromEntries([...r.tension].map(([a, v]) => [a, Math.round(v) || 0])) };
    for (const x of s.segments) { const t = structuredClone(s); t.segments.find(q => q.id === x.id).failed = true; S.solve(t); } // Einzelfehler: darf nicht abbrechen
  });
}
if (process.argv.includes('--update')) { fs.writeFileSync(SNAP, '{\n' + Object.entries(now).map(([k, v]) => JSON.stringify(k) + ': ' + JSON.stringify(v)).join(',\n') + '\n}\n'); console.log('tests/vorlagen.json aktualisiert – Unterschiede mit „git diff“ prüfen.'); }
const old = JSON.parse(fs.readFileSync(SNAP, 'utf8'));
for (const k of new Set([...Object.keys(old), ...Object.keys(now)])) {
  const a = old[k], b = now[k]; if (!a || !b) { check(k, false, a ? 'Vorlage fehlt' : 'neue Vorlage: node tests/run.js --update'); continue; }
  const d = [...new Set([...Object.keys(a.T), ...Object.keys(b.T)])].filter(i => !(Math.abs((a.T[i] ?? NaN) - (b.T[i] ?? NaN)) <= Math.max(5, Math.abs(a.T[i]) * 0.01)));
  check(k, !d.length && a.held === b.held && a.err === b.err, [d.map(i => `${i}: ${a.T[i]} → ${b.T[i]} N`).join(', '), a.held !== b.held && `gehalten ${a.held} → ${b.held}`, a.err !== b.err && `Fehlermeldungen ${a.err} → ${b.err}`].filter(Boolean).join('; '));
}

/* ---------- 3. Teilen-Links, Dateien, Version ---------- */
const cat = () => '', unpack = t => SH.expand(JSON.parse(new TextDecoder().decode(DZ.inflate(SH.dec41(t.slice(1, -1))))), cat);
for (const k of Object.keys(T)) test('Teilen-Link ' + k, n => { const s = T[k](); s.meta = Object.assign({}, s.meta, { title: k }); const r = unpack('D' + SH.enc41(DZ.deflate(new TextEncoder().encode(JSON.stringify(SH.compact(structuredClone(s), cat))))) + '0'); check(n, r.nodes.length === s.nodes.length && r.segments.length === s.segments.length && r.meta.title === k); });
for (const [n, link, nodes, segs] of JSON.parse(fs.readFileSync(path.join(__dirname, 'links.json'), 'utf8'))) test('Alter Link lesbar: ' + n, t => { const s = unpack(link); check(t, s.nodes.length === nodes && s.segments.length === segs, `${s.nodes.length} Elemente, ${s.segments.length} Verbindungen`); });
check('Wörterbuch der Teilen-Links unverändert (sharedz.js darf nie geändert werden)', crypto.createHash('sha256').update(read('sharedz.js').replace(/\r/g, '')).digest('hex') === fs.readFileSync(path.join(__dirname, 'sharedz.sha256'), 'utf8').trim());
const html = read('index.html'), ver = JSON.parse(read('version.json'));
check('version.json: oberster Changelog-Eintrag = Version', ver.changelog[0].version === ver.version);
check('index.html: APP_VERSION', html.includes(`APP_VERSION = '${ver.version}'`), ver.version);
check('sw.js: Cache-Name', read('sw.js').includes(`'srht-${ver.version}'`), ver.version);
for (const m of html.matchAll(/<script src="([^"?]+)(?:\?v=([^"]+))?"/g)) { check(`Skript ${m[1]} vorhanden`, fs.existsSync(f(m[1]))); if (m[2]) check(`Skript ${m[1]}: ?v=`, m[2] === ver.version, m[2]); check(`Skript ${m[1]} offline verfügbar (sw.js CORE)`, read('sw.js').includes(`'./${m[1]}'`)); }
for (const m of read('sw.js').match(/CORE = \[(.*?)\]/s)[1].matchAll(/'\.\/([^']+)'/g)) check(`Offline-Datei ${m[1]} vorhanden`, fs.existsSync(f(m[1])));
for (const [i, m] of [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].entries()) test(`index.html Skript ${i + 1}: Syntax`, n => { new vm.Script(m[1]); check(n, true); });

console.log(`${ok} Prüfungen bestanden, ${errs.length} fehlgeschlagen.`);
if (errs.length) { for (const e of errs) console.log('✘ ' + e); process.exit(1); }
