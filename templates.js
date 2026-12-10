/* Vorlagen – Beispielgeometrien für Übung und Ausbildung (Werte sind Beispiele) */
(function (root) {
  'use strict';
  const N = (id, type, x, y, o = {}) => Object.assign({ id, type, x, y }, o);
  const S = (id, a, b, o = {}) => Object.assign({ id, a, b, kind: 'rope' }, (o.kind || 'rope') === 'rope' ? { dia: 11, mbs: 22 } : {}, o);
  // Anschlagpunkt-Symbole sinnvoll ausrichten: auf/unter/neben einem Hindernis an dessen Fläche, sonst entgegen der Zugrichtung
  // (Seil zieht nach unten → Decke, nach rechts → Wand links, nach links → Wand rechts, nach oben → Boden)
  const orientAnchors = (nodes, segments) => {
    const obs = nodes.filter(n => n.type === 'obstacle');
    for (const a of nodes) {
      if (a.type !== 'anchor' || a.rot != null) continue;
      let rot = null;
      for (const o of obs) {
        const x0 = o.x, x1 = o.x + (o.w || 0), top = o.y, bot = o.y - (o.h || 0), inX = a.x >= x0 - 0.3 && a.x <= x1 + 0.3, inY = a.y <= top + 0.3 && a.y >= bot - 0.3;
        if (inX && Math.abs(a.y - top) < 0.6) rot = 0; else if (inX && Math.abs(a.y - bot) < 0.6) rot = 180;
        else if (inY && Math.abs(a.x - x0) < 0.6) rot = 270; else if (inY && Math.abs(a.x - x1) < 0.6) rot = 90;
        if (rot != null) break;
      }
      if (rot == null) {
        let dx = 0, dy = 0;
        for (const sg of segments) { if (sg.a !== a.id && sg.b !== a.id) continue; const nb = nodes.find(n => n.id === (sg.a === a.id ? sg.b : sg.a)); if (!nb) continue; const l = Math.hypot(nb.x - a.x, nb.y - a.y); if (l > 1e-6) { dx += (nb.x - a.x) / l; dy += (nb.y - a.y) / l; } }
        if (Math.hypot(dx, dy) < 1e-6) continue;
        rot = Math.abs(dy) >= Math.abs(dx) ? (dy < 0 ? 180 : 0) : (dx > 0 ? 90 : 270);
      }
      if (rot) a.rot = rot;
    }
    return nodes;
  };
  const base = (title, nodes, segments, notes = '', o = {}) => ({
    meta: { title, kind: 'Übung', date: '', place: '', lead: '', notes },
    settings: { g: 9.81, factor: 1, sf: 10, grid: 0.2, gridV: 2, phase: o.phase || 'lower' },
    nodes: orientAnchors(nodes, segments), segments
  });
  const AG = 'Taktische Grundvariante nach AGBF-Empfehlung „Spezielle Rettung aus Höhen und Tiefen“ (3. Aufl. 2019), Anhang 2 – schematische Darstellung, Werte sind Beispiele. ';
  const POD = (typeof self !== 'undefined' && self.SRHT_POD) || (typeof window !== 'undefined' && window.SRHT_POD) || (typeof require === 'function' ? require('./pod.js') : null);
  // Hochpunkt (Arizona Vortex): Kopf so setzen, dass die Füße auf Höhe ground stehen
  const V = (id, x, ground, o) => { const n = Object.assign({ id, type: 'pod', x, y: 0, model: 'azv', foot: 'flat', hobble: true, dir: 1 }, POD ? POD.CFG[o.cfg || 'tripod'].def : {}, o); n.name = n.name || 'Arizona Vortex – ' + (POD ? POD.CFG[n.cfg].name : ''); if (POD) { n.y = Math.round((ground + POD.geom(n).h) * 100) / 100; const r = POD.rating(n); if (r.mbs) n.mbs = r.mbs; } return n; };
  const DLK = (typeof self !== 'undefined' && self.SRHT_DLK) || (typeof window !== 'undefined' && window.SRHT_DLK) || (typeof require === 'function' ? require('./dlk.js') : null);
  // Drehleiter mit beiden Festpunkten (Spitze/Korb und Drehkranz) – Lage aus der Geometrie
  const DL = (id, x, y, o) => { const b = Object.assign({ id, type: 'ladder', x, y }, o), g = DLK.geom(b), r = v => Math.round(v * 1000) / 1000, p = g.p, sec = p.M.second.side;
    const secName = { turn: 'Festpunkt Drehkranz', boom: 'Festpunkt Hauptausleger' }[sec];
    return [b, N(id + 't', 'ladderPt', r(g.pts.tip[0]), r(g.pts.tip[1]), { parent: id, side: 'tip', fixed: true, wll: p.tipKg || undefined, name: p.basket ? 'Festpunkt unter dem Korb' : 'Festpunkt Leiterspitze' }),
      N(id + 'd', 'ladderPt', r(g.pts[sec][0]), r(g.pts[sec][1]), { parent: id, side: sec, fixed: true, wll: p.secKg || undefined, name: secName })]; };
  // THW-EGS-Hochpunkt (Dreibock / Mastkran): Kopf so setzen, dass die Fußplatten auf Höhe ground stehen
  const EG = (id, x, ground, o) => { const n = Object.assign({ id, type: 'pod', x, y: 0, model: 'egs', hobble: true, dir: 1, stiel: 3, spin: 0.2 }, o); if (POD) n.y = Math.round((ground + POD.geom(n).h) * 100) / 100; return n; };
  const r2 = v => Math.round(v * 100) / 100;
  const EZ = 'THW Einsatzgerüstsystem, Konstruktion des Bausatzes 1 (bis 3 kN). Kopf- und Fußmaße sind Modellwerte; maßgeblich sind das Ausbildungshandbuch EGS (THW, 2019) und die Abnahme durch die befähigte Person EGS. ';
  const VZ = 'Arizona Vortex aus Einzelteilen (Beine, Köpfe, Füße in den Eigenschaften des Hochpunkts). Beinlängen sind Modellwerte, maßgeblich ist die Gebrauchsanleitung. ';
  const T = {
    'Ablassen über Kante mit Sicherung': () => base('Ablassen über Kante', [
      N('a1', 'anchor', -8, 1.25, { name: 'Anschlag Hauptseil' }),
      N('a2', 'anchor', -8, 2.6, { name: 'Anschlag Sicherung' }),
      N('d1', 'device', -6.5, 1.0, { name: 'Abseilgerät CMC Clutch (11 mm)', model: 'clutch', fixed: false, ratio: 20, mode: 'auto' }),
      N('d2', 'device', -6.5, 2.4, { name: 'Sicherungsgerät CMC Clutch (11 mm)', model: 'clutch', fixed: false, mode: 'locked' }),
      N('k1', 'karabiner', -7.3, 0.6, { name: 'Umlenkkarabiner Bremsseil', fixed: true }),
      N('b1', 'brake', -6.4, 0.05, { name: 'Bremshand' }),
      N('b2', 'brake', -5.4, 1.9, { name: 'Bremshand Sicherung' }),
      N('e1', 'pulley', 0, 0.2, { name: 'Kantenrolle', fixed: true, mbs: 30 }),
      N('e2', 'karabiner', 0.3, 1.4, { name: 'Kantenschutz Sicherung', fixed: true }),
      N('l1', 'person', 0, -9, { name: 'Retter mit Patient', role: 'both', mass: 200 }),
      N('o1', 'obstacle', -10, 0, { name: 'Gebäude', art: 'Gebäude', w: 10, h: 11 }),
      N('h1', 'hazard', 0.8, -0.6, { name: 'Absturzkante', art: 'Absturzkante', r: 0, note: 'Kantenrolle und Kantenschutz, Sicherung der Retter an der Kante' }),
      N('n1', 'note', -3.5, 4.2, { name: 'Sicherungsseil läuft schlaff mit (Zweiseiltechnik).' })
    ], [
      S('s0', 'a1', 'd1', { kind: 'sling', name: 'Anschlagschlinge', mbs: 22 }),
      S('s1', 'd1', 'e1', { name: 'Hauptseil', mbs: 22 }),
      S('s2', 'e1', 'l1', { name: 'Hauptseil', mbs: 22 }),
      S('s1b', 'd1', 'k1', { name: 'Hauptseil (auslaufend)', mbs: 22 }),
      S('s1c', 'k1', 'b1', { name: 'Hauptseil (Bremsseil)', mbs: 22 }),
      S('s4b', 'd2', 'b2', { name: 'Sicherungsseil (auslaufend)', mbs: 22, slack: true, color: 'b' }),
      S('s3', 'a2', 'd2', { kind: 'sling', name: 'Anschlagschlinge', mbs: 22, slack: true }),
      S('s4', 'd2', 'e2', { name: 'Sicherungsseil', mbs: 22, slack: true, color: 'b' }),
      S('s5', 'e2', 'l1', { name: 'Sicherungsseil', mbs: 22, slack: true, color: 'b' })
    ]),
    'Flaschenzug 3:1 (Z-System) über Kante': () => base('Aufzug 3:1', [
      N('e', 'pulley', 0, 0, { name: 'Kantenrolle', fixed: true }),
      N('l', 'load', 0, -6, { name: 'Last', mass: 200 }),
      N('g', 'grab', -4, -0.1, { name: 'Seilklemme Petzl Rescucender', model: 'rescucender' }),
      N('p2', 'pulley', -5.2, -0.1, { name: 'Lose Rolle' }),
      N('p1', 'pulley', -12, -0.4, { name: 'Rolle + Rücklaufsperre', pcd: true }),
      N('a', 'anchor', -13.2, -0.47, { name: 'Anschlagpunkt' }),
      N('h', 'haul', -10.5, 0.45, { name: 'Zugmannschaft' }),
      N('o1', 'obstacle', -15, -0.5, { name: 'Dach / Kante', art: 'Gebäude', w: 15, h: 8 })
    ], [
      S('s1', 'l', 'e', { name: 'Hauptseil' }),
      S('s2', 'e', 'g', { name: 'Hauptseil' }),
      S('s3', 'g', 'p1', { name: 'Hauptseil' }),
      S('s4', 'p1', 'p2', { name: 'Hauptseil' }),
      S('s5', 'p2', 'h', { name: 'Hauptseil (Zugende)' }),
      S('s6', 'g', 'p2', { kind: 'sling', name: 'Verbindung Klemme–Rolle' }),
      S('s7', 'p1', 'a', { kind: 'sling', name: 'Anschlagschlinge', mbs: 22 })
    ], 'Klassisches Z-System, schematisch: Die Stränge liegen in Wirklichkeit nahezu parallel am Boden.', { phase: 'raise' }),
    'Y-Verankerung (Lastverteilung)': () => base('Y-Verankerung', [
      N('a1', 'anchor', -1.2, 0, { name: 'Anschlag links' }),
      N('a2', 'anchor', 1.2, 0, { name: 'Anschlag rechts' }),
      N('m', 'karabiner', 0, -1.3, { name: 'Zentralpunkt Petzl Oxan', model: 'oxan', mbs: 38 }),
      N('l', 'load', 0, -8, { name: 'Last', mass: 200 })
    ], [
      S('s1', 'a1', 'm', { kind: 'sling', name: 'Schenkel links', mbs: 22 }),
      S('s2', 'a2', 'm', { kind: 'sling', name: 'Schenkel rechts', mbs: 22 }),
      S('s3', 'm', 'l', { name: 'Hauptseil', mbs: 22 })
    ], 'Öffnungswinkel unter 90° halten – darüber steigt die Kraft je Schenkel stark an.', { phase: 'hold' }),
    'Seilbahn mit Durchhang': () => base('Seilbahn', [
      N('a1', 'anchor', -15, 0, { name: 'Anschlag Start' }),
      N('a2', 'anchor', 15, 0, { name: 'Anschlag Ziel' }),
      N('r', 'pulley', 0, -1.5, { name: 'Laufrolle', mbs: 30 }),
      N('l', 'load', 0, -2.6, { name: 'Last', mass: 200 })
    ], [
      S('s1', 'a1', 'r', { name: 'Tragseil', mbs: 22 }),
      S('s2', 'r', 'a2', { name: 'Tragseil', mbs: 22 }),
      S('s3', 'r', 'l', { kind: 'sling', name: 'Gehänge', mbs: 22 })
    ], '10 % Durchhang bei 30 m Spannweite: Die Seilkraft liegt beim Vielfachen der Last.', { phase: 'hold' }),
    'Seilzugang mit Auffanggerät': () => base('Seilzugang', [
      N('a1', 'anchor', 0, 0, { name: 'Anschlag Arbeitsseil' }),
      N('a2', 'anchor', 1.2, 0, { name: 'Anschlag Sicherungsseil' }),
      N('d', 'device', 0, -7.4, { name: 'Abseilgerät CMC Clutch (11 mm)', model: 'clutch', mode: 'auto', ratio: 20 }),
      N('b', 'brake', -0.25, -9.4, { name: 'Bremshand' }),
      N('r', 'arrester', 1.2, -7.6, { name: 'Auffanggerät Petzl ASAP Lock', model: 'asaplock', absorber: 'asapsorber40' }),
      N('p', 'person', 0, -8.2, { name: 'Höhenretter', role: 'rescuer', mass: 100 }),
      N('e', 'end', 1.2, -10.4, { name: 'Seilende Sicherungsseil' }),
      N('n1', 'note', 2.2, -3, { name: 'Arbeitsseil trägt, Sicherungsseil mit Auffanggerät läuft schlaff mit.' })
    ], [
      S('s1', 'a1', 'd', { name: 'Arbeitsseil' }),
      S('s2', 'd', 'b', { name: 'Arbeitsseil (Bremsseite)' }),
      S('s3', 'd', 'p', { kind: 'sling', name: 'Verbindung Gerät–Gurt' }),
      S('s4', 'a2', 'r', { name: 'Sicherungsseil', color: 'b', slack: true }),
      S('s5', 'r', 'p', { kind: 'sling', name: 'Falldämpfer' }),
      S('s6', 'r', 'e', { name: 'Sicherungsseil', color: 'b', slack: true })
    ], 'Seilzugangstechnik: Abseilgerät am Gurt, mitlaufendes Auffanggerät am zweiten Seil.', { phase: 'lower' }),

    'Maschinelle Zugeinrichtung über Kante (ActSafe RCX)': () => {
      const sc = T['Ablassen über Kante mit Sicherung']();
      sc.meta.title = 'Heben mit maschineller Zugeinrichtung';
      sc.settings.phase = 'raise';
      sc.nodes = sc.nodes.filter(n => n.id !== 'k1' && n.id !== 'n1');
      const d = sc.nodes.find(n => n.id === 'd1');
      Object.assign(d, { name: 'Seilwinde Skylotec ActSafe RCX Rescue', model: 'actsafeRCX', motor: true, mode: undefined, ratio: undefined });
      Object.assign(sc.nodes.find(n => n.id === 'b1'), { name: 'Seilsack / Seilreserve', x: -6.2, y: 0.1 });
      sc.segments = sc.segments.filter(x => x.id !== 's1b' && x.id !== 's1c');
      sc.segments.push(S('s1b', 'd1', 'b1', { name: 'Hauptseil (loses Ende)', mbs: 22 }));
      sc.nodes.push(N('n1', 'note', -3.5, 4.2, { name: 'Winde hebt, senkt und hält; Sicherungsseil (Clutch) läuft schlaff mit.' }));
      sc.meta.notes = 'Beispiel: akkubetriebene Seilwinde am Anschlag, Hauptseil über Kantenrolle zur Last, unabhängiges Sicherungsseil. Modus Halten / Ablassen / Aufziehen – die Winde arbeitet in allen Modi motorisch. Werte sind Beispiele.';
      return sc;
    },
    'Flaschenzug-Set (Petzl JAG SYSTEM) – Person anheben': () => base('Flaschenzug-Set JAG SYSTEM', [
      N('a', 'anchor', -0.024, 0, { name: 'Anschlagpunkt' }),
      N('t', 'device', 0, -0.6, { name: 'Petzl JAG SYSTEM 2 m', model: 'jag2', tackle: true, ma: 4, maReal: 3.49 }),
      N('p', 'person', 0, -2.6, { name: 'Person im Gurt', role: 'rescuer', mass: 100 }),
      N('h', 'haul', 0.6, -2.2, { name: 'Zugende (Retter zieht)' }),
      N('a2', 'anchor', 1.4, 0, { name: 'Anschlag Sicherung' }),
      N('n1', 'note', 1.6, -1.0, { name: 'Lösen einer Person, z. B. aus dem Auffangsystem; Sicherung bleibt eingehängt.' })
    ], [
      S('s0', 'a', 't', { kind: 'sling', name: 'Anschlagschlinge', mbs: 22 }),
      S('s1', 't', 'p', { name: 'Flaschenzug (bewegliche Rolle)', dia: 8 }),
      S('s2', 't', 'h', { name: 'Zugende', dia: 8 }),
      S('s3', 'a2', 'p', { name: 'Sicherungsseil', color: 'b', slack: true })
    ], 'Beispiel: vorkonfektionierter 4:1-Flaschenzug zwischen Anschlag und Gurt der Person. Modus Aufziehen zeigt die reale Zugkraft mit Rollenreibung, Halten die Rücklaufsperre. Werte sind Beispiele.', { phase: 'raise' }),
    /* ---- Taktische Grundvarianten nach AGBF-Empfehlung SRHT, Anhang 2 (schematisch) ---- */
    'AGBF 1 · Ablassen im Einfachseil mit Sicherungsseil (2019)': () => {
      const sc = T['Ablassen über Kante mit Sicherung']();
      sc.meta.title = 'AGBF 1 – Ablassen im Einfachseil und Sicherungsseil (2019)';
      sc.meta.notes = AG + 'Retter (ggf. mit Patient) wird von oben abgelassen. Hauptseil und Sicherungsseil an getrennten Anschlagpunkten (mind. 2). Umbau zum Aufziehen vorbereiten. Kräfte: mind. 3 Einsatzkräfte + Sicherheitstrupp.';
      return sc;
    },
    'AGBF 2 · Aktives Abseilen im Einfachseil mit Sicherungsseil (2019)': () => base('AGBF 2 – Aktives Abseilen im Einfachseil und Sicherungsseil (2019)', [
      N('a1', 'anchor', -7, 1.0, { name: 'Anschlag Arbeitsseil' }),
      N('a2', 'anchor', -7, 2.6, { name: 'Anschlag Sicherungsseil' }),
      N('e1', 'pulley', 0, 0.2, { name: 'Kantenrolle', fixed: true, mbs: 30 }),
      N('e2', 'karabiner', 0.3, 1.4, { name: 'Kantenschutz Sicherung', fixed: true }),
      N('d2', 'device', -5.5, 2.4, { name: 'Sicherungsgerät CMC Clutch (11 mm)', model: 'clutch', mode: 'locked' }),
      N('b2', 'brake', -4.4, 1.9, { name: 'Bremshand Sicherung' }),
      N('d', 'device', 0, -7.4, { name: 'Abseilgerät CMC Clutch (11 mm) (am Gurt)', model: 'clutch', mode: 'auto', ratio: 20 }),
      N('b', 'brake', 0.3, -9.4, { name: 'Bremshand (Retter selbst)' }),
      N('p', 'person', 0, -8.2, { name: 'Höhenretter', role: 'rescuer', mass: 100 }),
      N('o1', 'obstacle', -10, 0, { name: 'Gebäude', art: 'Gebäude', w: 10, h: 11 }),
      N('h1', 'hazard', 0.8, -0.6, { name: 'Absturzkante', art: 'Absturzkante', r: 0, note: 'Kantenschutz, Sicherung der Kräfte an der Kante' }),
      N('n1', 'note', -4.5, 4.4, { name: 'Retter seilt sich selbst ab; Sicherung vorrangig von oben bedient.' })
    ], [
      S('s1', 'a1', 'e1', { name: 'Arbeitsseil' }),
      S('s2', 'e1', 'd', { name: 'Arbeitsseil' }),
      S('s2b', 'd', 'b', { name: 'Arbeitsseil (Bremsseite)' }),
      S('s3', 'd', 'p', { kind: 'sling', name: 'Verbindung Gerät–Gurt' }),
      S('s4', 'a2', 'd2', { kind: 'sling', name: 'Anschlagschlinge', mbs: 22, slack: true }),
      S('s5', 'd2', 'e2', { name: 'Sicherungsseil', color: 'b', slack: true }),
      S('s6', 'e2', 'p', { name: 'Sicherungsseil', color: 'b', slack: true }),
      S('s7', 'd2', 'b2', { name: 'Sicherungsseil (auslaufend)', color: 'b', slack: true })
    ], AG + 'Retter seilt sich am Einfachseil selbst ab, Sicherungsseil wird vorrangig von oben bedient. Kräfte: mind. 2 Einsatzkräfte + Sicherheitstrupp.', { phase: 'lower' }),
    'AGBF 3 · Retten aus der Tiefe mit Flaschenzug (2019)': () => base('AGBF 3 – Retten aus der Tiefe mit Flaschenzug im Einfachseil (2019)', [
      N('e', 'pulley', 0, 0, { name: 'Kantenrolle Hauptseil', fixed: true }),
      N('e2', 'pulley', 0.4, 0.9, { name: 'Kantenrolle Sicherungsseil', fixed: true }),
      N('l', 'person', 0, -6, { name: 'Retter mit Patient', role: 'both', mass: 200 }),
      N('g', 'grab', -4, -0.1, { name: 'Seilklemme Petzl Rescucender', model: 'rescucender' }),
      N('p2', 'pulley', -5.2, -0.1, { name: 'Lose Rolle' }),
      N('p1', 'pulley', -12, -0.4, { name: 'Rolle + Rücklaufsperre', pcd: true }),
      N('a', 'anchor', -13.2, -0.47, { name: 'Anschlag Hauptseil' }),
      N('h', 'haul', -10.5, 0.45, { name: 'Zugmannschaft' }),
      N('a2', 'anchor', -13.2, 1.6, { name: 'Anschlag Sicherungsseil' }),
      N('d2', 'device', -11.7, 1.5, { name: 'Sicherungsgerät CMC Clutch (11 mm)', model: 'clutch', mode: 'locked' }),
      N('b2', 'brake', -12.6, 2.6, { name: 'Seil einholen' }),
      N('o1', 'obstacle', -14, -0.6, { name: 'Gebäude', art: 'Gebäude', w: 14, h: 7.4 }),
      N('n1', 'note', -6.5, 3.2, { name: 'Rücklaufsperre immer! Rollen an der Kante, Sicherungsseil wird mitgeführt.' })
    ], [
      S('s1', 'l', 'e', { name: 'Hauptseil' }),
      S('s2', 'e', 'g', { name: 'Hauptseil' }),
      S('s3', 'g', 'p1', { name: 'Hauptseil' }),
      S('s4', 'p1', 'p2', { name: 'Hauptseil' }),
      S('s5', 'p2', 'h', { name: 'Hauptseil (Zugende)' }),
      S('s6', 'g', 'p2', { kind: 'sling', name: 'Verbindung Klemme–Rolle' }),
      S('s7', 'p1', 'a', { kind: 'sling', name: 'Anschlagschlinge', mbs: 22 }),
      S('s8', 'a2', 'd2', { kind: 'sling', name: 'Anschlagschlinge', mbs: 22, slack: true }),
      S('s9', 'd2', 'e2', { name: 'Sicherungsseil', color: 'b', slack: true }),
      S('s10', 'e2', 'l', { name: 'Sicherungsseil', color: 'b', slack: true }),
      S('s11', 'd2', 'b2', { name: 'Sicherungsseil (eingeholt)', color: 'b', slack: true })
    ], AG + 'Wie Variante 1, ergänzt um einen Flaschenzug (hier 3:1) zum Aufziehen. Rücklaufsperre immer einsetzen, Rollen an der Kante. Kräfte: mind. 3 Retter, bei Retter + Patient mind. 4.', { phase: 'raise' }),
    'AGBF 4 · Vertikaler Vorstieg (2019)': () => base('AGBF 4 – Vertikaler und horizontaler Vorstieg (2019)', [
      N('a', 'anchor', 1.624, 0.476, { name: 'Standplatz (Sicherungspunkt)', rot: 90 }),
      N('d', 'device', 1.2, 0.9, { name: 'HMS-Sicherung (Halbmastwurf)', mode: 'locked' }),
      N('b', 'brake', 2.4, 0.6, { name: 'Bremshand Sichernder' }),
      N('k1', 'karabiner', -0.9, 3, { name: 'Zwischensicherung 1', fixed: true }),
      N('k2', 'karabiner', -0.9, 6, { name: 'Zwischensicherung 2', fixed: true }),
      N('k3', 'karabiner', -0.9, 9, { name: 'Zwischensicherung 3', fixed: true }),
      N('p', 'person', -0.9, 7.8, { name: 'Vorsteiger (nach Sturz im Seil)', role: 'rescuer', mass: 100 }),
      N('o1', 'obstacle', -3, 11, { name: 'Wand / Mast', art: 'Mast / Gerüst', w: 2, h: 11 }),
      N('n1', 'note', 2.6, 5, { name: 'Einfach-Dynamikseil EN 892; Zwischensicherungen fortlaufend einhängen.' })
    ], [
      S('s0', 'a', 'd', { kind: 'sling', name: 'Zentralpunkt Stand' }),
      S('s1', 'd', 'k1', { name: 'Dynamikseil', dia: 10 }),
      S('s2', 'k1', 'k2', { name: 'Dynamikseil', dia: 10 }),
      S('s3', 'k2', 'k3', { name: 'Dynamikseil', dia: 10 }),
      S('s4', 'k3', 'p', { name: 'Dynamikseil', dia: 10 }),
      S('s5', 'd', 'b', { name: 'Dynamikseil (Bremsseite)', dia: 10 })
    ], AG + 'Vorsteiger klettert im Einfach-Dynamikseil (EN 892) mit Zwischensicherungen, Sicherung über HMS am Standplatz. Dargestellt: Vorsteiger hängt nach einem Sturz in der letzten Zwischensicherung (statisch, ohne Fangstoß). Einfachseil ohne Redundanz – jedes Glied ist kritisch. Kräfte: mind. 2 Personen.', { phase: 'hold' }),
    'AGBF 5 · Rettung einer Person aus dem Seil (2019)': () => base('AGBF 5 – Rettung einer Person aus dem Seil (2019)', [
      N('a1', 'anchor', -7, 1.0, { name: 'Anschlag Arbeitsseil Retter' }),
      N('a2', 'anchor', -7, 2.6, { name: 'Anschlag Sicherungsseil Retter' }),
      N('a3', 'anchor', 1.6, 0.3, { name: 'Anschlag Seil der Person' }),
      N('e1', 'pulley', 0, 0.2, { name: 'Kantenrolle', fixed: true, mbs: 30 }),
      N('e2', 'karabiner', 0.3, 1.4, { name: 'Kantenschutz Sicherung', fixed: true }),
      N('d2', 'device', -5.5, 2.4, { name: 'Sicherungsgerät CMC Clutch (11 mm)', model: 'clutch', mode: 'locked' }),
      N('b2', 'brake', -4.4, 1.9, { name: 'Bremshand Sicherung' }),
      N('d', 'device', 0, -7.4, { name: 'Abseilgerät CMC Clutch (11 mm) (am Retter)', model: 'clutch', mode: 'auto', ratio: 20 }),
      N('b', 'brake', 0.35, -9.6, { name: 'Bremshand' }),
      N('p', 'person', 0, -8.2, { name: 'Höhenretter', role: 'rescuer', mass: 100 }),
      N('c', 'person', 0, -9.3, { name: 'Person im Seil (übernommen)', role: 'patient', mass: 100 }),
      N('o1', 'obstacle', -10, 0, { name: 'Gebäude', art: 'Gebäude', w: 10, h: 11 }),
      N('n1', 'note', 2.6, -4, { name: 'Seil der Person erst nach vollständiger Übernahme entlasten/kappen.' })
    ], [
      S('s1', 'a1', 'e1', { name: 'Arbeitsseil Retter' }),
      S('s2', 'e1', 'd', { name: 'Arbeitsseil Retter' }),
      S('s2b', 'd', 'b', { name: 'Arbeitsseil (Bremsseite)' }),
      S('s3', 'd', 'p', { kind: 'sling', name: 'Verbindung Gerät–Gurt' }),
      S('s4', 'p', 'c', { kind: 'sling', name: 'Verbindungsmittel Retter–Person' }),
      S('s5', 'a2', 'd2', { kind: 'sling', name: 'Anschlagschlinge', mbs: 22, slack: true }),
      S('s6', 'd2', 'e2', { name: 'Sicherungsseil', color: 'b', slack: true }),
      S('s7', 'e2', 'p', { name: 'Sicherungsseil', color: 'b', slack: true }),
      S('s8', 'd2', 'b2', { name: 'Sicherungsseil (auslaufend)', color: 'b', slack: true }),
      S('s9', 'a3', 'c', { name: 'Seil der Person (entlastet)', color: 'c', slack: true })
    ], AG + 'Retter seilt zur Person ab, übernimmt sie (z. B. mit Hilfsflaschenzug) an sein System und lässt sich mit ihr ab. Das Seil der Person wird erst nach der Übernahme entlastet bzw. gekappt. Kräfte: 2–3 Einsatzkräfte + Sicherheitstrupp.', { phase: 'lower' }),
    'AGBF 6a · Seilbahn als Schrägseil (2019)': () => base('AGBF 6a – Seilbahn als Schrägseil (2019)', [
      N('A1', 'anchor', 0, 10, { name: 'Anschlag oben Lastseil 1' }),
      N('A2', 'anchor', 0.17843, 10.358, { name: 'Anschlag oben Lastseil 2' }),
      N('A3', 'anchor', -1.35231, 10.69399, { name: 'Anschlag Ablassseil' }),
      N('B1', 'anchor', 20, 0, { name: 'Anschlag unten Lastseil 1 (Spannen über lose Rolle)' }),
      N('B2', 'anchor', 20.17843, 0.358, { name: 'Anschlag unten Lastseil 2' }),
      N('d', 'device', -0.6, 10.2, { name: 'Ablassgerät CMC Clutch (11 mm)', model: 'clutch', mode: 'auto', ratio: 20 }),
      N('k', 'karabiner', -1.1, 10.5, { name: 'Umlenkkarabiner Bremsseil', fixed: true }),
      N('b', 'brake', -1.9, 9.6, { name: 'Bremshand' }),
      N('d2', 'device', -2.8, 9.2, { name: 'Zweites Ablassseil: CMC Clutch (am Anschlag)', model: 'clutch', hasPulley: true, mode: 'locked', fixed: true }),
      N('b2', 'brake', -4.0, 8.6, { name: 'Bremshand zweites Ablassseil' }),
      N('r1', 'pulley', 10.01857, 4.21716, { name: 'Laufrolle 1' }),
      N('r2', 'pulley', 10.197, 4.57516, { name: 'Laufrolle 2' }),
      N('m', 'person', 9.65624, 3.4902, { name: 'Retter mit Patient', role: 'both', mass: 200 }),
      N('n1', 'note', 12, 9, { name: 'Lastseile mit Muskelkraft spannen (lose Rolle, 2 Einsatzkräfte) – keine Fahrzeuge! Zweites Ablassseil (blau) läuft schlaff mit.' })
    ], [
      S('t1', 'A1', 'r1', { name: 'Lastseil 1' }),
      S('t2', 'r1', 'B1', { name: 'Lastseil 1' }),
      S('t3', 'A2', 'r2', { name: 'Lastseil 2', color: 'c' }),
      S('t4', 'r2', 'B2', { name: 'Lastseil 2', color: 'c' }),
      S('g1', 'r1', 'm', { kind: 'sling', name: 'Gehänge 1' }),
      S('g2', 'r2', 'm', { kind: 'sling', name: 'Gehänge 2' }),
      S('s0', 'A3', 'd', { kind: 'sling', name: 'Anschlagschlinge', mbs: 22 }),
      S('z1', 'd', 'm', { name: 'Ablassseil', color: 'd' }),
      S('z2', 'd', 'k', { name: 'Ablassseil (auslaufend)', color: 'd' }),
      S('z3', 'k', 'b', { name: 'Ablassseil (Bremsseil)', color: 'd' }),
      S('y1', 'd2', 'm', { name: 'Zweites Ablassseil (Sicherung)', color: 'b', slack: true }),
      S('y2', 'd2', 'b2', { name: 'Zweites Ablassseil (auslaufend)', color: 'b', slack: true })
    ], AG + 'Zwei gespannte Lastseile, Ablassen über ein Ablass-/Zugseil, ein zweites Ablass-/Zugseil läuft als Sicherung mit (fällt das erste aus, fährt die Last sonst ungebremst an den Lastseilen ab). Spannen über lose Rolle mit 2 Einsatzkräften, keine Fahrzeuge. Kräfte: mind. 3 Einsatzkräfte + Sicherheitstrupp.', { phase: 'lower' }),
    'AGBF 6b · Seilbahn horizontal verspannt (2019)': () => base('AGBF 6b – Seilbahn horizontal verspannt (2019)', [
      N('A1', 'anchor', 0, 0, { name: 'Anschlag A Lastseil 1' }),
      N('A2', 'anchor', 0, 0.4, { name: 'Anschlag A Lastseil 2' }),
      N('B1', 'anchor', 24, 0, { name: 'Anschlag B Lastseil 1' }),
      N('B2', 'anchor', 24, 0.4, { name: 'Anschlag B Lastseil 2' }),
      N('d', 'device', -1.2, -1.8, { name: 'Hub-/Ablassgerät Petzl Maestro S (am Anschlag A)', model: 'maestroS', hasPulley: true, mode: 'auto', ratio: 20, fixed: true }),
      N('b', 'brake', -2.6, -1.4, { name: 'Bremshand / Zug (Seite A)' }),
      N('d2', 'device', -1.2, -3.8, { name: 'Sicherungsgerät CMC Clutch (am Anschlag A)', model: 'clutch', hasPulley: true, mode: 'locked', fixed: true }),
      N('b2', 'brake', -2.4, -4.9, { name: 'Bremshand Sicherung (Seite A)' }),
      N('C2', 'anchor', 25.2, -3.8, { name: 'Anschlag B Sicherungsseil (Festpunkt)' }),
      N('u3', 'pulley', 11.4, -2.75, { name: 'Umlenkrolle Sicherung A' }),
      N('u4', 'pulley', 12.6, -2.75, { name: 'Umlenkrolle Sicherung B' }),
      N('lr2', 'pulley', 12.4, -5.6, { name: 'Lose Rolle Sicherung (Last)' }),
      N('C', 'anchor', 25.2, -1.8, { name: 'Anschlag B Hubseil (Festpunkt)' }),
      N('r1', 'pulley', 12, -1.2, { name: 'Laufrolle 1' }),
      N('r2', 'pulley', 12, -0.8, { name: 'Laufrolle 2' }),
      N('q', 'ring', 12, -1.9, { name: 'Riggingplatte Harken Origin 8', model: 'origin8', mbs: 50 }),
      N('u1', 'pulley', 11.6247, -2.3092, { name: 'Umlenkrolle Hubseil A' }),
      N('u2', 'pulley', 12.3957, -2.3307, { name: 'Umlenkrolle Hubseil B' }),
      N('lr', 'pulley', 12.0116, -5.3583, { name: 'Lose Rolle (Last)' }),
      N('m', 'person', 12.0116, -6.0775, { name: 'Retter mit Patient', role: 'both', mass: 200 }),
      N('hA', 'haul', 2.5, 1.2, { name: 'Zugseil zurück (Seite A)' }),
      N('hB', 'haul', 21.5, 1.2, { name: 'Zugseil vor (Seite B)' }),
      N('n1', 'note', 6, 5, { name: 'Hubseil von A über Riggingplatte und lose Rolle bis B gespannt: beim Verfahren bleibt die Höhe der Last gleich. Sicherungsseil (blau) parallel, schlaff.' })
    ], [
      S('t1', 'A1', 'r1', { name: 'Lastseil 1' }),
      S('t2', 'r1', 'B1', { name: 'Lastseil 1' }),
      S('t3', 'A2', 'r2', { name: 'Lastseil 2', color: 'c' }),
      S('t4', 'r2', 'B2', { name: 'Lastseil 2', color: 'c' }),
      S('g1', 'r1', 'q', { kind: 'sling', name: 'Verbindung Rolle 1' }),
      S('g2', 'r2', 'q', { kind: 'sling', name: 'Verbindung Rolle 2' }),
      S('g3', 'q', 'u1', { kind: 'sling', name: 'Verbindung Umlenkrolle A' }),
      S('g4', 'q', 'u2', { kind: 'sling', name: 'Verbindung Umlenkrolle B' }),
      S('g5', 'lr', 'm', { kind: 'sling', name: 'Gehänge Last' }),
      S('h1', 'd', 'u1', { name: 'Hubseil', color: 'd' }),
      S('h2', 'u1', 'lr', { name: 'Hubseil', color: 'd' }),
      S('h3', 'lr', 'u2', { name: 'Hubseil', color: 'd' }),
      S('h4', 'u2', 'C', { name: 'Hubseil', color: 'd' }),
      S('h5', 'd', 'b', { name: 'Hubseil (Bremsseite)', color: 'd' }),
      S('g6', 'q', 'u3', { kind: 'sling', name: 'Verbindung Umlenkrolle Sicherung A' }),
      S('g7', 'q', 'u4', { kind: 'sling', name: 'Verbindung Umlenkrolle Sicherung B' }),
      S('g8', 'lr2', 'm', { kind: 'sling', name: 'Gehänge Sicherung' }),
      S('k1', 'd2', 'u3', { name: 'Sicherungsseil', color: 'b', slack: true }),
      S('k2', 'u3', 'lr2', { name: 'Sicherungsseil', color: 'b', slack: true }),
      S('k3', 'lr2', 'u4', { name: 'Sicherungsseil', color: 'b', slack: true }),
      S('k4', 'u4', 'C2', { name: 'Sicherungsseil', color: 'b', slack: true }),
      S('k5', 'd2', 'b2', { name: 'Sicherungsseil (eingeholt)', color: 'b', slack: true }),
      S('z1', 'q', 'hA', { name: 'Zugseil zurück', color: 'd', slack: true }),
      S('z2', 'q', 'hB', { name: 'Zugseil vor', color: 'd', slack: true })
    ], AG + 'Zwei horizontal verspannte Lastseile, Zugseile vor und zurück zur Bewegung in beide Richtungen. Zum Heben und Senken läuft das Hubseil vom Gerät auf Seite A über Umlenkrollen an der Riggingplatte durch eine lose Rolle an der Last und weiter zum Festpunkt auf Seite B. So bleibt die Lasthöhe beim Verfahren konstant (kein ungewolltes Heben/Senken), die Last hängt 2:1 (Hubseil ≈ halbe Last). Gerät hier Maestro S mit Rolle und Rücklaufsperre: Ablassen und Aufziehen ohne Lastübergabe. Parallel dazu läuft ein schlaff mitgeführtes Sicherungsseil (Clutch an Seite A, eigene Umlenkrollen und lose Rolle, Festpunkt Seite B), das beim Versagen des Hubstrangs die Last übernimmt. Kräfte: mind. 4 Einsatzkräfte. Hinweis: Bei geringem Durchhang entstehen sehr hohe Seilkräfte.', { phase: 'hold' }),
    'Arizona Vortex · Dreibein über Schacht': () => base('Arizona Vortex – Dreibein über Schacht', [
      V('p', 0, 0, { cfg: 'tripod', dir: -1, name: 'Vortex Dreibein' }),
      N('u1', 'pulley', -1.75, 0.2, { name: 'Umlenkrolle am Fuß', fixed: true, mbs: 30 }),
      N('u2', 'pulley', -1.75, 0.55, { name: 'Umlenkrolle Sicherung', fixed: true, mbs: 30 }),
      N('d1', 'device', -4.6, 0.4, { name: 'Abseilgerät Petzl Maestro S', model: 'maestroS', fixed: true, mode: 'auto', hasPulley: true }),
      N('d2', 'device', -4.6, 1.4, { name: 'Sicherungsgerät CMC Clutch (11 mm)', model: 'clutch', fixed: true, mode: 'locked' }),
      N('b1', 'brake', -5.6, 0.1, { name: 'Bremshand' }),
      N('b2', 'brake', -5.6, 1.1, { name: 'Bremshand Sicherung' }),
      N('k1', 'karabiner', -0.15, 2.18, { name: 'Umlenkkarabiner Sicherung' }),
      N('l1', 'person', 0, -7, { name: 'Retter mit Patient', role: 'both', mass: 200 }),
      N('o1', 'obstacle', -7, 0, { name: 'Gelände', art: 'Fels / Gelände', w: 6.4, h: 10 }),
      N('o2', 'obstacle', 0.6, 0, { name: 'Gelände', art: 'Fels / Gelände', w: 4, h: 10 }),
      N('h1', 'hazard', 0, -0.3, { name: 'Schachtöffnung', art: 'Absturzkante', r: 0, note: 'Retter an der Öffnung sichern' })
    ], [
      S('s1', 'd1', 'u1', { name: 'Hauptseil', mbs: 22 }),
      S('s1u', 'u1', 'p', { name: 'Hauptseil', mbs: 22 }),
      S('s2', 'p', 'l1', { name: 'Hauptseil', mbs: 22 }),
      S('s1b', 'd1', 'b1', { name: 'Hauptseil (auslaufend)', mbs: 22 }),
      S('sk', 'p', 'k1', { kind: 'sling', name: 'Schlinge am Kopf', mbs: 22, slack: true }),
      S('s4', 'd2', 'u2', { name: 'Sicherungsseil', mbs: 22, slack: true, color: 'b' }),
      S('s4u', 'u2', 'k1', { name: 'Sicherungsseil', mbs: 22, slack: true, color: 'b' }),
      S('s5', 'k1', 'l1', { name: 'Sicherungsseil', mbs: 22, slack: true, color: 'b' }),
      S('s4b', 'd2', 'b2', { name: 'Sicherungsseil (auslaufend)', mbs: 22, slack: true, color: 'b' })
    ], VZ + 'Gleichschenkliges Dreibein (je 2 Außen- + 1 Innenbein) über einer Schachtöffnung. Haupt- und Sicherungsseil laufen über den Kopf (Kopfrolle bzw. Karabiner am Kopf) und werden am Fuß des Einzelbeins umgelenkt – so bleibt die Resultierende sicher im Fußdreieck. Füße mit Hobble-Gurten sichern.', { phase: 'lower' }),
    'Arizona Vortex · Easel-Dreibein an der Kante': () => base('Arizona Vortex – Easel-Dreibein an der Kante', [
      V('p', 0.25, 0, { cfg: 'easel', dir: 1, tilt: 12, name: 'Vortex Easel' }),
      N('d1', 'device', -5.4, 0.5, { name: 'Abseilgerät Petzl Maestro S', model: 'maestroS', fixed: true, mode: 'auto', hasPulley: true }),
      N('b1', 'brake', -4.6, 0.1, { name: 'Bremshand' }),
      N('l1', 'person', 0.25, -9, { name: 'Retter mit Patient', role: 'both', mass: 200 }),
      N('o1', 'obstacle', -9, 0, { name: 'Gebäude', art: 'Gebäude', w: 9, h: 11 }),
      N('h1', 'hazard', 0, -0.2, { name: 'Absturzkante', art: 'Absturzkante', r: 0, note: 'Hochpunkt hält das Seil von der Kante fern' })
    ], [
      S('s1', 'd1', 'p', { name: 'Hauptseil', mbs: 22 }),
      S('s2', 'p', 'l1', { name: 'Hauptseil', mbs: 22 }),
      S('s1b', 'd1', 'b1', { name: 'Hauptseil (auslaufend)', mbs: 22 })
    ], VZ + 'A-Frame-Teil (2 + 1) steht an der Kante und ist leicht über die Kante geneigt, das Easel-Bein (3 + 1) stützt nach hinten ab. Der Kopf liegt über der Kante – das Seil läuft frei, ohne Kantenkontakt. Sicherungsseil hier nicht dargestellt.', { phase: 'lower' }),
    'Arizona Vortex · A-Frame mit Rückabspannung': () => base('Arizona Vortex – A-Frame über die Kante', [
      V('p', 0.3, 0, { cfg: 'aframe', dir: 1, tilt: 15, name: 'Vortex A-Frame' }),
      N('u1', 'pulley', -0.9, 0.15, { name: 'Umlenkrolle am Fuß', fixed: true, mbs: 30 }),
      N('g1', 'anchor', -6, 0.3, { name: 'Anschlag Abspannung' }),
      N('d1', 'device', -5.2, 1.0, { name: 'Abseilgerät Petzl Maestro S', model: 'maestroS', fixed: true, mode: 'auto', hasPulley: true }),
      N('b1', 'brake', -4.4, 0.6, { name: 'Bremshand' }),
      N('l1', 'person', 0.3, -9, { name: 'Retter mit Patient', role: 'both', mass: 200 }),
      N('o1', 'obstacle', -9, 0, { name: 'Gebäude', art: 'Gebäude', w: 9, h: 11 }),
      N('h1', 'hazard', 0, -0.2, { name: 'Absturzkante', art: 'Absturzkante', r: 0, note: 'A-Frame neigt sich über die Kante' })
    ], [
      S('g', 'p', 'g1', { kind: 'sling', name: 'Rückabspannung', mbs: 22, guy: true }),
      S('s1', 'd1', 'u1', { name: 'Hauptseil', mbs: 22 }),
      S('s1u', 'u1', 'p', { name: 'Hauptseil', mbs: 22 }),
      S('s2', 'p', 'l1', { name: 'Hauptseil', mbs: 22 }),
      S('s1b', 'd1', 'b1', { name: 'Hauptseil (auslaufend)', mbs: 22 })
    ], VZ + 'Zweibein (je 2 + 1) quer zur Zeichenebene, 15° über die Kante geneigt. Das Hauptseil wird am Fuß umgelenkt, damit die Resultierende vor der Beinachse liegt – die Rückabspannung hält den Kopf. Die Seilkraft muss in der Ebene des Rahmens bleiben. Ggf. seitlich zusätzlich abspannen. Sicherungsseil hier nicht dargestellt.', { phase: 'lower' }),
    'Arizona Vortex · Seitliches A-Frame über Öffnung': () => base('Arizona Vortex – Seitliches A-Frame', [
      V('p', 0, 0, { cfg: 'sidea', spread: 3, name: 'Vortex seitliches A-Frame' }),
      N('d1', 'device', -3, 0.3, { name: 'Abseilgerät Petzl Maestro S', model: 'maestroS', fixed: true, mode: 'auto', hasPulley: true }),
      N('b1', 'brake', -2.3, 0, { name: 'Bremshand' }),
      N('l1', 'person', 0, -6, { name: 'Retter mit Patient', role: 'both', mass: 200 }),
      N('o1', 'obstacle', -6, 0, { name: 'Boden', art: 'Sonstiges', w: 5.3, h: 8 }),
      N('o2', 'obstacle', 0.7, 0, { name: 'Boden', art: 'Sonstiges', w: 5.3, h: 8 })
    ], [
      S('s1', 'd1', 'p', { name: 'Hauptseil', mbs: 22 }),
      S('s2', 'p', 'l1', { name: 'Hauptseil', mbs: 22 }),
      S('s1b', 'd1', 'b1', { name: 'Hauptseil (auslaufend)', mbs: 22 })
    ], VZ + 'Zweibein in der Zeichenebene über einer Bodenöffnung, beide Seiten quer zur Ebene abgespannt. Die Resultierende muss zwischen den Beinen liegen – das Gerät deshalb nicht zu flach anordnen. Sicherungsseil hier nicht dargestellt.', { phase: 'lower' }),
    'Arizona Vortex · Gin Pole (Einbein) an der Kante': () => base('Arizona Vortex – Gin Pole', [
      V('p', 0.15, 0, { cfg: 'gin', dir: 1, tilt: 15, name: 'Vortex Gin Pole' }),
      N('u1', 'pulley', -0.75, 0.15, { name: 'Umlenkrolle am Mastfuß', fixed: true, mbs: 30 }),
      N('g1', 'anchor', -5, 0.3, { name: 'Anschlag Abspannung' }),
      N('d1', 'device', -4.8, 1.0, { name: 'Abseilgerät Petzl Maestro S', model: 'maestroS', fixed: true, mode: 'auto', hasPulley: true }),
      N('b1', 'brake', -4, 0.6, { name: 'Bremshand' }),
      N('l1', 'person', 0.15, -9, { name: 'Retter mit Patient', role: 'both', mass: 200 }),
      N('o1', 'obstacle', -9, 0, { name: 'Gebäude', art: 'Gebäude', w: 9, h: 11 }),
      N('h1', 'hazard', 0, -0.2, { name: 'Absturzkante', art: 'Absturzkante', r: 0, note: 'Mastfuß gegen Wegrutschen sichern' })
    ], [
      S('g', 'p', 'g1', { kind: 'sling', name: 'Rückabspannung', mbs: 22, guy: true }),
      S('s1', 'd1', 'u1', { name: 'Hauptseil', mbs: 22 }),
      S('s1u', 'u1', 'p', { name: 'Hauptseil', mbs: 22 }),
      S('s2', 'p', 'l1', { name: 'Hauptseil', mbs: 22 }),
      S('s1b', 'd1', 'b1', { name: 'Hauptseil (auslaufend)', mbs: 22 })
    ], VZ + 'Einbein (1 Außen- + 1 Innenbein, Gin-Pole-Kopf), 15° über die Kante geneigt. Hauptseil am Mastfuß umgelenkt, Rückabspannung in der Zeichenebene, zwei weitere Abspannungen seitlich (mind. drei, ideal 120° versetzt). Die Seilkraft soll möglichst in Mastrichtung wirken. Sicherungsseil hier nicht dargestellt.', { phase: 'lower' }),
    'Schwerlasttrage – Ablassen mit Hängegeschirr': () => base('Schwerlasttrage – Ablassen mit Hängegeschirr', [
      N('d1', 'device', 0, 0.6, { name: 'Ablassgerät (für 350 kg geeignet wählen)', fixed: true, mode: 'auto' }),
      N('b1', 'brake', -1, 0.2, { name: 'Bremshand' }),
      N('r', 'ring', 0, -6, { name: 'Lastverteiler Hängegeschirr' }),
      N('t', 'person', 0, -8.2, { name: 'Schwerlasttrage', role: 'heavy', mass: 350, len: 2.2, tilt: 0 }),
      N('th', 'litterEnd', -1.1, -8.2, { name: 'Trage Kopfende', parent: 't', side: 'head' }),
      N('tf', 'litterEnd', 1.1, -8.2, { name: 'Trage Fußende', parent: 't', side: 'foot' })
    ], [
      S('s1', 'd1', 'r', { name: 'Hauptseil', mbs: 22, dia: 12.5 }),
      S('s1b', 'd1', 'b1', { name: 'Hauptseil (auslaufend)', mbs: 22, dia: 12.5 }),
      S('h1', 'r', 'th', { kind: 'sling', name: 'Hängegeschirr Kopfende', mbs: 22 }),
      S('h2', 'r', 'tf', { kind: 'sling', name: 'Hängegeschirr Fußende', mbs: 22 })
    ], 'Schwerlasttrage (350 kg) waagerecht am Hängegeschirr. Kopf- und Fußende sind eigene Anschlagpunkte; die Kraft verteilt sich nach Lage und Winkel der Geschirrstränge. Neigung der Trage in den Eigenschaften einstellen. Gerät nach Arbeitslast auswählen – viele Abseilgeräte sind nur bis ca. 250–280 kg zugelassen. Sicherungsseil hier nicht dargestellt.', { phase: 'lower' }),
    'Drehleiter – Ablassen aus dem Korb in einen Schacht': () => { const L = DL('dl', 0, 0, { model: 'magirus', eye: 'rc400', ang: 65, len: 16, dir: 1, name: 'Drehleiter Magirus' }), tp = L[1], tn = L[2]; return base('Drehleiter – Ablassen aus dem Korb in einen Schacht', L.concat([
      N('d1', 'device', tp.x, Math.round((tp.y - 0.8) * 100) / 100, { name: 'Abseilgerät CMC Clutch (11 mm)', model: 'clutch', fixed: false, ratio: 20, mode: 'auto' }),
      N('k1', 'karabiner', Math.round((tp.x + 0.7) * 100) / 100, Math.round((tp.y - 0.4) * 100) / 100, { name: 'Umlenkkarabiner Bremsseil', fixed: true }),
      N('b1', 'brake', Math.round((tp.x + 1.1) * 100) / 100, Math.round((tp.y - 1.6) * 100) / 100, { name: 'Bremshand' }),
      N('d2', 'device', 2.2, 3.1, { name: 'Sicherungsgerät CMC Clutch (11 mm)', model: 'clutch', fixed: false, mode: 'locked' }),
      N('b2', 'brake', 2.6, 2.4, { name: 'Bremshand Sicherung' }),
      N('e2', 'karabiner', 5.1, 0.25, { name: 'Kantenschutz Sicherung', fixed: true }),
      N('l1', 'person', tp.x, -7, { name: 'Retter mit Patient', role: 'both', mass: 200 }),
      N('o1', 'obstacle', -12, 0, { name: 'Gelände', art: 'Fels / Gelände', w: 17, h: 10 }),
      N('o2', 'obstacle', 10, 0, { name: 'Gelände', art: 'Fels / Gelände', w: 6, h: 10 }),
      N('n1', 'note', -14, 15, { name: 'Hauptseil vom Festpunkt unter dem Korb senkrecht in den Schacht, Sicherung vom Festpunkt am Drehkranz über die Schachtkante.' })
    ]), [
      S('s0', tp.id, 'd1', { kind: 'sling', name: 'Anschlagschlinge', mbs: 22 }),
      S('s1', 'd1', 'l1', { name: 'Hauptseil', mbs: 22 }),
      S('s1b', 'd1', 'k1', { name: 'Hauptseil (auslaufend)', mbs: 22 }),
      S('s1c', 'k1', 'b1', { name: 'Hauptseil (Bremsseil)', mbs: 22 }),
      S('s3', tn.id, 'd2', { kind: 'sling', name: 'Anschlagschlinge', mbs: 22, slack: true }),
      S('s4', 'd2', 'e2', { name: 'Sicherungsseil', mbs: 22, slack: true, color: 'b' }),
      S('s5', 'e2', 'l1', { name: 'Sicherungsseil', mbs: 22, slack: true, color: 'b' }),
      S('s4b', 'd2', 'b2', { name: 'Sicherungsseil (auslaufend)', mbs: 22, slack: true, color: 'b' })
    ], 'Drehleiter als Hochpunkt über einem Schacht (Steigung 65°, 16 m ausgefahren). Festpunkt unter dem Korbboden (Magirus RC400: 400 kg), Festpunkt am untersten Leiterteil (4000 kg). Steigung, Länge und Lastöse in den Eigenschaften der Drehleiter einstellen. Zulässige Lasten nach Herstellerdatenblatt – maßgeblich sind Bedienungsanleitung und Lastdiagramm des Fahrzeugs. Werte sind Beispiele.'); },
    'Drehleiter – Top-Rope-Sicherung mit Abfahrgerät': () => { const L = DL('dl', 0, 0, { model: 'rosenbauer', eye: 'tip650', ang: 57, len: 30, dir: 1, basket: false, name: 'Drehleiter Rosenbauer' }), tp = L[1], tn = L[2], r = v => Math.round(v * 100) / 100; return base('Drehleiter Top-Rope', L.concat([
      N('d1', 'device', 5.99, 0.78, { name: 'Petzl Maestro S', model: 'maestroS', fixed: false, ratio: 20, mode: 'auto', mbs: 36, hasPulley: true }),
      N('p1', 'pulley', r(tp.x - 0.06), r(tp.y - 0.19), { name: 'Umlenkrolle Leiterspitze', mbs: 30 }),
      N('k1', 'karabiner', r(tn.x + 0.94), r(tn.y + 0.18), { name: 'Umlenkkarabiner Drehkranz', mbs: 22 }),
      N('a1', 'anchor', 7.4, -0.2, { name: 'Anschlag Abfahrgerät' }),
      N('b1', 'brake', 4.79, -0.42, { name: 'Bremshand' }),
      N('l1', 'person', r(tp.x - 0.04), 7.98, { name: 'Retter', role: 'rescuer', mass: 100, nlo: [43, 26] }),
      N('o1', 'obstacle', 11.4, 6.6, { name: 'Gebäude', art: 'Gebäude', w: 14.6, h: 6.4 }),
      N('n1', 'note', 25, 20.4, { nw: 227, nh: 102, name: 'Top Rope Sicherung mit Abfahrgerät. Die Lasten werden so dargestellt, als sei der Retter bereits in das System gefallen.' }),
      N('n2', 'note', 21.2, 28.2, { name: 'Bandfalldämpfer an der oberen Umlenkung lediglich zur Materialschonung der DLK' })
    ]), [
      S('s0', tn.id, 'k1', { kind: 'sling', name: 'Schlinge', mbs: 22 }),
      S('s1', 'd1', 'k1', { name: 'Hauptseil', mbs: 22, dia: 11 }),
      S('s2', 'k1', 'p1', { name: 'Hauptseil', mbs: 22, dia: 11 }),
      S('s3', 'p1', 'l1', { name: 'Hauptseil', mbs: 22, dia: 11 }),
      S('s4', 'd1', 'a1', { kind: 'sling', name: 'Schlinge', mbs: 22 }),
      S('s5', tp.id, 'p1', { kind: 'sling', name: 'Petzl ASAP’SORBER 20', mbs: 22, abs: 'asapsorber20' }),
      S('s6', 'b1', 'd1', { name: 'Hauptseil', mbs: 22, dia: 11 })
    ], 'Top-Rope-Sicherung eines Retters über die Leiterspitze einer Rosenbauer-Drehleiter; Abfahrgerät (Petzl Maestro S) am Boden, Umlenkung über den Festpunkt am Drehkranz. Lasten so dargestellt, als sei der Retter bereits ins System gefallen.', { phase: 'hold' }); },
    'Drehleiter – Tragenrettung mit Verbindungsmittel (Magirus)': () => { const L = DL('dl', 0, 0, { model: 'magirus', eye: 'top', ang: 55, len: 14, dir: 1, name: 'Drehleiter Magirus' }), tp = L[1], r = v => Math.round(v * 100) / 100; return base('Drehleiter – Tragenrettung mit Verbindungsmittel (Magirus)', L.concat([
      N('vp', 'ring', tp.x, r(tp.y - 0.3), { name: 'Riggingplatte Verbindungsmittel 6 m', lanyard: 'magVmt6' }),
      N('vk', 'karabiner', tp.x, r(tp.y - 6.3), { name: '2 Karabiner Verbindungsmittel 6 m', lanyard: 'magVmt6', twin: true }),
      N('t', 'person', tp.x, r(tp.y - 7.2), { name: 'Patient in Trage', role: 'patient', mass: 100 }),
      N('o1', 'obstacle', 10, 9, { name: 'Gebäude', art: 'Gebäude', w: 8, h: 9 }),
      N('n1', 'note', 11, 17, { name: 'Trage hängt über die Tragenaufhängung am Verbindungsmittel (6 m) an der Leiterspitze. Rettung durch Bewegen der Leiter; Verbindungsmittel ist in sich redundant (zwei Stränge, zwei Karabiner).' })
    ]), [
      S('a1', tp.id, 'vp', { kind: 'sling', name: 'Adapter Leiterspitze' }),
      S('v1', 'vp', 'vk', { kind: 'sling', name: 'Magirus Verbindungsmittel Tragenrettung – Zwischenstück 6 m', lanyard: 'magVmt6', twin: true }),
      S('v2', 'vk', 't', { kind: 'sling', name: 'Tragenaufhängung' })
    ], 'Drehleiter Magirus ohne Korb, Lastöse am obersten Leiterteil (500 kg), Magirus Verbindungsmittel Tragenrettung 6 m (max. 500 kg, EN 795 Typ B). Länge des Verbindungsmittels in den Eigenschaften der Verbindung zwischen 3 und 6 m wechseln. Werte sind Beispiele.'); },
    'Teleskopmastbühne – Ablassen aus dem Korb in einen Schacht': () => { const L = DL('tm', 0, 0, { model: 'brontoRLX', eye: 'loop500', ang: 45, len: 14, jib: 0, dir: 1, name: 'Teleskopmast Bronto Skylift' }), tp = L[1], tn = L[2], r = v => Math.round(v * 100) / 100; return base('Teleskopmastbühne – Ablassen aus dem Korb in einen Schacht', L.concat([
      N('d1', 'device', tp.x, r(tp.y - 0.8), { name: 'Abseilgerät CMC Clutch (11 mm)', model: 'clutch', fixed: false, ratio: 20, mode: 'auto' }),
      N('k1', 'karabiner', r(tp.x + 0.7), r(tp.y - 0.4), { name: 'Umlenkkarabiner Bremsseil', fixed: true }),
      N('b1', 'brake', r(tp.x + 1.1), r(tp.y - 1.6), { name: 'Bremshand' }),
      N('d2', 'device', r(tn.x + 0.6), r(tn.y - 0.9), { name: 'Sicherungsgerät CMC Clutch (11 mm)', model: 'clutch', fixed: false, mode: 'locked' }),
      N('b2', 'brake', r(tn.x + 0.3), r(tn.y - 1.8), { name: 'Bremshand Sicherung' }),
      N('e2', 'karabiner', 11.1, 0.25, { name: 'Kantenschutz Sicherung', fixed: true }),
      N('l1', 'person', tp.x, -7, { name: 'Retter mit Patient', role: 'both', mass: 200 }),
      N('o1', 'obstacle', -12, 0, { name: 'Gelände', art: 'Fels / Gelände', w: 23, h: 10 }),
      N('o2', 'obstacle', 16, 0, { name: 'Gelände', art: 'Fels / Gelände', w: 6, h: 10 }),
      N('n1', 'note', -11, 13, { name: 'Hauptseil vom Festpunkt unter dem Korb senkrecht in den Schacht, Sicherung vom Festpunkt am Hauptausleger über die Schachtkante.' })
    ]), [
      S('s0', tp.id, 'd1', { kind: 'sling', name: 'Anschlagschlinge', mbs: 22 }),
      S('s1', 'd1', 'l1', { name: 'Hauptseil', mbs: 22 }),
      S('s1b', 'd1', 'k1', { name: 'Hauptseil (auslaufend)', mbs: 22 }),
      S('s1c', 'k1', 'b1', { name: 'Hauptseil (Bremsseil)', mbs: 22 }),
      S('s3', tn.id, 'd2', { kind: 'sling', name: 'Anschlagschlinge', mbs: 22, slack: true }),
      S('s4', 'd2', 'e2', { name: 'Sicherungsseil', mbs: 22, slack: true, color: 'b' }),
      S('s5', 'e2', 'l1', { name: 'Sicherungsseil', mbs: 22, slack: true, color: 'b' }),
      S('s4b', 'd2', 'b2', { name: 'Sicherungsseil (auslaufend)', mbs: 22, slack: true, color: 'b' })
    ], 'Teleskopmastbühne (Bronto Skylift F-RLX) über einem Schacht: Mastneigung 45°, Mast 14 m, Korbarm waagerecht. Festpunkt unter dem Korb (Lastöse, F51RLX: 500 kg) und am Hauptausleger (Hubeinrichtung 2000 kg laut Datenblatt F32RLX/F40RLX). Mastneigung, Mastlänge und Korbarm in den Eigenschaften einstellen. Werte vom eigenen Fahrzeug übernehmen – Werte sind Beispiele.'); },
    'EGS – Dreibock: Person aus einem Schacht ablassen/retten': () => { const P = EG('p1', 0, 0, { cfg: 'tripod', spread: 2.5, dir: -1, name: 'EGS Dreibock (3 × Vertikalstiel 3 m)' }), f = POD ? POD.geom(P).legs[0].foot : [-1.44, -3.1], fx = Math.round((P.x + f[0]) * 100) / 100; return base('EGS – Dreibock: Person aus einem Schacht ablassen/retten', [
      P,
      N('u1', 'pulley', fx, 0.15, { name: 'Umlenkrolle am Fuß des Einzelbeins', fixed: true, mbs: 30 }),
      N('d1', 'device', -5, 0.5, { name: 'Abseil-/Rettungsgerät (am Fahrzeug angeschlagen)', fixed: true, mode: 'auto' }),
      N('b1', 'brake', -6, 0.6, { name: 'Bremshand' }),
      N('l1', 'person', 0, -6, { name: 'Retter', role: 'rescuer', mass: 100 }),
      N('o1', 'obstacle', -12, 0, { name: 'Gelände', art: 'Fels / Gelände', w: 11.4, h: 9 }),
      N('o2', 'obstacle', 0.6, 0, { name: 'Gelände', art: 'Fels / Gelände', w: 8, h: 9 }),
      N('n1', 'note', -11, 6, { name: 'Seil vom Gerät über eine Rolle am Fuß des Einzelbeins zum Kopf und senkrecht in den Schacht – die Kraft bleibt im Fußdreieck.' })
    ], [
      S('s1', 'd1', 'u1', { name: 'Arbeitsseil', mbs: 22 }),
      S('s1b', 'u1', 'p1', { name: 'Arbeitsseil', mbs: 22 }),
      S('s2', 'p1', 'l1', { name: 'Arbeitsseil', mbs: 22 }),
      S('s3', 'd1', 'b1', { name: 'Arbeitsseil (Bremsseite)', mbs: 22 })
    ], EZ + 'Dreibock im senkrechten Zug bis 3 kN. Werte sind Beispiele.'); },
    'EGS – Mastkran: Ablassen über eine Kante': () => { const P = EG('p1', 0, 0, { cfg: 'aframe', spread: 2.0, tilt: 15, dir: 1, name: 'EGS Mastkran (2 × Vertikalstiel 3 m, abgespannt)' }), f = POD ? POD.geom(P).legs[0].foot : [-0.8, -3.1], fx = Math.round((P.x + f[0]) * 100) / 100; return base('EGS – Mastkran: Ablassen über eine Kante', [
      P,
      N('u1', 'pulley', r2(fx - 0.15), 0.15, { name: 'Umlenkrolle am Mastfuß', fixed: true, mbs: 30 }),
      N('a2', 'anchor', -9, 0.2, { name: 'Erdanker Abspannung' }),
      N('d1', 'device', -5, 0.5, { name: 'Abseil-/Rettungsgerät (am Fahrzeug angeschlagen)', fixed: true, mode: 'auto' }),
      N('b1', 'brake', -6, 0.6, { name: 'Bremshand' }),
      N('l1', 'person', 0, -7, { name: 'Retter', role: 'rescuer', mass: 100 }),
      N('o1', 'obstacle', -12, 0, { name: 'Gelände', art: 'Fels / Gelände', w: 11.7, h: 10 }),
      N('n1', 'note', -11, 6.5, { name: 'Mastkran zur Last geneigt (Ausladung ca. 1/5–1/3 der Höhe), Seil über eine Rolle am Mastfuß, nach hinten am Erdanker abgespannt.' })
    ], [
      S('s1', 'd1', 'u1', { name: 'Arbeitsseil', mbs: 22 }),
      S('s1b', 'u1', 'p1', { name: 'Arbeitsseil', mbs: 22 }),
      S('s2', 'p1', 'l1', { name: 'Arbeitsseil', mbs: 22 }),
      S('s3', 'd1', 'b1', { name: 'Arbeitsseil (Bremsseite)', mbs: 22 }),
      S('g1', 'p1', 'a2', { name: 'Abspannung', guy: true, mbs: 22, color: 'b' })
    ], EZ + 'Mastkran aus zwei Beinen mit Dreibockkopfteil und Einsteckring, nach hinten abgespannt; bis 3 kN. Werte sind Beispiele.'); },
    'EGS – Anschlagrahmen: Abseilen aus einem Fenster': () => base('EGS – Anschlagrahmen: Abseilen aus einem Fenster', [
      N('a1', 'anchor', -1.6, 6.2, { name: 'EGS Anschlagrahmen', egsWll: 3, note: 'zwischen Boden und Decke eingeklemmt (Raumhöhe 2,10–2,70 m, Öffnung max. 1,70 m)' }),
      N('d1', 'device', -0.9, 6.13, { name: 'Abseil-/Rettungsgerät (z. B. Rollgliss)', fixed: false, mode: 'auto' }),
      N('b1', 'brake', -1.3, 6.17, { name: 'Bremshand' }),
      N('e1', 'karabiner', 0.15, 6.05, { name: 'Kantenschutz Fensterbrüstung', fixed: true }),
      N('l1', 'person', 0.15, 0.5, { name: 'Retter mit Patient', role: 'both', mass: 200 }),
      N('o1', 'obstacle', -8, 6, { name: 'Gebäude', art: 'Gebäude', w: 8, h: 6 }),
      N('n1', 'note', -8, 10, { name: 'Anschlagrahmen vor dem Fenster zwischen Boden und Decke eingeklemmt, Gerät mit Karabiner an einer Lochscheibe.' })
    ], [
      S('s0', 'a1', 'd1', { kind: 'sling', name: 'Anschlag an der Lochscheibe', mbs: 22 }),
      S('s1', 'd1', 'e1', { name: 'Arbeitsseil', mbs: 22 }),
      S('s2', 'e1', 'l1', { name: 'Arbeitsseil', mbs: 22 }),
      S('s3', 'd1', 'b1', { name: 'Arbeitsseil (Bremsseite)', mbs: 22 })
    ], EZ + 'Etagengleicher Anschlagpunkt bis 3 kN. Werte sind Beispiele.'),
    'Leer': () => base('Neues Szenario', [], [])
  };
  // Ordner für die Vorlagenauswahl (nicht genannte Vorlagen landen in „Weitere“)
  const FOLDERS = [
    { name: 'Grundlagen', items: ['Ablassen über Kante mit Sicherung', 'Flaschenzug 3:1 (Z-System) über Kante', 'Y-Verankerung (Lastverteilung)', 'Seilbahn mit Durchhang', 'Seilzugang mit Auffanggerät', 'Schwerlasttrage – Ablassen mit Hängegeschirr'] },
    { name: 'AGBF-Grundvarianten (2019)', match: /^AGBF / },
    { name: 'Geräte und Zugsysteme', items: ['Maschinelle Zugeinrichtung über Kante (ActSafe RCX)', 'Flaschenzug-Set (Petzl JAG SYSTEM) – Person anheben'] },
    { name: 'Hochpunkte (Arizona Vortex)', match: /^Arizona Vortex/ },
    { name: 'Hubrettungsfahrzeuge', match: /^(Drehleiter|Teleskopmastbühne)/ },
    { name: 'THW Einsatzgerüstsystem (EGS)', match: /^EGS / }
  ];
  Object.defineProperty(T, 'folders', { value: FOLDERS, enumerable: false });
  if (typeof module !== 'undefined' && module.exports) module.exports = T; else root.SRHT_TEMPLATES = T;
})(this);
