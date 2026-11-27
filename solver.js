/* SRHT Seilplaner – Statik-Löser und Rechner
   Modell: ebene Seitenansicht, y nach oben, Längen in m, Massen in kg, Kräfte in N.
   Seile/Schlingen sind reine Zugglieder. Rollen und Karabiner-Umlenkungen sind ideal
   (gleiche Seilkraft auf beiden Seiten, keine Reibung). */
(function (root) {
  'use strict';
  const TYPES = {
    anchor:    { name: 'Anschlagpunkt', fixed: true,  mbs: null },
    pulley:    { name: 'Umlenkrolle',   fixed: false, mbs: 30 },
    karabiner: { name: 'Karabiner',     fixed: false, mbs: 22 },
    grab:      { name: 'Seilklemme',    fixed: false, mbs: null },
    arrester:  { name: 'Auffanggerät',  fixed: false, mbs: null },
    device:    { name: 'Abseil-/Sicherungsgerät', fixed: true, mbs: null },
    ring:      { name: 'Lastverteiler', fixed: false, mbs: 36 },
    load:      { name: 'Last',          fixed: false, mbs: null, mass: 200 },
    person:    { name: 'Person',        fixed: false, mbs: null, mass: 100 },
    haul:      { name: 'Zugmannschaft', fixed: true,  mbs: null },
    brake:     { name: 'Bremshand / Seilreserve', fixed: true, mbs: null },
    note:      { name: 'Notiz',         fixed: false, mbs: null },
    hazard:    { name: 'Gefahr',        fixed: false, mbs: null },
    obstacle:  { name: 'Hindernis',     fixed: false, mbs: null }
  };
  const NONMECH = new Set(['note', 'hazard', 'obstacle']);
  const isMass = t => t === 'load' || t === 'person';
  const isRedirect = t => t === 'pulley' || t === 'karabiner';
  const isFixed = n => n.type === 'anchor' || n.type === 'haul' || n.type === 'brake' || !!n.fixed;
  const label = n => (n.name && n.name.trim()) || (TYPES[n.type] ? TYPES[n.type].name : n.type);

  function rref(M, tol) {
    const A = M.map(r => r.slice());
    const rows = A.length, cols = rows ? A[0].length : 0, piv = [];
    let r = 0;
    for (let c = 0; c < cols && r < rows; c++) {
      let best = r;
      for (let i = r + 1; i < rows; i++) if (Math.abs(A[i][c]) > Math.abs(A[best][c])) best = i;
      if (Math.abs(A[best][c]) < tol) continue;
      [A[r], A[best]] = [A[best], A[r]];
      const p = A[r][c];
      for (let j = 0; j < cols; j++) A[r][j] /= p;
      for (let i = 0; i < rows; i++) if (i !== r && A[i][c] !== 0) {
        const f = A[i][c];
        for (let j = 0; j < cols; j++) A[i][j] -= f * A[r][j];
      }
      piv.push(c); r++;
    }
    return { A, piv };
  }

  function lsq(A, b, m) {
    // (AᵀA + λI) x = Aᵀb  – mit sehr kleinem λ: Minimalnorm-Lösung bei Unbestimmtheit
    const N = Array.from({ length: m }, () => new Array(m).fill(0));
    const y = new Array(m).fill(0);
    let tr = 0;
    for (let k = 0; k < A.length; k++) {
      const r = A[k];
      for (let i = 0; i < m; i++) {
        if (!r[i]) continue;
        y[i] += r[i] * b[k];
        for (let j = 0; j < m; j++) N[i][j] += r[i] * r[j];
      }
    }
    for (let i = 0; i < m; i++) tr += N[i][i];
    const lam = 1e-12 * (tr / Math.max(m, 1) || 1);
    for (let i = 0; i < m; i++) N[i][i] += lam;
    // Cholesky-freie Gauß-Elimination
    const M = N.map((r, i) => r.concat([y[i]]));
    for (let c = 0; c < m; c++) {
      let best = c;
      for (let i = c + 1; i < m; i++) if (Math.abs(M[i][c]) > Math.abs(M[best][c])) best = i;
      [M[c], M[best]] = [M[best], M[c]];
      const p = M[c][c] || 1e-30;
      for (let i = c + 1; i < m; i++) {
        const f = M[i][c] / p;
        if (f) for (let j = c; j <= m; j++) M[i][j] -= f * M[c][j];
      }
    }
    const x = new Array(m).fill(0);
    for (let i = m - 1; i >= 0; i--) {
      let s = M[i][m];
      for (let j = i + 1; j < m; j++) s -= M[i][j] * x[j];
      x[i] = s / (M[i][i] || 1e-30);
    }
    return x;
  }

  // Wirksame Betriebsart eines Geräts: 'auto' folgt dem Szenario-Modus
  const effModeOf = (n, phase) => n.motor ? 'locked' : n.tackle ? (phase === 'hold' ? 'locked' : '') : n.mode === 'auto' ? (phase === 'hold' ? 'locked' : phase === 'raise' ? (n.hasPulley ? 'haul' : 'pcd') : '') : (n.mode || '');
  function solve(sc) {
    const st = sc.settings || {};
    const g = +st.g || 9.81, fac = +st.factor || 1;
    // Ausfallsimulation: ausgefallene Elemente fehlen; sobald etwas ausgefallen ist, tragen auch Sicherungsstränge mit
    const anyFail = (sc.nodes || []).some(n => n.failed && !NONMECH.has(n.type)) || (sc.segments || []).some(s => s.failed);
    const nodes = (sc.nodes || []).filter(n => !NONMECH.has(n.type) && !n.failed);
    const byId = new Map(nodes.map(n => [n.id, n]));
    const segs = (sc.segments || []).filter(s => !s.failed && byId.has(s.a) && byId.has(s.b) && s.a !== s.b).map(s => anyFail && s.slack ? Object.assign({}, s, { slack: false }) : s);
    const warnings = [];
    const ropesAt = id => segs.filter(s => (s.a === id || s.b === id) && s.kind !== 'sling');
    const other = (s, id) => byId.get(s.a === id ? s.b : s.a);
    // Abseil-/Sicherungsgeräte: einlaufendes (Last) und auslaufendes Seil (Bremsseite) bestimmen
    // Szenario-Modus: hold = Halten, lower = Ablassen, raise = Aufziehen
    const phase = st.phase || 'lower';
    const effMode = n => effModeOf(n, phase);
    const zero = new Set(), devLinks = [], devInfo = new Map();
    if (phase === 'hold') for (const n of nodes) if (n.type === 'haul') for (const x of segs) if (x.a === n.id || x.b === n.id) zero.add(x.id);
    for (const n of nodes) {
      if (n.type !== 'device') continue;
      const mode = effMode(n);
      if (mode === 'pcd') { for (const x of ropesAt(n.id)) zero.add(x.id); warnings.push({ lvl: 'info', node: n.id, msg: `${label(n)} dient beim Aufziehen als Rücklaufsperre – die Last muss vom Zugsystem getragen werden.` }); }
      const ropes = ropesAt(n.id);
      if (ropes.length > 2) { warnings.push({ lvl: 'warn', node: n.id, msg: `${label(n)}: mehr als zwei Seilstränge am Gerät – nur Einlauf und Auslauf zeichnen, Anschläge als „Schlinge“.` }); continue; }
      // Seil über Umlenkungen bis zum Ende verfolgen (z. B. Bremsseil über Umlenkkarabiner zur Bremshand)
      const chainEnd = (sg, from) => { let cur = sg, at = from; for (let k = 0; k < 50; k++) { const o = other(cur, at); if (!isRedirect(o.type)) return o; const nx = ropesAt(o.id).filter(x => x !== cur); if (nx.length !== 1) return o; at = o.id; cur = nx[0]; } return other(cur, at); };
      let out = ropes.find(s => s.id === n.outSeg) || ropes.find(s => chainEnd(s, n.id).type === 'brake') || ropes.find(s => chainEnd(s, n.id).type === 'haul');
      if (ropes.length === 1 && out) { warnings.push({ lvl: 'warn', node: n.id, msg: `${label(n)}: einlaufendes Seil (Lastseite) fehlt.` }); continue; }
      if (ropes.length === 1) { warnings.push({ lvl: 'info', node: n.id, msg: `${label(n)}: auslaufendes Seil (Bremsseite) nicht gezeichnet – Bremshandkraft bleibt unberücksichtigt.` }); continue; }
      if (ropes.length < 2) continue;
      if (!out) { warnings.push({ lvl: 'warn', node: n.id, msg: `${label(n)}: Welches Seil ist das auslaufende (Bremsseite)? In den Eigenschaften festlegen oder an „Bremshand“ anschließen.` }); continue; }
      const inn = ropes.find(s => s !== out);
      const o1 = other(out, n.id);
      devInfo.set(n.id, { mode, in: inn.id, out: out.id, redirected: isRedirect(o1.type), onAnchor: !segs.some(x => (x.a === n.id || x.b === n.id) && x.kind === 'sling' && isMass(other(x, n.id).type)) });
      if (inn.slack || out.slack) { if (!inn.slack) zero.add(out.id); continue; }
      if (mode === 'pcd') continue;
      if (mode === 'locked') zero.add(out.id);
      else devLinks.push([inn.id, out.id, mode === 'haul' ? 1 : n.tackle ? Math.max(1, phase === 'raise' ? +n.maReal || +n.ma || 4 : +n.ma || 4) : Math.max(1, +n.ratio || 20)]);
    }
    const live = segs.filter(s => !s.slack);
    // Seil läuft über eine Umlenkung, deren zweiter Strang fehlt (gerissen/ausgefallen): es rutscht durch und trägt nicht.
    // Ausnahme: Rolle mit Rücklaufsperre klemmt das Seil (im Modus Halten oder nach einem Ausfall).
    const origRopes = id => (sc.segments || []).filter(x => x.kind !== 'sling' && (x.a === id || x.b === id)).length;
    for (const n of nodes) {
      if (!isRedirect(n.type) || (n.type === 'pulley' && n.pcd && (phase === 'hold' || anyFail))) continue;
      const cur = ropesAt(n.id);
      if (cur.length === 1 && origRopes(n.id) >= 2) {
        zero.add(cur[0].id);
        warnings.push({ lvl: 'warn', node: n.id, msg: `${label(n)}: Seil hat nur noch einen Strang – es rutscht über die Umlenkung durch und trägt nicht.` });
      }
    }
    // Gewichtetes Union-Find: T(seg) = w · T(Wurzel). Umlenkung: gleiche Kraft, Gerät: T_ein = k · T_aus
    const par = new Map(live.map(s => [s.id, [s.id, 1]]));
    const find = x => { const [p, w] = par.get(x); if (p === x) return [x, 1]; const [r, wr] = find(p); par.set(x, [r, w * wr]); return [r, w * wr]; };
    const union = (a, b, k, n) => { // T_a = k · T_b
      if (!par.has(a) || !par.has(b)) return;
      const [ra, wa] = find(a), [rb, wb] = find(b);
      if (ra === rb) { if (Math.abs(wa - k * wb) > 1e-6 * Math.max(wa, k * wb)) warnings.push({ lvl: 'warn', node: n.id, msg: `${label(n)}: Seil läuft im Kreis – Kräfte widersprüchlich.` }); return; }
      par.set(ra, [rb, k * wb / wa]);
    };
    for (const n of nodes) {
      if (!isRedirect(n.type)) continue;
      if ((phase === 'hold' || anyFail) && n.type === 'pulley' && n.pcd) continue; // Rücklaufsperre hält (auch nach einem Ausfall): Stränge getrennt
      const ropes = ropesAt(n.id);
      if (ropes.length < 2) continue;
      if (ropes.length > 2) { warnings.push({ lvl: 'warn', node: n.id, msg: `${label(n)}: mehr als zwei Seilstränge – Umlenkung wird nicht als durchlaufendes Seil gerechnet. Anschläge als „Schlinge“ markieren.` }); continue; }
      const [s1, s2] = ropes;
      if (s1.slack || s2.slack) {
        if (s1.slack !== s2.slack) warnings.push({ lvl: 'warn', node: n.id, msg: `${label(n)}: ein Strang ist als unbelastet markiert, der andere nicht.` });
        continue;
      }
      union(s1.id, s2.id, 1, n);
    }
    for (const [a, b, k] of devLinks) union(a, b, k, byId.get(segs.find(s => s.id === a).a) || nodes[0]);
    // Die Bremshand hält nur über ein funktionierendes Gerät – sonst wäre sie ein falscher Festpunkt
    const okRoots = new Set([...devInfo.values()].filter(d => par.has(d.out)).map(d => find(d.out)[0]));
    for (const x of live) { const ends = [byId.get(x.a), byId.get(x.b)]; if (ends.some(e => e.type === 'brake') && !okRoots.has(find(x.id)[0])) zero.add(x.id); }
    // erzwungene Nullkräfte wirken auf das ganze durchlaufende Seil
    const zeroRoots = new Set([...zero].filter(z => par.has(z)).map(z => find(z)[0]));
    const active = live.filter(s => !zeroRoots.has(find(s.id)[0]));
    for (const s of live) if (!active.includes(s)) zero.add(s.id);
    const groups = [...new Set(active.map(s => find(s.id)[0]))];
    const gIdx = new Map(groups.map((g, i) => [g, i]));
    const idx = new Map(active.map(s => [s.id, gIdx.get(find(s.id)[0])]));
    const wt = new Map(active.map(s => [s.id, find(s.id)[1]]));
    const Tof = (T, id) => wt.get(id) * T[idx.get(id)];
    const m = groups.length;
    const ext = n => isMass(n.type) ? [0, -(+n.mass || 0) * g * fac] : [0, 0];
    const dirFrom = (s, from) => {
      const a = byId.get(from), o = byId.get(s.a === from ? s.b : s.a);
      const dx = o.x - a.x, dy = o.y - a.y, L = Math.hypot(dx, dy);
      return L < 1e-6 ? null : [dx / L, dy / L];
    };
    const incident = id => active.filter(s => s.a === id || s.b === id);
    let W = 0;
    for (const n of nodes) if (isMass(n.type)) W += (+n.mass || 0) * g * fac;

    const rows = [], rhs = [], rowNode = [];
    for (const n of nodes) {
      if (isFixed(n)) continue;
      const inc = incident(n.id), e = ext(n);
      if (!inc.length) {
        if (e[1]) warnings.push({ lvl: 'err', kind: 'drop', node: n.id, msg: `${label(n)} hängt an keinem tragenden Seil.` });
        continue;
      }
      const rx = new Array(m).fill(0), ry = new Array(m).fill(0);
      for (const s of inc) {
        const d = dirFrom(s, n.id);
        if (!d) { warnings.push({ lvl: 'err', seg: s.id, msg: `Verbindung an ${label(n)} hat die Länge 0 – Elemente auseinanderziehen.` }); continue; }
        rx[idx.get(s.id)] += d[0] * wt.get(s.id); ry[idx.get(s.id)] += d[1] * wt.get(s.id);
      }
      rows.push(rx, ry); rhs.push(-e[0], -e[1]); rowNode.push(n.id, n.id);
    }
    const nForce = rows.length;
    for (const s of active) {
      const fa = isFixed(byId.get(s.a)), fb = isFixed(byId.get(s.b));
      const grpFree = fa && fb && active.some(x => idx.get(x.id) === idx.get(s.id) && (!isFixed(byId.get(x.a)) || !isFixed(byId.get(x.b))));
      if (fa && fb && !grpFree) warnings.push({ lvl: 'info', seg: s.id, msg: `${s.name || 'Verbindung'} liegt zwischen zwei festen Punkten – Kraft nicht berechenbar. Gerät/Rolle als „beweglich“ markieren, damit die Kraft zum Anschlag weitergeleitet wird.` });
    }

    const T = m ? lsq(rows, rhs, m) : [];
    // Bestimmtheit
    const undeterminedG = new Set();
    if (m && rows.length) {
      const scaled = rows.map(r => { const k = Math.max(...r.map(Math.abs)) || 1; return r.map(v => v / k); });
      const { A, piv } = rref(scaled, 1e-7);
      for (let c = 0; c < m; c++) if (!piv.includes(c)) {
        undeterminedG.add(c);
        A.forEach((r, i) => { if (i < piv.length && Math.abs(r[c]) > 1e-7) undeterminedG.add(piv[i]); });
      }
    } else for (let c = 0; c < m; c++) undeterminedG.add(c);
    const undetermined = new Set(active.filter(s => undeterminedG.has(idx.get(s.id))).map(s => s.id));
    // Gleichgewicht je Knoten
    const imbalance = new Map();
    for (let k = 0; k < nForce; k += 2) {
      const id = rowNode[k];
      let fx = -rhs[k], fy = -rhs[k + 1];
      for (let j = 0; j < m; j++) { fx += rows[k][j] * T[j]; fy += rows[k + 1][j] * T[j]; }
      const n = byId.get(id);
      let scale = Math.abs(ext(n)[1]);
      for (const s of incident(id)) scale = Math.max(scale, Math.abs(Tof(T, s.id)));
      const rel = Math.hypot(fx, fy) / Math.max(scale, 0.05 * W, 1);
      imbalance.set(id, rel);
      if (rel > 0.2) warnings.push({ lvl: 'err', kind: 'drop', node: id, msg: `${label(n)} ist so nicht im Gleichgewicht (würde pendeln/verrutschen). Lage oder Verbindungen prüfen.` });
      else if (rel > 0.05) warnings.push({ lvl: 'warn', node: id, msg: `${label(n)}: Geometrie nur näherungsweise im Gleichgewicht (${Math.round(rel * 100)} %).` });
    }
    const tension = new Map();
    for (const s of segs) tension.set(s.id, s.slack || zero.has(s.id) ? 0 : Tof(T, s.id));
    for (const s of active) {
      const t = tension.get(s.id);
      if (t < -Math.max(1, W * 0.01)) warnings.push({ lvl: 'err', seg: s.id, msg: `${s.name || (s.kind === 'sling' ? 'Schlinge' : 'Seil')} müsste Druck aufnehmen – System so nicht möglich.` });
    }
    const undetN = undetermined.size;
    if (undetN) warnings.push({ lvl: 'info', msg: `Statisch unbestimmt: Kräfte in ${undetermined.size} Strängen hängen von Dehnung/Einstellung ab – gleichmäßige Verteilung angenommen.` });

    const reaction = new Map(), nodeLoad = new Map();
    for (const n of nodes) {
      let rx = 0, ry = 0, sum = 0;
      for (const s of incident(n.id)) {
        const d = dirFrom(s, n.id), t = tension.get(s.id);
        if (!d) continue;
        rx += d[0] * t; ry += d[1] * t; sum += Math.abs(t);
      }
      if (isFixed(n)) { reaction.set(n.id, [rx, ry]); nodeLoad.set(n.id, Math.hypot(rx, ry)); }
      else if (n.type === 'grab' && incident(n.id).some(x => x.kind === 'sling')) {
        // Seilklemme: Kraft am Anschlagloch = Resultierende der angeschlagenen Schlingen
        let gx = 0, gy = 0;
        for (const x of incident(n.id)) { if (x.kind !== 'sling') continue; const d = dirFrom(x, n.id); if (d) { gx += d[0] * tension.get(x.id); gy += d[1] * tension.get(x.id); } }
        nodeLoad.set(n.id, Math.hypot(gx, gy));
      }
      else nodeLoad.set(n.id, (sum + Math.abs(ext(n)[1])) / 2);
    }
    let brake = 0;
    for (const n of nodes) if (n.type === 'brake') brake += nodeLoad.get(n.id) || 0;
    let haul = 0;
    for (const n of nodes) if (n.type === 'haul') haul += nodeLoad.get(n.id) || 0;
    const MA = haul > 1e-6 && W > 0 ? W / haul : null;
    // Gehalten? Lastpfad-Prüfung: ein Seilende ist gehalten, wenn alle anderen Enden desselben durchlaufenden Seils gehalten sind
    const heldSet = new Set(nodes.filter(isFixed).map(n => n.id));
    const grpEnds = new Map();
    for (const x of active) {
      const r = find(x.id)[0]; if (!grpEnds.has(r)) grpEnds.set(r, new Map());
      const m = grpEnds.get(r); for (const id of [x.a, x.b]) m.set(id, (m.get(id) || 0) + 1);
    }
    const grps = [...grpEnds.values()].map(m => ({ all: [...m.keys()], ends: [...m].filter(([, c]) => c % 2 === 1).map(([id]) => id) }));
    for (let changed = true; changed;) {
      changed = false;
      for (const g of grps) {
        for (const e of g.ends) if (!heldSet.has(e) && g.ends.every(o => o === e || heldSet.has(o))) { heldSet.add(e); changed = true; }
        // Seil an allen Enden gehalten: auch Rollen/Klemmen im Verlauf hängen sicher daran
        if (g.ends.length && g.ends.every(o => heldSet.has(o))) for (const id of g.all) if (!heldSet.has(id)) { heldSet.add(id); changed = true; }
      }
    }
    const massNodes = nodes.filter(n => isMass(n.type));
    const held = W > 0 && massNodes.every(n => heldSet.has(n.id));
    if (anyFail) for (const w of warnings) if (w.kind === 'drop' && w.msg.includes('Gleichgewicht')) { w.lvl = 'warn'; w.msg = w.msg.replace('ist so nicht im Gleichgewicht (würde pendeln/verrutschen). Lage oder Verbindungen prüfen.', 'ist nach dem Ausfall nicht in Ruhelage – pendelt bzw. verlagert sich.'); }
    if (anyFail && !held) for (const n of massNodes) if (!heldSet.has(n.id)) warnings.push({ lvl: 'err', node: n.id, msg: `${label(n)}: kein tragender Lastpfad mehr zu einem Festpunkt – Absturz.` });
    return { anyFail, held, phase, tension, zero, devInfo, brake, undetermined, reaction, nodeLoad, imbalance, warnings, W, haul, MA, ok: !warnings.some(w => w.lvl === 'err') };
  }

  /* ---------- Schnellrechner ---------- */
  const calc = {
    // einfacher Flaschenzug n:1, η je Umlenkung (Stränge laufen nacheinander über Rollen)
    simpleMA: (n, eta) => { let s = 0; for (let k = 0; k < n; k++) s += Math.pow(eta, k); return s; },
    systems: {
      '1:1': { th: 1, parts: [1] },
      '2:1': { th: 2, parts: [2] },
      '3:1 (Z)': { th: 3, parts: [3] },
      '4:1 (2:1 auf 2:1)': { th: 4, parts: [2, 2] },
      '5:1 (einfach)': { th: 5, parts: [5] },
      '6:1 (2:1 auf 3:1)': { th: 6, parts: [3, 2] },
      '9:1 (3:1 auf 3:1)': { th: 9, parts: [3, 3] }
    },
    realMA(sys, eta, haulRedirect) {
      const d = calc.systems[sys];
      let ma = d.parts.reduce((p, n) => p * calc.simpleMA(n, eta), 1);
      if (haulRedirect) ma *= eta;
      return ma;
    },
    // Resultierende an einer Umlenkung; theta = Winkel zwischen den Strängen (0° = parallel, 180° = gerade)
    redirect: (T, thetaDeg) => 2 * T * Math.cos((thetaDeg * Math.PI / 180) / 2),
    // Y-Verankerung, Öffnungswinkel alpha zwischen den Schenkeln
    yLeg: (F, alphaDeg) => F / (2 * Math.cos((alphaDeg * Math.PI / 180) / 2)),
    // Seilbahn mit Punktlast in Feldmitte: Spannweite L, Durchhang f
    tyrolean: (Wn, L, f) => { const phi = Math.atan2(2 * f, L); return { T: Wn / (2 * Math.sin(phi)), angle: phi * 180 / Math.PI }; }
  };

  const api = { TYPES, NONMECH, isMass, effModeOf, solve, calc, label, isFixed, isRedirect };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SRHT = api;
})(this);
