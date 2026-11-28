/* SRHT Seilplaner – Hubrettungsfahrzeuge als Sonderobjekt: Drehleiter (DLK) und Teleskopmastbühne (TMB)
   Seitenansicht: Fahrzeug steht auf dem Boden (Knoten = Bodenpunkt unter dem Drehkranz).
   Drehleiter: Leiterpark dreht um den Lagerpunkt am Drehkranz; Festpunkte an der Leiterspitze bzw. unter dem Korb
   und am untersten Leiterteil (Drehkranz).
   Teleskopmastbühne: Teleskopmast (Hauptausleger) mit Korbarm, der Korb bleibt waagerecht; Festpunkte unter dem Korb
   und am Ende des Grundauslegers (Hubeinrichtung).
   Zulässige Lasten nach Herstellerangaben – maßgeblich sind Bedienungsanleitung, Typenschild und Lastdiagramm. */
(function (root) {
  'use strict';
  const SRC_MAG = 'https://www.magirusgroup.com/de/fileadmin/resources/download/datenblaetter/Datasheet_M39L_DE_2017-08.pdf';
  const SRC_RB = 'https://emobility.rosenbauer.com/de/download/3360/15442';
  const SRC_BR = 'https://bramston.associates/wp-content/uploads/2020/11/Bronto_Skylift_150dpi.pdf';
  const SRC_TLK = 'https://brontoskylift.com/wp-content/uploads/2021/05/Bronto_Skylift_F32TLK_EN.pdf';
  const SRC_RLX = 'https://www.wendel-arbeitsbuehnen.de/images/mieten/feuerwehr_fahrzeuge/Teleskopmast%20Bronto%20Skylift%20F32RLX.pdf';
  // kind: 'dlk' Drehleiter, 'tmb' Teleskopmastbühne. second: zweiter Festpunkt (Drehkranz bzw. Grundausleger). kg null = eintragen
  const MODELS = {
    magirus: {
      kind: 'dlk', name: 'Magirus Drehleiter (M32L-AS, M39L)', maker: 'Magirus', src: SRC_MAG,
      tip: [
        { k: 'rc300', name: 'Lastöse unter dem Korbboden – Korb RC300', kg: 300, basket: true },
        { k: 'rc400', name: 'Lastöse unter dem Korbboden – Korb RC400 / RC400-C', kg: 400, basket: true },
        { k: 'rc500', name: 'Lastöse unter dem Korbboden – Korb RC500', kg: 500, basket: true },
        { k: 'top', name: 'Lastöse am obersten Leiterteil (Korb abgenommen)', kg: 500, basket: false }
      ],
      second: { side: 'turn', name: 'Lastöse am untersten Leiterteil (Drehkranz)', kg: 4000 },
      note: 'Magirus „Safety Peak“: zusätzlicher Anschlagpunkt an der Leiterspitze nach EN 795 für max. 2 Personen – Absturzsicherung, nicht zum Heben von Lasten. Krankentragenhalterung 200/270 kg.'
    },
    rosenbauer: {
      kind: 'dlk', name: 'Rosenbauer Drehleiter (L32A-XS)', maker: 'Rosenbauer', src: SRC_RB,
      tip: [
        { k: 'tip650', name: 'Lastöse an der Leiterspitze – L32A-XS (bis 650 kg)', kg: 650, basket: null },
        { k: 'tip400', name: 'Lastöse an der Leiterspitze – andere Ausführung (400 kg)', kg: 400, basket: null }
      ],
      second: { side: 'turn', name: 'Lastöse am unteren Leiterteil (Drehkranz)', kg: 4000 },
      note: 'Rettungskorb HR-500 MF: 500 kg bzw. 5 Personen, Krankentragenhalterung 300 kg. Die Hebelast an der Spitze gilt je nach Ausführung – Typenschild/Bedienungsanleitung prüfen.'
    },
    generic: {
      kind: 'dlk', name: 'Drehleiter – eigene Angaben', maker: '', src: '',
      tip: [{ k: 'own', name: 'Lastöse Leiterspitze / unter dem Korb', kg: null, basket: null }],
      second: { side: 'turn', name: 'Lastöse Drehkranz / unteres Leiterteil', kg: null },
      note: 'Zulässige Lasten aus der Bedienungsanleitung des Fahrzeugs eintragen.'
    },
    brontoTLK: {
      kind: 'tmb', name: 'Bronto Skylift F32TLK (Teleskopmast, Hubrettungsbühne 23/12)', maker: 'Bronto Skylift', src: SRC_TLK,
      maxLen: 24, jibLen: 2.5, baseLen: 7.2,
      tip: [{ k: 'loop', name: 'Lastöse unter dem Korb (Option – Wert vom Typenschild)', kg: null, basket: true }],
      second: { side: 'boom', name: 'Hubeinrichtung am Grundausleger (Option – Wert vom Typenschild)', kg: null },
      note: 'Korblast max. 500 kg (wählbar 500/310/130 kg), Arbeitshöhe 32 m, Unterflur 5,7 m, Über-/Hinterfahren 7,8 m. Anschlagpunkte für Auffanggurte im Korb (EN 795) sind PSA-Anschläge, nicht zum Heben. Für die F32TLK nennt das Datenblatt keine Lastöse unter dem Korb – Wert des eigenen Fahrzeugs eintragen.'
    },
    brontoRLX: {
      kind: 'tmb', name: 'Bronto Skylift F-RLX (z. B. F32RLX, F40RLX, F51RLX)', maker: 'Bronto Skylift', src: SRC_BR,
      maxLen: 40, jibLen: 3.0, baseLen: 9.0,
      tip: [{ k: 'loop500', name: 'Lastöse unter dem Korb (F51RLX: 500 kg)', kg: 500, basket: true }],
      second: { side: 'boom', name: 'Hubeinrichtung am Hauptausleger (F32RLX/F40RLX: 2000 kg)', kg: 2000, src: SRC_RLX },
      note: 'Rettungskorb 500 kg mit Arbeitsplattform und Krankentragenhalterung. Die Lastöse unter dem Korb ist eine Ausstattungsoption (F51RLX: 500 kg); Hubeinrichtung 2000 kg laut Fahrzeugdatenblatt F32RLX/F40RLX – Lage und Wert am eigenen Fahrzeug prüfen.'
    },
    brontoRL: {
      kind: 'tmb', name: 'Bronto Skylift F53RL', maker: 'Bronto Skylift', src: SRC_BR,
      maxLen: 42, jibLen: 3.0, baseLen: 10.0,
      tip: [{ k: 'loop400', name: 'Lastöse unter dem Korb (400 kg)', kg: 400, basket: true }],
      second: { side: 'boom', name: 'Lastöse am Grundausleger (Wert vom Typenschild)', kg: null },
      note: 'Korblast 400 kg, Arbeitshöhe 53 m, Reichweite 24,1 m, Unterflur 5,1 m.'
    },
    tmbGeneric: {
      kind: 'tmb', name: 'Teleskopmastbühne – eigene Angaben', maker: '', src: '',
      maxLen: 40, jibLen: 2.5, baseLen: 8.0,
      tip: [{ k: 'own', name: 'Lastöse unter dem Korb', kg: null, basket: true }],
      second: { side: 'boom', name: 'Lastöse / Hubeinrichtung am Grundausleger', kg: null },
      note: 'Zulässige Lasten aus der Bedienungsanleitung des Fahrzeugs eintragen.'
    }
  };
  const DEF = { model: 'magirus', eye: 'rc400', ang: 60, len: 18, dir: 1, basket: true };
  const DEF_TMB = { model: 'brontoTLK', eye: 'loop', ang: 60, len: 16, jib: 0, dir: 1 };
  const PIVOT = { dlk: 3.0, tmb: 2.8 }; // Lagerpunkt über Grund (m, typischer Wert)
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const num = (v, d) => (v === '' || v == null || isNaN(+v)) ? d : +v;
  function par(n) {
    const M = MODELS[n.model] || MODELS.generic, kind = M.kind;
    const eye = M.tip.find(e => e.k === n.eye) || M.tip[0];
    const basket = eye.basket === null ? n.basket !== false : eye.basket;
    const D = kind === 'tmb' ? DEF_TMB : DEF;
    return {
      M, kind, eye, basket,
      ang: clamp(num(n.ang, D.ang), kind === 'tmb' ? -25 : -15, kind === 'tmb' ? 85 : 80),
      len: clamp(num(n.len, D.len), kind === 'tmb' ? (M.baseLen || 7) : 6, kind === 'tmb' ? (M.maxLen || 40) : 42),
      jib: clamp(num(n.jib, 0), -80, 80),
      dir: +n.dir === -1 ? -1 : 1,
      tipKg: eye.kg != null ? eye.kg : (+n.tipKg > 0 ? +n.tipKg : null),
      secKg: M.second.kg != null ? M.second.kg : (+n.turnKg > 0 ? +n.turnKg : null)
    };
  }
  function geom(n) {
    const p = par(n), a = p.ang * Math.PI / 180, d = p.dir, u = [d * Math.cos(a), Math.sin(a)], H = PIVOT[p.kind];
    const pivot = [n.x, n.y + H], end = [pivot[0] + u[0] * p.len, pivot[1] + u[1] * p.len];
    if (p.kind === 'tmb') {
      const M = p.M, j = p.jib * Math.PI / 180, J = M.jibLen || 2.5;
      const jibEnd = [end[0] + d * Math.cos(j) * J, end[1] + Math.sin(j) * J];
      const basket = { x0: jibEnd[0], x1: jibEnd[0] + d * 2.2, y0: jibEnd[1] - 0.55, y1: jibEnd[1] + 0.6 }; // Korb ca. 2,4 × 1,05 × 1,1 m, Boden waagerecht
      const tipPt = [jibEnd[0] + d * 1.1, basket.y0 - 0.3];
      const bl = Math.min(M.baseLen || 8, p.len), boomPt = [pivot[0] + u[0] * bl, pivot[1] + u[1] * bl - 0.45];
      return { p, kind: 'tmb', u, pivot, tip: end, jibEnd, basket, pts: { tip: tipPt, boom: boomPt }, baseLen: bl,
        outreach: Math.abs(tipPt[0] - n.x), height: basket.y0 - n.y, pivotH: H };
    }
    const basket = p.basket ? { x0: end[0], x1: end[0] + d * 1.6, y0: end[1] - 1.2, y1: end[1] } : null;
    const tipPt = basket ? [end[0] + d * 0.8, end[1] - 1.3] : [end[0], end[1] - 0.3];
    const turnPt = [pivot[0] + u[0] * 1.2, pivot[1] + u[1] * 1.2 - 0.35];
    return { p, kind: 'dlk', u, pivot, tip: end, basket, pts: { tip: tipPt, turn: turnPt },
      outreach: p.len * Math.cos(a), height: (basket ? basket.y0 : end[1]) - n.y, pivotH: H };
  }
  const api = { MODELS, DEF, DEF_TMB, par, geom };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SRHT_DLK = api;
})(this);
