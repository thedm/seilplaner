/* Vorlagen – Beispielgeometrien für Übung und Ausbildung (Werte sind Beispiele) */
(function (root) {
  'use strict';
  const N = (id, type, x, y, o = {}) => Object.assign({ id, type, x, y }, o);
  const S = (id, a, b, o = {}) => Object.assign({ id, a, b, kind: 'rope' }, (o.kind || 'rope') === 'rope' ? { dia: 11 } : {}, o);
  const base = (title, nodes, segments, notes = '', o = {}) => ({
    meta: { title, kind: 'Übung', date: '', place: '', lead: '', notes },
    settings: { g: 9.81, factor: 1, sf: 10, grid: 0.2, gridV: 2, phase: o.phase || 'lower' },
    nodes, segments
  });
  const AG = 'Taktische Grundvariante nach AGBF-Empfehlung „Spezielle Rettung aus Höhen und Tiefen“ (3. Aufl. 2019), Anhang 2 – schematische Darstellung, Werte sind Beispiele. ';
  const T = {
    'Ablassen über Kante mit Sicherung': () => base('Ablassen über Kante', [
      N('a1', 'anchor', -8, 1.25, { name: 'Anschlag Hauptseil' }),
      N('a2', 'anchor', -8, 2.6, { name: 'Anschlag Sicherung' }),
      N('d1', 'device', -6.5, 1.0, { name: 'Abseilgerät Petzl I’D S', model: 'ids', fixed: false, ratio: 20, mode: 'auto' }),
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
      S('s1', 'd1', 'e1', { name: 'Hauptseil', mbs: 30 }),
      S('s2', 'e1', 'l1', { name: 'Hauptseil', mbs: 30 }),
      S('s1b', 'd1', 'k1', { name: 'Hauptseil (auslaufend)', mbs: 30 }),
      S('s1c', 'k1', 'b1', { name: 'Hauptseil (Bremsseil)', mbs: 30 }),
      S('s4b', 'd2', 'b2', { name: 'Sicherungsseil (auslaufend)', mbs: 30, slack: true, color: 'b' }),
      S('s3', 'a2', 'd2', { kind: 'sling', name: 'Anschlagschlinge', mbs: 22, slack: true }),
      S('s4', 'd2', 'e2', { name: 'Sicherungsseil', mbs: 30, slack: true, color: 'b' }),
      S('s5', 'e2', 'l1', { name: 'Sicherungsseil', mbs: 30, slack: true, color: 'b' })
    ]),
    'Flaschenzug 3:1 (Z-System) über Kante': () => base('Aufzug 3:1', [
      N('e', 'pulley', 0, 0, { name: 'Kantenrolle', fixed: true }),
      N('l', 'load', 0, -6, { name: 'Last', mass: 200 }),
      N('g', 'grab', -4, -0.1, { name: 'Seilklemme Petzl Rescucender', model: 'rescucender' }),
      N('p2', 'pulley', -5.2, -0.1, { name: 'Lose Rolle' }),
      N('p1', 'pulley', -12, -0.4, { name: 'Rolle + Rücklaufsperre', pcd: true }),
      N('a', 'anchor', -13.2, -0.47, { name: 'Anschlagpunkt' }),
      N('h', 'haul', -10.5, 0.45, { name: 'Zugmannschaft' })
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
      S('s3', 'm', 'l', { name: 'Hauptseil', mbs: 30 })
    ], 'Öffnungswinkel unter 90° halten – darüber steigt die Kraft je Schenkel stark an.', { phase: 'hold' }),
    'Seilbahn mit Durchhang': () => base('Seilbahn', [
      N('a1', 'anchor', -15, 0, { name: 'Anschlag Start' }),
      N('a2', 'anchor', 15, 0, { name: 'Anschlag Ziel' }),
      N('r', 'pulley', 0, -1.5, { name: 'Laufrolle', mbs: 30 }),
      N('l', 'load', 0, -2.6, { name: 'Last', mass: 200 })
    ], [
      S('s1', 'a1', 'r', { name: 'Tragseil', mbs: 30 }),
      S('s2', 'r', 'a2', { name: 'Tragseil', mbs: 30 }),
      S('s3', 'r', 'l', { kind: 'sling', name: 'Gehänge', mbs: 22 })
    ], '10 % Durchhang bei 30 m Spannweite: Die Seilkraft liegt beim Vielfachen der Last.', { phase: 'hold' }),
    'Seilzugang mit Auffanggerät': () => base('Seilzugang', [
      N('a1', 'anchor', 0, 0, { name: 'Anschlag Arbeitsseil' }),
      N('a2', 'anchor', 1.2, 0, { name: 'Anschlag Sicherungsseil' }),
      N('d', 'device', 0, -7.4, { name: 'Abseilgerät Petzl I’D S', model: 'ids', mode: 'auto', ratio: 20 }),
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
      sc.segments.push(S('s1b', 'd1', 'b1', { name: 'Hauptseil (loses Ende)', mbs: 30 }));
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
      N('d', 'device', 0, -7.4, { name: 'Abseilgerät Petzl I’D S (am Gurt)', model: 'ids', mode: 'auto', ratio: 20 }),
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
      N('a', 'anchor', 1.624, 0.476, { name: 'Standplatz (Sicherungspunkt)' }),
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
      N('d', 'device', 0, -7.4, { name: 'Abseilgerät Petzl I’D S (am Retter)', model: 'ids', mode: 'auto', ratio: 20 }),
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
      N('d', 'device', -0.6, 10.2, { name: 'Ablassgerät Petzl I’D S', model: 'ids', mode: 'auto', ratio: 20 }),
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
    'Leer': () => base('Neues Szenario', [], [])
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T; else root.SRHT_TEMPLATES = T;
})(this);
