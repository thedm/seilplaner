/* Vorlagen – Beispielgeometrien für Übung und Ausbildung (Werte sind Beispiele) */
(function (root) {
  'use strict';
  const N = (id, type, x, y, o = {}) => Object.assign({ id, type, x, y }, o);
  const S = (id, a, b, o = {}) => Object.assign({ id, a, b, kind: 'rope' }, (o.kind || 'rope') === 'rope' ? { dia: 11 } : {}, o);
  const base = (title, nodes, segments, notes = '', o = {}) => ({
    meta: { title, kind: 'Übung', date: '', place: '', lead: '', notes },
    settings: { g: 9.81, factor: 1, sf: 10, grid: 0.5, phase: o.phase || 'lower' },
    nodes, segments
  });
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
      N('n1', 'note', 2.2, -3, { name: 'Arbeitsseil trägt, Sicherungsseil mit Auffanggerät läuft schlaff mit.' })
    ], [
      S('s1', 'a1', 'd', { name: 'Arbeitsseil' }),
      S('s2', 'd', 'b', { name: 'Arbeitsseil (Bremsseite)' }),
      S('s3', 'd', 'p', { kind: 'sling', name: 'Verbindung Gerät–Gurt' }),
      S('s4', 'a2', 'r', { name: 'Sicherungsseil', color: 'b', slack: true }),
      S('s5', 'r', 'p', { kind: 'sling', name: 'Falldämpfer' })
    ], 'Seilzugangstechnik: Abseilgerät am Gurt, mitlaufendes Auffanggerät am zweiten Seil.', { phase: 'lower' }),
    'Leer': () => base('Neues Szenario', [], [])
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T; else root.SRHT_TEMPLATES = T;
})(this);
