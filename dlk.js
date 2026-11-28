/* SRHT Seilplaner – Drehleiter (DLK) als Sonderobjekt
   Seitenansicht: Fahrzeug steht auf dem Boden (Knoten = Bodenpunkt unter dem Drehkranz),
   Leiterpark dreht um den Lagerpunkt am Drehkranz. Zwei Festpunkte: Lastöse an der
   Leiterspitze bzw. unter dem Korb und Lastöse am unteren Leiterteil (Drehkranz).
   Zulässige Lasten nach Herstellerdatenblättern – maßgeblich sind Bedienungsanleitung und Lastdiagramm. */
(function (root) {
  'use strict';
  const PIVOT_H = 3.0; // Lagerpunkt Leiterpark über Grund (m, typischer Wert)
  const SRC_MAG = 'https://www.magirusgroup.com/de/fileadmin/resources/download/datenblaetter/Datasheet_M39L_DE_2017-08.pdf';
  const SRC_RB = 'https://emobility.rosenbauer.com/de/download/3360/15442';
  const MODELS = {
    magirus: {
      name: 'Magirus Drehleiter (M32L-AS, M39L)', maker: 'Magirus', src: SRC_MAG,
      tip: [
        { k: 'rc300', name: 'Lastöse unter dem Korbboden – Korb RC300', kg: 300, basket: true },
        { k: 'rc400', name: 'Lastöse unter dem Korbboden – Korb RC400 / RC400-C', kg: 400, basket: true },
        { k: 'rc500', name: 'Lastöse unter dem Korbboden – Korb RC500', kg: 500, basket: true },
        { k: 'top', name: 'Lastöse am obersten Leiterteil (Korb abgenommen)', kg: 500, basket: false }
      ],
      turn: { name: 'Lastöse am untersten Leiterteil (Drehkranz)', kg: 4000 },
      note: 'Magirus „Safety Peak“: zusätzlicher Anschlagpunkt an der Leiterspitze nach EN 795 für max. 2 Personen – Absturzsicherung, nicht zum Heben von Lasten. Krankentragenhalterung 200/270 kg.'
    },
    rosenbauer: {
      name: 'Rosenbauer Drehleiter (L32A-XS)', maker: 'Rosenbauer', src: SRC_RB,
      tip: [
        { k: 'tip650', name: 'Lastöse an der Leiterspitze – L32A-XS (bis 650 kg)', kg: 650, basket: null },
        { k: 'tip400', name: 'Lastöse an der Leiterspitze – andere Ausführung (400 kg)', kg: 400, basket: null }
      ],
      turn: { name: 'Lastöse am unteren Leiterteil (Drehkranz)', kg: 4000 },
      note: 'Rettungskorb HR-500 MF: 500 kg bzw. 5 Personen, Krankentragenhalterung 300 kg. Die Hebelast an der Spitze gilt je nach Ausführung – Typenschild/Bedienungsanleitung prüfen.'
    },
    generic: {
      name: 'Drehleiter – eigene Angaben', maker: '', src: '',
      tip: [{ k: 'own', name: 'Lastöse Leiterspitze / unter dem Korb', kg: null, basket: null }],
      turn: { name: 'Lastöse Drehkranz / unteres Leiterteil', kg: null },
      note: 'Zulässige Lasten aus der Bedienungsanleitung des Fahrzeugs eintragen.'
    }
  };
  const DEF = { model: 'magirus', eye: 'rc400', ang: 60, len: 18, dir: 1, basket: true };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function par(n) {
    const M = MODELS[n.model] || MODELS.generic;
    const eye = M.tip.find(e => e.k === n.eye) || M.tip[0];
    const basket = eye.basket === null ? n.basket !== false : eye.basket;
    const num = (v, d) => (v === '' || v == null || isNaN(+v)) ? d : +v;
    return {
      M, eye, basket,
      ang: clamp(num(n.ang, DEF.ang), -15, 80),
      len: clamp(num(n.len, DEF.len), 6, 42),
      dir: +n.dir === -1 ? -1 : 1,
      tipKg: n.model === 'generic' ? (+n.tipKg > 0 ? +n.tipKg : null) : eye.kg,
      turnKg: n.model === 'generic' ? (+n.turnKg > 0 ? +n.turnKg : null) : M.turn.kg
    };
  }
  function geom(n) {
    const p = par(n), a = p.ang * Math.PI / 180, d = p.dir, u = [d * Math.cos(a), Math.sin(a)];
    const pivot = [n.x, n.y + PIVOT_H], tip = [pivot[0] + u[0] * p.len, pivot[1] + u[1] * p.len];
    const basket = p.basket ? { x0: tip[0], x1: tip[0] + d * 1.6, y0: tip[1] - 1.2, y1: tip[1] } : null;
    const tipPt = basket ? [tip[0] + d * 0.8, tip[1] - 1.3] : [tip[0], tip[1] - 0.3];
    const turnPt = [pivot[0] + u[0] * 1.2, pivot[1] + u[1] * 1.2 - 0.35];
    return { p, u, pivot, tip, basket, tipPt, turnPt, outreach: p.len * Math.cos(a), height: (basket ? basket.y0 : tip[1]) - n.y, pivotH: PIVOT_H };
  }
  const api = { MODELS, DEF, PIVOT_H, par, geom };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SRHT_DLK = api;
})(this);
