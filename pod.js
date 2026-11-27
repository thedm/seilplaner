/* SRHT Seilplaner – Hochpunkte / Multipods (Arizona Vortex)
   Geometrie aus den Einzelteilen, Statik am Kopf (Beine als Druckstäbe, Abspannungen als Zugglieder),
   Herstellerfreigaben und Stückliste. Ebene Seitenansicht x/y, z = quer zur Zeichenebene.
   Beinlängen sind Modellwerte (Bolzen Kopf bis Aufstandspunkt), abgeglichen mit den Höhenangaben des Herstellers. */
(function (root) {
  'use strict';
  const VORTEX = {
    id: 'azv', name: 'Arizona Vortex', maker: 'CMC / Rock Exotica',
    src: 'https://www.cmcpro.com/wp-content/uploads/wd/user_manuals/727300_AZ_Vortex_Manual.pdf',
    parts: [
      { id: 'afh', name: 'A-Frame-Kopf (A-Frame Head / VXAF)', kit: 1, note: '2,3 kg; verbindet zwei Beine im optimalen Winkel, Kopfrolle 38 mm, Anschlagpunkte links/rechts und mittig' },
      { id: 'gph', name: 'Gin-Pole-Kopf (Gin Pole Head / VXGH)', kit: 1, note: '1,0 kg; gelenkig (drittes Bein frei positionierbar), radiale Anschlagpunkte für Abspannungen' },
      { id: 'wheel', name: 'Kopfrolle (Head Set Pulley Wheel, 38 mm)', kit: 1, note: 'am A-Frame-Kopf über einen Kopfbolzen' },
      { id: 'inner', name: 'Innenbein (Inner/Upper Leg, 98 cm)', kit: 3, note: '2,1 kg, Ø 5 cm, Lochraster 15 cm – verbindet Köpfe, Füße und Außenbeine' },
      { id: 'outer', name: 'Außenbein (Outer/Lower Leg, 105 cm)', kit: 7, note: '2,5 kg, Ø 6 cm, Kupplung an einem Ende' },
      { id: 'flat', name: 'Fuß flach (Flat/Omni Foot)', kit: 3, note: '1,3 kg, kardanisch, Gummiauflage – Beton, Industrie' },
      { id: 'raptor', name: 'Fuß Raptor (Claw Foot)', kit: 3, note: '0,47 kg, Spitzen – Fels, Gelände' },
      { id: 'hpin', name: 'Kopfbolzen ½″ (142 kN)', kit: 4 },
      { id: 'lpin', name: 'Bein-/Fußbolzen ⅜″ (80 kN)', kit: 17 },
      { id: 'hobble', name: 'Hobble-Gurt (Fußsicherung)', kit: 3 }
    ],
    // Hersteller-Freigaben (MBS am Anschlagpunkt des Kopfes, WLL = MBS/4)
    ratings: 'Dreibein gleichschenklig: 36 kN bis 2 Außen- + 1 Innenbein (5 Löcher sichtbar, 241 cm), 22 kN bis 3 + 1 (320 cm). A-Frame: 36 kN bis 2 + 1 (4 Löcher, 241 cm), 22 kN bis 3 + 1 (3 Löcher, 305 cm). Gin Pole: 22 kN bis 1 + 1 (4 Löcher, 185 cm). Easel: A-Frame-Teil max. 2 + 1, Easel-Bein max. 3 + 1 (NFPA G, 36 kN). EN 795:2012 Typ B und CEN/TS 16415 (max. 2 Personen) nur Dreibein gleichschenklig.'
  };
  const CFG = {
    tripod: { name: 'Dreibein (gleichschenklig)', heads: ['afh', 'gph'], legs: 3, def: { aOut: 2, aHoles: 5, spread: 2.6, tilt: 0 } },
    easel: { name: 'Easel-Dreibein (A-Frame + Easel-Bein)', heads: ['afh', 'gph'], legs: 3, def: { aOut: 2, aHoles: 4, eOut: 3, eHoles: 3, spread: 1.8, tilt: 0 } },
    aframe: { name: 'A-Frame / Zweibein (über die Kante geneigt)', heads: ['afh'], legs: 2, def: { aOut: 2, aHoles: 4, spread: 1.8, tilt: 15 } },
    sidea: { name: 'Seitliches A-Frame (Zweibein in der Zeichenebene)', heads: ['afh'], legs: 2, def: { aOut: 2, aHoles: 4, spread: 2.4, tilt: 0 } },
    gin: { name: 'Gin Pole / Einbein (Single Pole)', heads: ['gph'], legs: 1, def: { aOut: 1, aHoles: 4, tilt: 0 } }
  };
  const LEG0 = 0.27, OUTER = 0.95, HOLE = 0.15;
  const legLen = (nOut, holes) => LEG0 + OUTER * (+nOut || 0) + HOLE * (+holes || 0);
  const deg = a => a * Math.PI / 180;
  const num = (v, d) => (v === undefined || v === null || v === '' || isNaN(+v)) ? d : +v;
  const DEF = { cfg: 'tripod', dir: 1, aOut: 2, aHoles: 5, eOut: 3, eHoles: 3, spread: 2.6, tilt: 0, foot: 'flat', hobble: true, sideGuys: true };
  const par = n => { const c = CFG[n.cfg] ? n.cfg : 'tripod', D = Object.assign({}, DEF, CFG[c].def, { cfg: c }), o = {}; for (const k in D) o[k] = n[k] === undefined || n[k] === '' ? D[k] : n[k]; o.cfg = c; o.dir = +o.dir < 0 ? -1 : 1; return o; };

  // Geometrie: Füße relativ zum Kopf (x vorn = dir, y nach oben, z quer)
  function geom(n) {
    const p = par(n), s = p.dir, La = legLen(p.aOut, p.aHoles), Le = legLen(p.eOut, p.eHoles), cfg = CFG[p.cfg] ? p.cfg : 'tripod';
    const g = { cfg, p, La, Le, legs: [], err: null, planar: cfg === 'aframe' || cfg === 'sidea' || cfg === 'gin' };
    const leg = (name, foot, L) => g.legs.push({ name, foot, L });
    if (cfg === 'tripod') {
      const d = Math.max(0.3, num(p.spread, 2.6)), r = d / Math.sqrt(3);
      if (La <= r + 0.05) { g.err = 'Beine zu kurz für den Fußabstand'; return g; }
      const h = Math.sqrt(La * La - r * r); g.h = h; g.span = d;
      leg('Einzelbein', [s * r, -h, 0], La); leg('Bein links', [-s * r / 2, -h, d / 2], La); leg('Bein rechts', [-s * r / 2, -h, -d / 2], La);
    } else if (cfg === 'easel' || cfg === 'aframe') {
      const da = Math.max(0.3, num(p.spread, 1.8)), b = deg(Math.max(-60, Math.min(60, num(p.tilt, 0))));
      if (La <= da / 2 + 0.05) { g.err = 'Beine zu kurz für die Spreizung'; return g; }
      const Pa = Math.sqrt(La * La - da * da / 4), h = Pa * Math.cos(b), fx = -s * Pa * Math.sin(b); g.h = h; g.Pa = Pa; g.span = da;
      leg('A-Frame-Bein links', [fx, -h, da / 2], La); leg('A-Frame-Bein rechts', [fx, -h, -da / 2], La);
      if (cfg === 'easel') {
        if (Le <= h + 0.05) { g.err = 'Easel-Bein zu kurz für die Kopfhöhe'; return g; }
        leg('Easel-Bein', [-s * Math.sqrt(Le * Le - h * h), -h, 0], Le);
      }
    } else if (cfg === 'sidea') {
      const d = Math.max(0.3, num(p.spread, 2.4));
      if (La <= d / 2 + 0.05) { g.err = 'Beine zu kurz für die Spreizung'; return g; }
      const h = Math.sqrt(La * La - d * d / 4); g.h = h; g.span = d;
      leg('Bein vorn', [s * d / 2, -h, 0], La); leg('Bein hinten', [-s * d / 2, -h, 0], La);
    } else { // gin
      const b = deg(Math.max(-60, Math.min(60, num(p.tilt, 0)))), h = La * Math.cos(b); g.h = h;
      leg('Mast', [-s * La * Math.sin(b), -h, 0], La);
    }
    for (const l of g.legs) l.u = l.foot.map(c => -c / l.L); // Einheitsvektor Fuß → Kopf
    return g;
  }

  // NNLS (Lawson–Hanson) für kleine Systeme: min |A x − b|, x ≥ 0
  function nnls(A, b) {
    const m = A.length, n = A[0].length, x = new Array(n).fill(0), P = new Set();
    const resid = () => b.map((bi, i) => bi - A[i].reduce((s, a, j) => s + a * x[j], 0));
    const lsqP = idx => { // kleinste Quadrate auf Spalten idx (Normalgleichungen)
      const k = idx.length, N = Array.from({ length: k }, () => new Array(k + 1).fill(0));
      for (let r = 0; r < k; r++) { for (let c = 0; c < k; c++) for (let i = 0; i < m; i++) N[r][c] += A[i][idx[r]] * A[i][idx[c]]; for (let i = 0; i < m; i++) N[r][k] += A[i][idx[r]] * b[i]; N[r][r] += 1e-12; }
      for (let c = 0; c < k; c++) { let p = c; for (let r = c + 1; r < k; r++) if (Math.abs(N[r][c]) > Math.abs(N[p][c])) p = r; [N[c], N[p]] = [N[p], N[c]]; for (let r = 0; r < k; r++) if (r !== c) { const f = N[r][c] / (N[c][c] || 1e-30); for (let j = c; j <= k; j++) N[r][j] -= f * N[c][j]; } }
      return N.map((r, i) => r[k] / (r[i] || 1e-30));
    };
    for (let it = 0; it < 60; it++) {
      const r = resid(), w = Array.from({ length: n }, (_, j) => A.reduce((s, row, i) => s + row[j] * r[i], 0));
      let t = -1, best = 1e-9; for (let j = 0; j < n; j++) if (!P.has(j) && w[j] > best) { best = w[j]; t = j; }
      if (t < 0) break;
      P.add(t);
      for (let inner = 0; inner < 30; inner++) {
        const idx = [...P], z = lsqP(idx);
        if (z.every(v => v > 1e-12)) { idx.forEach((j, i) => x[j] = z[i]); break; }
        let alpha = 1; idx.forEach((j, i) => { if (z[i] <= 1e-12) alpha = Math.min(alpha, x[j] / (x[j] - z[i] || 1e-30)); });
        idx.forEach((j, i) => { x[j] += alpha * (z[i] - x[j]); if (x[j] <= 1e-10) { x[j] = 0; P.delete(j); } });
      }
    }
    return x;
  }

  // Statik am Kopf. R = Kraft der Seile auf den Kopf [Rx, Ry] (N); guys = [{id, d:[dx,dy]}] Richtung Kopf → Abspannpunkt
  function statics(n, R, guys) {
    const g = geom(n), out = { g, legs: [], guys: new Map(), ok: true, msgs: [] };
    if (g.err) { out.ok = false; out.msgs.push({ lvl: 'err', msg: g.err + ' – Aufbau nicht möglich.' }); return out; }
    const Rv = [R[0], R[1], 0], Rm = Math.hypot(R[0], R[1]);
    const gu = guys.map(x => { const l = Math.hypot(x.d[0], x.d[1]) || 1; return { id: x.id, u: [x.d[0] / l, x.d[1] / l, 0] }; });
    let cols;
    if (g.cfg === 'aframe') cols = [{ k: 'pair', u: (() => { const v = [g.legs[0].u[0], g.legs[0].u[1], 0], l = Math.hypot(v[0], v[1]); return [v[0] / l, v[1] / l, 0]; })() }];
    else cols = g.legs.map((l, i) => ({ k: i, u: l.u }));
    const dims = g.planar ? 2 : 3, b = Rv.slice(0, dims).map(v => -v);
    const build = list => Array.from({ length: dims }, (_, i) => list.map(c => c.u[i]));
    // zuerst nur die Beine; Abspannungen tragen erst, wenn die Beine allein nicht reichen
    let x = nnls(build(cols), b), all = cols, res = b.map((bi, i) => bi - cols.reduce((s, c, j) => s + c.u[i] * x[j], 0));
    if (Rm > 50 && Math.hypot(...res) > Math.max(5, Rm * 0.01) && gu.length) {
      all = cols.concat(gu.map(q => ({ k: 'guy', id: q.id, u: q.u })));
      x = nnls(build(all), b); res = b.map((bi, i) => bi - all.reduce((s, c, j) => s + c.u[i] * x[j], 0));
    }
    const rest = Math.hypot(...res);
    all.forEach((c, j) => {
      if (c.k === 'guy') out.guys.set(c.id, x[j]);
      else if (c.k === 'pair') { const f = x[j] * g.legs[0].L / (2 * g.Pa); out.legs = g.legs.map(l => ({ name: l.name, C: f, L: l.L })); }
      else out.legs[c.k] = { name: g.legs[c.k].name, C: x[j], L: g.legs[c.k].L };
    });
    for (const q of gu) if (!out.guys.has(q.id)) out.guys.set(q.id, 0);
    out.rest = rest; out.R = Rm;
    if (Rm > 50 && rest > Math.max(5, Rm * 0.01)) { // < 50 N: praktisch unbelastet
      out.ok = false;
      const why = g.cfg === 'gin' || g.cfg === 'aframe' ? 'Kraftrichtung liegt nicht in der Mastachse – Abspannung zur Gegenseite fehlt oder ist zu flach'
        : g.cfg === 'sidea' ? 'Kraftrichtung liegt außerhalb der beiden Beine – das A-Frame kippt in der Ebene'
        : 'Kraftrichtung liegt außerhalb der Aufstandsfläche – ein Bein hebt ab';
      out.msgs.push({ lvl: 'err', kind: 'tip', msg: `kippt: ${why}. Füße versetzen, Neigung ändern oder abspannen.` });
    }
    // Fußschub (Rutschgefahr) und Abspannwinkel
    out.legs.forEach((l, i) => { const f = g.legs[i].foot, hz = Math.hypot(f[0], f[2]) / l.L, vt = Math.abs(f[1]) / l.L; l.H = l.C * hz; l.V = l.C * vt; });
    if (!['gin', 'aframe'].includes(g.cfg) && !par(n).hobble && out.legs.some(l => l.V > 1 && l.H / l.V > 0.35)) out.msgs.push({ lvl: 'warn', msg: 'Füße können wegrutschen (Schub > 35 % der Aufstandskraft) – Füße mit Hobble-Gurten sichern.' });
    if (g.cfg === 'gin' || g.cfg === 'aframe') {
      const ax = g.legs[0].u.map(c => -c), axl = Math.hypot(ax[0], ax[1]); // Kopf → Fuß (in der Ebene)
      const ang = v => Math.acos(Math.max(-1, Math.min(1, (v[0] * ax[0] + v[1] * ax[1]) / (Math.hypot(v[0], v[1]) * axl || 1)))) * 180 / Math.PI;
      const aR = Rm > 1 ? ang(Rv) : 0;
      for (const q of gu) { const a = ang(q.u); if (a < 30) out.msgs.push({ lvl: 'warn', guy: q.id, msg: `Abspannung zu steil am Mast (${a.toFixed(0)}° < 30°) – Abspannpunkt weiter entfernt wählen.` }); else if (Rm > 1 && a < aR) out.msgs.push({ lvl: 'warn', guy: q.id, msg: `Abspannwinkel (${a.toFixed(0)}°) kleiner als der Winkel der Seilkraft zum Mast (${aR.toFixed(0)}°).` }); }
    }
    if ((g.cfg === 'gin' || g.cfg === 'sidea') && !par(n).sideGuys) out.msgs.push({ lvl: 'err', kind: 'tip', msg: g.cfg === 'gin' ? 'Gin Pole ohne seitliche Abspannung – mind. drei Abspannungen (ideal 120° versetzt) erforderlich.' : 'Seitliches A-Frame ohne Abspannung zu beiden Seiten – kippt quer zur Zeichenebene.' });
    if (g.cfg === 'gin' && gu.length + (par(n).sideGuys ? 2 : 0) < 3) out.msgs.push({ lvl: 'warn', msg: 'Gin Pole: mindestens drei Abspannungen vorsehen (ideal 120° versetzt).' });
    if (out.msgs.some(m => m.kind === 'tip')) out.ok = false;
    return out;
  }

  function rating(n) {
    const p = par(n), cfg = CFG[p.cfg] ? p.cfg : 'tripod', La = legLen(p.aOut, p.aHoles), Le = legLen(p.eOut, p.eHoles), e = 1e-6;
    if (+p.aOut > 3 || (cfg === 'easel' && +p.eOut > 3)) return { mbs: null, err: 'mehr als drei Außenbeine je Bein sind nicht zulässig (max. 3 Außen- + 1 Innenbein)' };
    if (cfg === 'tripod') return La <= legLen(2, 5) + e ? { mbs: 36, cert: 'NFPA 2500 G, EN 795:2012 Typ B, CEN/TS 16415 (max. 2 Personen)' } : { mbs: 22, cert: 'Herstellerangabe für 3 Außen- + 1 Innenbein' };
    if (cfg === 'easel') return La <= legLen(2, 5) + e && Le <= legLen(3, 5) + e ? { mbs: 36, cert: 'NFPA 2500 G (Easel A-Frame)' } : { mbs: null, err: 'Easel: A-Frame-Teil max. 2 + 1, Easel-Bein max. 3 + 1 Beinteile' };
    if (cfg === 'aframe' || cfg === 'sidea') {
      const note = cfg === 'sidea' ? ' – Werte des A-Frame übernommen' : '';
      return La <= legLen(2, 4) + e ? { mbs: 36, cert: 'NFPA 2500 G (A-Frame)' + note } : La <= legLen(3, 3) + e ? { mbs: 22, cert: 'Herstellerangabe für 3 Außen- + 1 Innenbein' + note } : { mbs: null, err: 'keine Herstellerangabe für diese Beinlänge' };
    }
    return La <= legLen(1, 4) + e ? { mbs: 22, cert: 'Herstellerangabe Gin Pole (1 Außen- + 1 Innenbein)' } : { mbs: null, err: 'keine Herstellerangabe für einen längeren Gin Pole' };
  }

  function parts(n) {
    const p = par(n), cfg = CFG[p.cfg] ? p.cfg : 'tripod', c = CFG[cfg], out = [];
    const legs = cfg === 'easel' ? [[+p.aOut, 2], [+p.eOut, 1]] : [[+p.aOut, c.legs]];
    const outer = legs.reduce((s, [o, k]) => s + o * k, 0), inner = c.legs;
    const pins = legs.reduce((s, [o, k]) => s + (o + 2) * k, 0);
    for (const h of c.heads) out.push([h, 1]);
    if (cfg === 'tripod' || cfg === 'easel') out.push(['hpin', 2]);
    out.push(['inner', inner], ['outer', outer], [p.foot === 'raptor' ? 'raptor' : 'flat', c.legs], ['lpin', pins]);
    if (p.hobble && (cfg === 'tripod' || cfg === 'easel')) out.push(['hobble', 3]);
    return out.map(([id, k]) => { const P = VORTEX.parts.find(x => x.id === id); return { id, name: P.name, n: k, kit: P.kit, extra: Math.max(0, k - P.kit) }; });
  }

  const api = { VORTEX, CFG, DEF, legLen, geom, statics, rating, parts, par };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SRHT_POD = api;
})(typeof self !== 'undefined' ? self : this);
