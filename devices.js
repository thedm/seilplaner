/* Gerätekatalog Abseil-/Sicherungsgeräte – Herstellerangaben (Stand der Recherche: 11/2026).
   Werte ersetzen nicht die Gebrauchsanleitung des konkreten Geräts; Angaben können je nach
   Version, Seil und Norm abweichen. */
(function (root) {
  'use strict';
  const D = [
    { id: 'ids', name: 'Petzl I’D S', maker: 'Petzl',
      rope: [10, 11.5], wll1: 150, wll: 250, mbs: null, weight: 600,
      autoLock: true, antiPanic: true, pulley: false, eff: null,
      norms: 'siehe Gebrauchsanleitung',
      notes: 'Rettung bis 250 kg, bis 272 kg mit 11-mm-Seil nach NFPA (General Use). Einpersonenlast je nach Version 140–150 kg. Zusätzliche Bremse (Karabiner) je nach Last und Seil-Ø möglich.',
      src: 'https://www.petzl.com/INT/en/Professional/Descenders/I-D-S' },
    { id: 'megawatt', name: 'Edelrid Megawatt', maker: 'Edelrid',
      rope: [8.9, 11.8], wll1: 150, wll: 230, mbs: null, weight: 495,
      autoLock: true, antiPanic: true, pulley: false, eff: null, redirectAbove: 120,
      norms: 'EN 12841-C, EN 341-2A, EN 15151-1/8, ANSI/ASSE Z359.4',
      notes: 'Bis 120 kg Normalbetrieb, 121–150 kg und Rettung bis 230 kg nur mit Umlenkung des Bremsseils. Seil-Ø je nach Last und Norm eingeschränkt (z. B. 10,0–11,5 mm im Rettungseinsatz).',
      src: 'https://edelrid.com/eu-en/professional/descenders-shop/megawatt' },
    { id: 'maestroS', name: 'Petzl Maestro S', maker: 'Petzl',
      rope: [10.5, 11.5], wll1: null, wll: 250, mbs: 36, weight: 1100,
      autoLock: true, antiPanic: false, pulley: true, eff: 0.86,
      norms: 'EN 12841 Typ C, EN 341, NFPA 2500 (G/T), ANSI Z359.9',
      notes: 'Integrierte Rolle mit Rücklaufsperre (Wirkungsgrad 86 %): Wechsel Ablassen ↔ Aufziehen ohne Lastübergabe. Bis 272 kg mit 11-mm-NFPA-Seil, mit 10-mm-Seil bis 150 kg. Bruchlast 18 kN × 2.',
      src: 'https://www.petzl.com/INT/en/Professional/Descenders/MAESTRO-S' },
    { id: 'maestroL', name: 'Petzl Maestro L', maker: 'Petzl',
      rope: [12.5, 13], wll1: null, wll: 280, mbs: 36, weight: 1100,
      autoLock: true, antiPanic: false, pulley: true, eff: 0.81,
      norms: 'EN 12841 Typ C, EN 341, NFPA 2500 General Use',
      notes: 'Variante für 12,5–13-mm-Seile, integrierte Rolle (Wirkungsgrad 81 %). Bruchlast 18 kN × 2.',
      src: 'https://www.petzl.com/INT/en/Professional/Descenders/MAESTRO-L' },
    { id: 'clutch', name: 'CMC Clutch (11 mm)', maker: 'CMC / Harken',
      rope: [10.5, 11], wll1: null, wll: 272, mbs: 40, weight: 836,
      autoLock: true, antiPanic: true, pulley: true, eff: null,
      norms: 'NFPA 1983 (G), ANSI Z359.4, EN 12841/C, EN 341/2A, EN 15151-1/8',
      notes: 'Integrierte Rolle: Ablassen und Aufziehen ohne Lastübergabe. Rolle MBS 40 kN, unterer Anschlagpunkt (Becket) 22 kN. Nach EN 341 230 kg (10,5 mm) bzw. 240 kg (11 mm Patron); ANSI Z359.4 60–141 kg nur 11 mm. Variante für 12,5–13 mm erhältlich.',
      src: 'https://www.cmcpro.com/clutch' },
    { id: 'sparrow', name: 'CT Sparrow 200R', maker: 'Climbing Technology',
      rope: [10.5, 11], wll1: null, wll: 210, mbs: null, weight: 529,
      autoLock: true, antiPanic: true, pulley: false, eff: null,
      norms: 'EN 12841:2006-C, EN 341:2011-2A',
      notes: 'Arbeitslast 210 kg (EN 12841-C), für zwei Personen 200 kg. EN 341 nur mit den freigegebenen 11-mm-Seilen (z. B. Patron 11, Tec Static Pro 11).',
      src: 'https://www.skylotec.com/eu_en/SPARROW-200R/A-060' },
    { id: 'sirius', name: 'Skylotec Sirius', maker: 'Skylotec',
      rope: [9, 12], wll1: 141, wll: 282, mbs: 15, weight: 510,
      autoLock: true, antiPanic: true, pulley: false, eff: null,
      norms: 'EN 341:2011/2A, EN 12841 C, EN 15151-1, NFPA 2500, ANSI/ASSP Z359.9',
      notes: 'Zwei Personen bis 282 kg laut aktueller Herstellerseite (ältere Datenblätter: 250 kg). Mindestbruchkraft 15 kN. Seil-Ø bis 12,5 mm je nach Seiltyp.',
      src: 'https://www.skylotec.com/eu_en/sirius-a-050.html' }
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = D; else root.SRHT_DEVICES = D;
})(this);
