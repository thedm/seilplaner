/* Seilplaner – Statik-Löser und Rechner
   Modell: ebene Seitenansicht, y nach oben, Längen in m, Massen in kg, Kräfte in N.
   Seile/Schlingen sind reine Zugglieder. Reibung an Umlenkungen (Rollen, Karabiner, Hochpunkte) über
   Wirkungsgrade: beim Aufziehen steigt die Seilkraft je Umlenkung zur Zugseite hin (T_Zug = T_Last / η),
   beim Ablassen fällt sie zur Geräteseite hin (T_Gerät = η · T_Last), beim Halten gleich (Haftreibung
   unbestimmt, sichere Seite). η gilt für 180° Umschlingung und wird für kleinere Umlenkwinkel nach der
   Seilreibungsformel (Euler-Eytelwein) angepasst: η(θ) = η^(θ/180°). */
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
    end:       { name: 'Seilende (frei)', fixed: false, mbs: null },
    pod:       { name: 'Hochpunkt (Multipod)', fixed: true, mbs: null },
    knot:      { name: 'Knoten', fixed: false, mbs: null },
    litterEnd: { name: 'Anschlagpunkt Trage', fixed: false, mbs: null },
    absorber:  { name: 'Bandfalldämpfer', fixed: false, mbs: null },
    ladder:    { name: 'Drehleiter',    fixed: false, mbs: null },
    ladderPt:  { name: 'Festpunkt Drehleiter', fixed: true, mbs: null },
    note:      { name: 'Notiz',         fixed: false, mbs: null },
    hazard:    { name: 'Gefahr',        fixed: false, mbs: null },
    obstacle:  { name: 'Hindernis',     fixed: false, mbs: null }
  };
  const NONMECH = new Set(['note', 'hazard', 'obstacle', 'ladder']);
  const isMass = t => t === 'load' || t === 'person';
  const isRedirect = t => t === 'pulley' || t === 'karabiner' || t === 'pod';
  // Knoten: Seilverbindung (z. B. Doppelter Spierenstich) läuft wie ein durchgehendes Seil, Schlaufenknoten (Schmetterling) trennt die Seilkräfte wie eine Klemme
  // Wirkungsgrad einer Umlenkung (0..1) bei 180°: eigener Wert > Rollenmodell (Hersteller/Annahme) > Standard
  const EFF_DEF = { karabiner: 0.5, pulley: 0.9, pod: 0.9 };
  const DIRECT_EFF = 0.5; // Annahme: Seil direkt durch ein Gerät ohne Rolle nachziehen (Klemmnocke, Umlenkung im Gerät)
  let PULC = null;
  const pulleyCat = () => PULC || (PULC = root.SRHT_PULLEYS || (typeof require === 'function' ? (() => { try { return require('./devices.js').pulleys || []; } catch (e) { return []; } })() : []));
  const effOf = n => {
    if (+n.reff > 0) return Math.min(1, +n.reff / 100);
    if (n.type === 'pulley' && n.model) { const M = pulleyCat().find(p => p.id === n.model); if (M && M.eff) return M.eff / 100; }
    return EFF_DEF[n.type] || 1;
  };
  // Wirkungsgrad der Rolle in einem Gerät mit Aufziehfunktion (z. B. Maestro): eigener Wert > Katalog > Annahme 85 %
  let DEVC = null;
  const devCat = () => DEVC || (DEVC = root.SRHT_DEVICES || (typeof require === 'function' ? (() => { try { return require('./devices.js'); } catch (e) { return []; } })() : []));
  const devEff = n => {
    if (+n.reff > 0) return Math.min(1, +n.reff / 100);
    const M = n.model && [...devCat()].find(d => d && d.id === n.model); if (M && M.eff) return M.eff > 1 ? M.eff / 100 : M.eff;
    return 0.85;
  };
  const isRedirN = n => !!n && (isRedirect(n.type) || (n.type === 'knot' && n.knot === 'dfish'));
  const isFixed = n => n.type === 'anchor' || n.type === 'pod' || n.type === 'ladderPt' || n.type === 'haul' || n.type === 'brake' || !!n.fixed;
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
  const hasPul = n => !!n.hasPulley || (!!n.model && [...devCat()].some(d => d && d.id === n.model && d.pulley));
  const effModeOf = (n, phase) => n.motor ? 'locked' : n.tackle ? (phase === 'hold' ? 'locked' : '') : n.mode === 'auto' ? (phase === 'hold' ? 'locked' : phase === 'raise' ? (hasPul(n) ? 'haul' : 'pcd') : '') : (n.mode || '');
  // Ausgefallene Umlenkung (Rolle/Karabiner): das Seil bleibt erhalten und läuft direkt zwischen den Nachbarpunkten weiter
  function bridgeFailed(sc) {
    const fr = (sc.nodes || []).filter(n => n.failed && (n.type === 'pulley' || n.type === 'karabiner' || n.type === 'pod'));
    if (!fr.length) return sc;
    const pos = new Map((sc.nodes || []).map(n => [n.id, n]));
    const d = (a, b) => { const p = pos.get(a), q = pos.get(b); return p && q ? Math.hypot(p.x - q.x, p.y - q.y) : 0; };
    let segs = (sc.segments || []).slice();
    for (const n of fr) {
      const rs = segs.filter(s => !s.failed && s.kind !== 'sling' && !s.guy && (s.a === n.id || s.b === n.id));
      if (rs.length !== 2) continue;
      const [s1, s2] = rs, a = s1.a === n.id ? s1.b : s1.a, b = s2.a === n.id ? s2.b : s2.a;
      if (a === b || !pos.has(a) || !pos.has(b)) continue;
      segs = segs.filter(s => s !== s1 && s !== s2);
      segs.push(Object.assign({}, s1, { a, b, bridged: n.id, len: (s1.len || d(s1.a, s1.b)) + (s2.len || d(s2.a, s2.b)), slack: !!(s1.slack || s2.slack) }));
    }
    return Object.assign({}, sc, { segments: segs });
  }
  // Kürzester Seilweg zwischen zwei Punkten um Hindernisse (Rechtecke) herum – über eine oder zwei Ecken
  function wrapLen(A, B, sc) {
    const R = (sc.nodes || []).filter(n => n.type === 'obstacle' && +n.w > 0 && +n.h > 0).map(n => ({ x0: n.x, x1: n.x + +n.w, y0: n.y - +n.h, y1: n.y }));
    const d = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
    const cut = (p, q) => R.some(r => { for (let i = 1; i < 40; i++) { const t = i / 40, x = p.x + (q.x - p.x) * t, y = p.y + (q.y - p.y) * t; if (x > r.x0 + 0.02 && x < r.x1 - 0.02 && y > r.y0 + 0.02 && y < r.y1 - 0.02) return true; } return false; });
    if (!cut(A, B)) return d(A, B);
    const C = R.flatMap(r => [{ x: r.x0, y: r.y0 }, { x: r.x0, y: r.y1 }, { x: r.x1, y: r.y0 }, { x: r.x1, y: r.y1 }]);
    let best = Infinity;
    for (const c of C) if (!cut(A, c) && !cut(c, B)) best = Math.min(best, d(A, c) + d(c, B));
    for (const c of C) for (const e of C) if (c !== e && !cut(A, c) && !cut(c, e) && !cut(e, B)) best = Math.min(best, d(A, c) + d(c, e) + d(e, B));
    return isFinite(best) ? best : d(A, B);
  }
  // Ein frei an einer Schlinge hängendes Gerät schwenkt in Richtung der resultierenden Seilkraft (beim Aufziehen zieht die Bedienseite stärker als die Lastseite).
  // Ist es in der gezeichneten Lage nicht im Gleichgewicht, wird die ausgeschwenkte Lage gesucht und damit gerechnet; die Zeichnung bleibt unverändert.
  function solve(sc) {
    const r = solveSwing(sc);
    try { return settle(sc, r); } catch (e) { return r; }
  }
  /* ---------- Gleichgewichtslage ----------
     Ist die Zeichnung nicht im Gleichgewicht, wird die Ruhelage gesucht: freie Elemente (Lasten, lose Rollen, Klemmen, Geräte)
     verschieben sich, bis die Lage der Massen am tiefsten ist – bei gleichbleibenden Seil- und Schlingenlängen. Je durchlaufendem
     Seil zählt die mit den Kraftverhältnissen (Reibung, Geräte) gewichtete Länge; dadurch ist das Minimum genau das Kräftegleichgewicht
     des Lösers. Seile werden als sehr steife reine Zugfedern abgebildet (Dehnung im mm-Bereich), Minimum mit Newton-Schritten.
     Die Zeichnung bleibt unverändert; r.eq enthält die gefundenen Lagen (id → {x, y}). Ohne sichere Ruhelage: Ergebnis wie gezeichnet. */
  const EQ_TOL = 0.05;
  const maxImb = r => Math.max(0, ...r.imbalance.values());
  function settle(sc, r) {
    if (r.swung) { r.eq = new Map(); for (const [id, m] of r.swung) if (!m.fix) r.eq.set(id, { x: m.x, y: m.y }); }
    if (r.anyFail || !(r.W > 0) || !r.held || !r.sys || maxImb(r) <= EQ_TOL) return r;
    const all = sc.nodes || [], fixIds = new Set(r.swung ? [...r.swung].filter(([, m]) => m.fix).map(([id]) => id) : []);
    const pos0 = new Map(all.map(n => [n.id, n])), segById = new Map((sc.segments || []).map(s => [s.id, s]));
    const dist0 = s => { const a = pos0.get(s.a), b = pos0.get(s.b); return Math.hypot(a.x - b.x, a.y - b.y); };
    // Freiheitsgrade: je freiem Element x, y; Schwerlasttrage als starrer Körper zusätzlich der Winkel
    const dof = new Map(); let nq = 0; const q0 = [], load = [];
    const isFree = n => !NONMECH.has(n.type) && !isFixed(n) && !fixIds.has(n.id) && !n.failed;
    const g = +(sc.settings || {}).g || 9.81, fac = +(sc.settings || {}).factor || 1;
    for (const n of all) {
      if (!isFree(n) || n.type === 'litterEnd') continue;
      const rot = n.type === 'person' && n.role === 'heavy';
      dof.set(n.id, { i: nq, rot: false }); q0.push(n.x, n.y); load.push([nq + 1, isMass(n.type) ? (+n.mass || 0) * g * fac : 0]); nq += 2;
      if (rot) { for (const e of all) if (e.type === 'litterEnd' && e.parent === n.id) dof.set(e.id, { i: nq - 2, rot: true, t: nq, ax: e.x - n.x, ay: e.y - n.y }); q0.push(0); nq++; }
    }
    if (!nq || nq > 160) return r;
    const place = (q, id) => { const d = dof.get(id); if (!d) { const n = pos0.get(id); return [n.x, n.y]; } if (!d.rot) return [q[d.i], q[d.i + 1]]; const c = Math.cos(q[d.t]), s = Math.sin(q[d.t]); return [q[d.i] + c * d.ax - s * d.ay, q[d.i + 1] + s * d.ax + c * d.ay]; };
    // Ableitung der Lage eines Punkts nach den Freiheitsgraden: Liste [Index, dx, dy]
    const jac = (q, id) => { const d = dof.get(id); if (!d) return []; const J = [[d.i, 1, 0], [d.i + 1, 0, 1]]; if (d.rot) { const c = Math.cos(q[d.t]), s = Math.sin(q[d.t]); J.push([d.t, -s * d.ax - c * d.ay, c * d.ax - s * d.ay]); } return J; };
    let sys = r.sys, q = q0.slice(), best = null;
    for (let outer = 0; outer < 12; outer++) {
      const grp = new Map();
      for (const [sid, [root, w]] of sys) { const s = segById.get(sid); if (!s) return r; if (!grp.has(root)) grp.set(root, []); grp.get(root).push([s, w]); }
      const G = [...grp.values()].map(list => { const mx = Math.max(...list.map(x => x[1])); const L = list.map(([s, w]) => [s, w / mx]); return { L, L0: L.reduce((a, [s, w]) => a + w * dist0(s), 0) }; });
      const energy = (q, k) => { let E = 0; for (const [i, F] of load) E += F * q[i]; for (const c of G) { let C = -c.L0; for (const [s, w] of c.L) { const a = place(q, s.a), b = place(q, s.b); C += w * Math.hypot(a[0] - b[0], a[1] - b[1]); } if (C > 0) E += 0.5 * k * C * C; } return E; };
      for (const k of outer ? [r.W * 1000] : [r.W * 10, r.W * 100, r.W * 1000]) {
        let E = energy(q, k), lam = 1e-3 * r.W;
        for (let it = 0; it < 120; it++) {
          const gr = new Array(nq).fill(0), H = Array.from({ length: nq }, () => new Array(nq).fill(0));
          for (const [i, F] of load) gr[i] += F;
          for (const c of G) {
            let C = -c.L0; const gc = new Array(nq).fill(0), parts = [];
            for (const [s, w] of c.L) {
              const a = place(q, s.a), b = place(q, s.b), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); C += w * l; if (l < 1e-9) continue;
              const ux = dx / l, uy = dy / l, J = [...jac(q, s.b), ...jac(q, s.a).map(([i, x, y]) => [i, -x, -y])];
              for (const [i, x, y] of J) gc[i] += w * (x * ux + y * uy);
              parts.push([w / l, -uy, ux, J]);
            }
            if (C <= 0) continue;
            for (let i = 0; i < nq; i++) if (gc[i]) { gr[i] += k * C * gc[i]; for (let j = 0; j < nq; j++) H[i][j] += k * gc[i] * gc[j]; }
            for (const [f, nx, ny, J] of parts) for (const [i, x, y] of J) for (const [j, x2, y2] of J) H[i][j] += k * C * f * (x * nx + y * ny) * (x2 * nx + y2 * ny);
          }
          const gn = Math.max(...gr.map(Math.abs)); if (gn < 1e-5 * r.W) break;
          let ok = false;
          for (let t = 0; t < 14; t++) {
            const M = H.map((row, i) => { const c = row.slice(); c[i] += lam; c.push(-gr[i]); return c; });
            const dq = gauss(M); if (!dq) { lam *= 6; continue; }
            const st = Math.max(...dq.map(Math.abs)), f = st > 0.5 ? 0.5 / st : 1, q2 = q.map((v, i) => v + f * dq[i]), E2 = energy(q2, k);
            if (E2 < E + 1e-12 * Math.abs(E)) { q = q2; ok = E2 < E - 1e-13 * Math.abs(E); E = E2; lam = Math.max(lam / 4, 1e-7 * r.W); break; }
            lam *= 6;
          }
          if (!ok) break;
        }
      }
      if (q.some(v => !isFinite(v))) return r;
      const sc2 = Object.assign({}, sc, { nodes: all.map(n => { if (fixIds.has(n.id)) return Object.assign({}, n, { fixed: true }); if (!dof.has(n.id)) return n; const p = place(q, n.id); return Object.assign({}, n, { x: p[0], y: p[1] }); }) });
      const r2 = solveRaw(sc2), im = maxImb(r2);
      if (!best || im < best.im) best = { r: r2, im, q: q.slice(), sc: sc2 };
      if (im < 0.002) break;
      sys = r2.sys; // Reibung hängt vom Umlenkwinkel ab: mit den neuen Kraftverhältnissen nachrechnen
    }
    if (!best || best.im > 0.02 || !best.r.held || best.r.warnings.some(w => /Druck aufnehmen|Länge 0/.test(w.msg))) return r;
    // Plausibilität: keine aufeinandergezogenen Elemente, nichts in einem Hindernis
    const P2 = new Map(best.sc.nodes.map(n => [n.id, n]));
    for (const sid of best.r.sys.keys()) { const s = segById.get(sid), a = P2.get(s.a), b = P2.get(s.b); if (Math.hypot(a.x - b.x, a.y - b.y) < Math.min(0.08, 0.5 * dist0(s))) return r; }
    const inside = (n, tol) => all.some(o => o.type === 'obstacle' && n.x > o.x + tol && n.x < o.x + (+o.w || 0) - tol && n.y < o.y - tol && n.y > o.y - (+o.h || 0) + tol);
    const eq = new Map(); let mx = 0, who = null;
    for (const n of all) {
      if (!dof.has(n.id)) continue;
      const p = P2.get(n.id), d = Math.hypot(p.x - n.x, p.y - n.y); if (d < 0.02) continue;
      if (inside(p, 0.1) && !inside(n, 0.1)) return r;
      eq.set(n.id, { x: p.x, y: p.y }); if (d > mx) { mx = d; who = n; }
    }
    if (!eq.size) return r;
    const out = best.r;
    for (const w of r.warnings) if (/an den Anschlag gezogen/.test(w.msg)) out.warnings.push(w);
    out.eq = eq; out.eqMove = mx; out.drawnImbalance = r.imbalance; if (fixIds.size) out.swung = r.swung;
    const m = (mx < 1 ? Math.round(mx * 100) + ' cm' : mx.toFixed(1).replace('.', ',') + ' m');
    out.warnings.unshift({ lvl: mx > 2 ? 'err' : mx > 0.5 ? 'warn' : 'info', kind: 'settle', node: who.id, msg: mx > 0.5
      ? `Nicht im Gleichgewicht gezeichnet: ${label(who)} würde beim Belasten um ca. ${m} in die Ruhelage pendeln bzw. rutschen. Kräfte gelten für die Ruhelage (blass eingezeichnet).`
      : `Kräfte für die Ruhelage berechnet (blass eingezeichnet): ${label(who)} verschiebt sich gegenüber der Zeichnung um ca. ${m}.` });
    out.ok = !out.warnings.some(w => w.lvl === 'err');
    return out;
  }
  function gauss(M) { // Gleichungssystem [A|b] mit Pivotsuche; null bei singulärer Matrix
    const n = M.length;
    for (let c = 0; c < n; c++) {
      let b = c; for (let i = c + 1; i < n; i++) if (Math.abs(M[i][c]) > Math.abs(M[b][c])) b = i;
      if (Math.abs(M[b][c]) < 1e-12) return null; [M[c], M[b]] = [M[b], M[c]];
      for (let i = c + 1; i < n; i++) { const f = M[i][c] / M[c][c]; if (f) for (let j = c; j <= n; j++) M[i][j] -= f * M[c][j]; }
    }
    const x = new Array(n).fill(0);
    for (let i = n - 1; i >= 0; i--) { let v = M[i][n]; for (let j = i + 1; j < n; j++) v -= M[i][j] * x[j]; x[i] = v / M[i][i]; }
    return x;
  }
  function solveSwing(sc) {
    const r = solveRaw(sc);
    if (!r.devInfo.size) return r;
    const all = sc.nodes || [], pos = new Map(all.map(n => [n.id, n])), segsAll = (sc.segments || []).filter(s => !s.failed);
    const moved = new Map();
    for (const [id, d] of r.devInfo) {
      const n = pos.get(id); if (!n || isFixed(n) || !(d.k > 0)) continue;
      const sl = segsAll.filter(s => s.kind === 'sling' && (s.a === id || s.b === id)); if (sl.length !== 1) continue;
      if (!((r.imbalance.get(id) || 0) > 0.02 || (r.tension.get(sl[0].id) || 0) < -1)) continue; // nicht im Gleichgewicht oder Schlinge auf Druck
      const A = pos.get(sl[0].a === id ? sl[0].b : sl[0].a); if (!A || !isFixed(A)) continue;
      const sIn = segsAll.find(s => s.id === d.in), sOut = segsAll.find(s => s.id === d.out); if (!sIn || !sOut) continue;
      const P = pos.get(sIn.a === id ? sIn.b : sIn.a), Q = pos.get(sOut.a === id ? sOut.b : sOut.a); if (!P || !Q) continue;
      const L = Math.hypot(n.x - A.x, n.y - A.y); if (L < 0.05) continue;
      let x = n.x, y = n.y;
      let th = Math.atan2(y - A.y, x - A.x), ok = false;
      for (let it = 0; it < 400; it++) { // T_ein = k · T_aus → Gewichte 1 (Lastseite) und 1/k (Bedienseite); gedämpft, Winkel um den Anschlag
        x = A.x + L * Math.cos(th); y = A.y + L * Math.sin(th);
        const u = (p) => { const dx = p.x - x, dy = p.y - y, l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; };
        const ui = u(P), uo = u(Q), Rx = ui[0] + uo[0] / d.k, Ry = ui[1] + uo[1] / d.k; if (Math.hypot(Rx, Ry) < 1e-9) break;
        let dt = Math.atan2(Ry, Rx) - th; dt = Math.atan2(Math.sin(dt), Math.cos(dt));
        if (Math.abs(dt) < 1e-5) { ok = true; break; } th += 0.25 * dt;
      }
      if (!ok) { moved.set(id, { fix: true }); continue; } // keine Gleichgewichtslage an der Schlinge: Gerät wird an den Anschlag/die Umlenkung gezogen
      if (Math.hypot(x - n.x, y - n.y) > 0.02) moved.set(id, { x, y, ang: Math.round(Math.abs(Math.atan2(y - A.y, x - A.x) - Math.atan2(n.y - A.y, n.x - A.x)) * 180 / Math.PI) % 360 });
    }
    if (!moved.size) return r;
    const sc2 = Object.assign({}, sc, { nodes: all.map(n => { const m = moved.get(n.id); return !m ? n : m.fix ? Object.assign({}, n, { fixed: true }) : Object.assign({}, n, { x: m.x, y: m.y }); }) });
    const r2 = solveRaw(sc2);
    for (const [id, m] of moved) {
      r2.warnings = r2.warnings.filter(w => !(w.node === id && /Gleichgewicht/.test(w.msg)));
      const a = m.ang > 180 ? 360 - m.ang : m.ang;
      r2.warnings.push({ lvl: 'info', node: id, msg: m.fix ? `${label(pos.get(id))} wird beim Zug am Seil an den Anschlag gezogen (Schlinge entlastet) – Kräfte für diese Lage berechnet.` : `${label(pos.get(id))} schwenkt an der Schlinge in Zugrichtung (≈ ${a}°) – Kräfte für die ausgeschwenkte Lage berechnet.` });
    }
    r2.swung = moved;
    return r2;
  }
  function solveRaw(sc) {
    const orig = sc;
    sc = bridgeFailed(sc);
    const st = sc.settings || {};
    const g = +st.g || 9.81, fac = +st.factor || 1;
    // Ausfallsimulation: ausgefallene Elemente fehlen; sobald etwas ausgefallen ist, tragen auch Sicherungsstränge mit
    const anyFail = (sc.nodes || []).some(n => n.failed && !NONMECH.has(n.type)) || (sc.segments || []).some(s => s.failed);
    const nodes = (sc.nodes || []).filter(n => !NONMECH.has(n.type) && !n.failed);
    const byId = new Map(nodes.map(n => [n.id, n]));
    const isGuy = s => s.guy && [s.a, s.b].some(id => byId.has(id) && byId.get(id).type === 'pod');
    const guySegs = (sc.segments || []).filter(s => !s.failed && byId.has(s.a) && byId.has(s.b) && s.a !== s.b && isGuy(s));
    const segs = (sc.segments || []).filter(s => !s.failed && byId.has(s.a) && byId.has(s.b) && s.a !== s.b && !isGuy(s)).map(s => anyFail && s.slack ? Object.assign({}, s, { slack: false }) : s);
    const warnings = [];
    // Seilende mit Endknoten an einer Rolle/Umlenkung: am Gerät angeknotet (Öse, Riggingplatte) – kein Strang der Umlenkung
    const tiedAt = (s, id) => s.kind !== 'sling' && ((s.a === id && !!s.knotA) || (s.b === id && !!s.knotB)) && (n => !!n && (n.type === 'pulley' || n.type === 'karabiner'))(byId.get(id) || (orig.nodes || []).find(q => q.id === id));
    const ropesAt = id => segs.filter(s => (s.a === id || s.b === id) && s.kind !== 'sling' && !tiedAt(s, id));
    // Strangpaare an einer Umlenkung: bei zwei Strängen diese, bei mehr (Doppelrolle, Haupt- und Sicherungsseil) je Seil (Farbe) ein Paar
    const ropeCol = x => x.color || 'a';
    const strandPairs = list => { if (list.length <= 2) return [list]; const g = new Map(); for (const x of list) { const k = ropeCol(x); g.set(k, (g.get(k) || []).concat(x)); } const groups = [...g.values()]; return groups.every(q => q.length <= 2) ? groups : null; };
    const partner = (nid, sg) => { const pr = strandPairs(ropesAt(nid)); if (!pr) return null; const q = pr.find(gr => gr.includes(sg)); return q && q.length === 2 ? q.find(x => x !== sg) : null; };
    const other = (s, id) => byId.get(s.a === id ? s.b : s.a);
    // Abseil-/Sicherungsgeräte: einlaufendes (Last) und auslaufendes Seil (Bremsseite) bestimmen
    // Szenario-Modus: hold = Halten, lower = Ablassen, raise = Aufziehen
    const phase = st.phase || 'lower';
    const effMode = n => effModeOf(n, phase);
    const zero = new Set(), devLinks = [], devInfo = new Map();
    if (phase === 'hold') for (const n of nodes) if (n.type === 'haul') for (const x of segs) if (x.a === n.id || x.b === n.id) zero.add(x.id);
    // Seil über Umlenkungen bis zum Ende verfolgen (z. B. Bremsseil über Umlenkkarabiner zur Bremshand)
    const chainEnd = (sg, from) => { let cur = sg, at = from; for (let k = 0; k < 50; k++) { const o = other(cur, at); if (!isRedirN(o)) return o; const nx = partner(o.id, cur); if (!nx) return o; at = o.id; cur = nx; } return other(cur, at); };
    // Aufziehen ohne eigenes Zugsystem (Seilklemme/Flaschenzug, Zugmannschaft an anderer Stelle, Motor): das Seil wird direkt durch das Gerät nachgezogen (1:1)
    const haulSys = phase === 'raise' && nodes.some(q => (q.type === 'grab' && segs.some(x => x.a === q.id || x.b === q.id)) || (q.type === 'device' && (q.tackle || q.motor)));
    const directEff = q => +q.reff > 0 ? Math.min(1, +q.reff / 100) : hasPul(q) ? devEff(q) : DIRECT_EFF;
    for (const n of nodes) {
      if (n.type !== 'device') continue;
      let mode = effMode(n);
      // Gerät am Gurt einer Person (Abseilen): beim Aufziehen wird das Seil nicht durch das Gerät gezogen – es dient als Rücklaufsperre
      if (mode === 'haul' && n.mode === 'auto' && segs.some(x => (x.a === n.id || x.b === n.id) && x.kind === 'sling' && isMass(other(x, n.id).type))) mode = 'pcd';
      // Zugseil läuft selbst durch das Gerät (z. B. Z-System mit dem Gerät als Rücklaufsperre am Anschlag): beim Ziehen wird das Seil durch das Gerät nachgezogen
      const haulThrough = haulSys && ropesAt(n.id).length === 2 && ropesAt(n.id).some(s => chainEnd(s, n.id).type === 'haul');
      if (mode === 'pcd' && (!haulSys || haulThrough)) {
        const rs = ropesAt(n.id), o = rs.length === 2 ? (rs.find(s => s.id === n.outSeg) || rs.find(s => ['brake', 'haul'].includes(chainEnd(s, n.id).type))) : null;
        const onBody = segs.some(x => (x.a === n.id || x.b === n.id) && x.kind === 'sling' && isMass(other(x, n.id).type)); // Gerät am Gurt: Aufziehen nur mit Zugsystem
        if (o && !onBody && !rs.some(s => s.slack) && !nodes.some(q => q.type === 'haul' && q !== chainEnd(o, n.id))) {
          mode = 'direct';
          warnings.push({ lvl: 'info', node: n.id, msg: haulThrough ? `${label(n)}: Zugseil läuft durch das Gerät (Rücklaufsperre im Zugsystem) – das Seil wird beim Ziehen durch das Gerät nachgezogen${st.friction !== false ? `, Wirkungsgrad ${Math.round(directEff(n) * 100)} %${+n.reff > 0 ? '' : ' (Annahme)'}` : ''}.` : `${label(n)}: kein Zugsystem gezeichnet – Aufziehen direkt durch das Gerät (1:1)${st.friction !== false ? `, Wirkungsgrad ${Math.round(directEff(n) * 100)} %${+n.reff > 0 ? '' : ' (Annahme)'}` : ''}. Für schwere Lasten einen Flaschenzug mit dem Gerät als Rücklaufsperre aufbauen.` });
        }
      }
      if (mode === 'pcd') { for (const x of ropesAt(n.id)) zero.add(x.id); warnings.push({ lvl: 'info', node: n.id, msg: `${label(n)} dient beim Aufziehen als Rücklaufsperre – die Last muss vom Zugsystem getragen werden.` }); }
      const ropes = ropesAt(n.id);
      if (ropes.length > 2) { warnings.push({ lvl: 'warn', node: n.id, msg: `${label(n)}: mehr als zwei Seilstränge am Gerät – nur Einlauf und Auslauf zeichnen, Anschläge als „Schlinge“.` }); continue; }
      let out = ropes.find(s => s.id === n.outSeg) || ropes.find(s => chainEnd(s, n.id).type === 'brake') || ropes.find(s => chainEnd(s, n.id).type === 'haul');
      if (ropes.length === 1 && out) { warnings.push({ lvl: 'warn', node: n.id, msg: `${label(n)}: einlaufendes Seil (Lastseite) fehlt.` }); continue; }
      if (ropes.length === 1) { warnings.push({ lvl: 'info', node: n.id, msg: `${label(n)}: auslaufendes Seil (Bremsseite) nicht gezeichnet – Bremshandkraft bleibt unberücksichtigt.` }); continue; }
      if (ropes.length < 2) continue;
      if (!out) { warnings.push({ lvl: 'warn', node: n.id, msg: `${label(n)}: Welches Seil ist das auslaufende (Bremsseite)? In den Eigenschaften festlegen oder an „Bremshand“ anschließen.` }); continue; }
      const inn = ropes.find(s => s !== out);
      const o1 = other(out, n.id);
      devInfo.set(n.id, { mode, k: mode === 'direct' ? (st.friction !== false ? directEff(n) : 1) : mode === 'haul' ? (st.friction !== false && phase === 'raise' ? devEff(n) : 1) : n.tackle ? Math.max(1, phase === 'raise' ? +n.maReal || +n.ma || 4 : +n.ma || 4) : (mode === '' ? Math.max(1, +n.ratio || 20) : 0), in: inn.id, out: out.id, redirected: isRedirect(o1.type), through: mode === 'direct' && haulThrough, onAnchor: !segs.some(x => (x.a === n.id || x.b === n.id) && x.kind === 'sling' && isMass(other(x, n.id).type)) });
      if (inn.slack || out.slack) { if (!inn.slack) zero.add(out.id); continue; }
      if (mode === 'pcd') continue;
      if (mode === 'locked') zero.add(out.id);
      else devLinks.push([inn.id, out.id, mode === 'direct' ? (st.friction !== false ? directEff(n) : 1) : mode === 'haul' ? (st.friction !== false && phase === 'raise' ? devEff(n) : 1) : n.tackle ? Math.max(1, phase === 'raise' ? +n.maReal || +n.ma || 4 : +n.ma || 4) : Math.max(1, +n.ratio || 20)]);
    }
    const live = segs.filter(s => !s.slack);
    // Seil läuft über eine Umlenkung, deren zweiter Strang fehlt (gerissen/ausgefallen): es rutscht durch und trägt nicht.
    // Ausnahme: Rolle mit Rücklaufsperre klemmt das Seil (im Modus Halten oder nach einem Ausfall).
    const origRopes = (id, col) => (sc.segments || []).filter(x => x.kind !== 'sling' && !x.guy && (x.a === id || x.b === id) && !tiedAt(x, id) && (!col || ropeCol(x) === col)).length;
    for (const n of nodes) {
      if (!isRedirN(n) || (n.type === 'pulley' && n.pcd && (phase === 'hold' || anyFail))) continue;
      const all = ropesAt(n.id), multi = origRopes(n.id) > 2;
      for (const c0 of multi ? all : [all[0]].filter(Boolean)) {
      const cur = multi ? all.filter(x => ropeCol(x) === ropeCol(c0)) : all;
      if (cur.length === 1 && origRopes(n.id, multi ? ropeCol(c0) : null) >= 2) {
        zero.add(cur[0].id);
        warnings.push({ lvl: 'warn', node: n.id, msg: n.type === 'knot' ? `${label(n)}: Seilverbindung hat nur noch ein Seil – das Seil endet hier und trägt nicht.` : `${label(n)}: Seil hat nur noch einen Strang – es rutscht über die Umlenkung durch und trägt nicht.` });
      }
      }
    }
    // Reibung: Seite der Bedienung (Gerät, Zugmannschaft, Bremshand) eines Seilverlaufs bestimmen
    const friction = st.friction !== false && phase !== 'hold';
    const OPER = t => t === 'device' || t === 'haul' || t === 'brake';
    const runEnd = (sg, from) => { let cur = sg, at = from; for (let k = 0; k < 60; k++) { const o = other(cur, at); if (!o || !isRedirN(o)) return o; const nx = partner(o.id, cur); if (!nx) return o; at = o.id; cur = nx; } return null; };
    const frictionK = (n, s1, s2) => { // T_s1 = k · T_s2
      if (!friction || n.type === 'knot') return 1;
      const e1 = runEnd(s1, n.id), e2 = runEnd(s2, n.id), o1 = !!e1 && OPER(e1.type), o2 = !!e2 && OPER(e2.type);
      if (o1 === o2) return 1;
      const dF = (sg) => { const o = other(sg, n.id); const dx = o.x - n.x, dy = o.y - n.y, L = Math.hypot(dx, dy); return L < 1e-6 ? null : [dx / L, dy / L]; }, d1 = dF(s1), d2 = dF(s2); if (!d1 || !d2) return 1;
      const wrap = Math.PI - Math.acos(Math.max(-1, Math.min(1, d1[0] * d2[0] + d1[1] * d2[1]))); // Umschlingungswinkel
      const eta = Math.pow(effOf(n), wrap / Math.PI); if (!(eta > 0)) return 1;
      const kOp = phase === 'raise' ? 1 / eta : eta; // T_Bedienseite = kOp · T_Lastseite
      return o1 ? kOp : 1 / kOp;
    };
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
      if (!isRedirN(n)) continue;
      if ((phase === 'hold' || anyFail) && n.type === 'pulley' && n.pcd) continue; // Rücklaufsperre hält (auch nach einem Ausfall): Stränge getrennt
      const ropes = ropesAt(n.id);
      if (ropes.length < 2) continue;
      const pairs = strandPairs(ropes);
      if (!pairs) { warnings.push({ lvl: 'warn', node: n.id, msg: `${label(n)}: mehr als zwei Stränge desselben Seils – Umlenkung wird nicht als durchlaufendes Seil gerechnet. Seile farblich unterscheiden, Anschläge als „Schlinge“ markieren.` }); continue; }
      for (const pr of pairs) {
        if (pr.length !== 2) continue;
        const [s1, s2] = pr;
        if (s1.slack || s2.slack) {
          if (s1.slack !== s2.slack) warnings.push({ lvl: 'warn', node: n.id, msg: `${label(n)}: ein Strang ist als unbelastet markiert, der andere nicht.` });
          continue;
        }
        union(s1.id, s2.id, frictionK(n, s1, s2), n);
      }
    }
    for (const [a, b, k] of devLinks) union(a, b, k, byId.get(segs.find(s => s.id === a).a) || nodes[0]);
    // Die Bremshand hält nur über ein funktionierendes Gerät – sonst wäre sie ein falscher Festpunkt
    const okRoots = new Set([...devInfo.values()].filter(d => par.has(d.out)).map(d => find(d.out)[0]));
    for (const x of live) { const ends = [byId.get(x.a), byId.get(x.b)]; if (ends.some(e => e.type === 'brake') && !okRoots.has(find(x.id)[0])) zero.add(x.id); }
    // Nach einem Ausfall: frei hängende Elemente (nur noch eine Verbindung, z. B. abgerutschte Laufrolle) tragen nichts
    // Ohne Ausfall gilt das nur für Elemente, deren übrige Stränge schlaff sind (z. B. Umlenkrolle im mitlaufenden Sicherungsseil).
    for (let changed = true; changed;) {
      changed = false;
      const zr = new Set([...zero].filter(z => par.has(z)).map(z => find(z)[0]));
      const on = live.filter(s => !zero.has(s.id) && !(par.has(s.id) && zr.has(find(s.id)[0])));
      for (const n of nodes) {
        if (isFixed(n) || isMass(n.type) || NONMECH.has(n.type) || n.type === 'litterEnd') continue;
        const inc = on.filter(s => s.a === n.id || s.b === n.id);
        if (inc.length === 1 && (anyFail || segs.some(s => s.slack && (s.a === n.id || s.b === n.id)))) { zero.add(inc[0].id); changed = true; }
      }
    }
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
    // Schwerlasttrage: starrer Körper aus Trage (Masse in der Mitte) und zwei Anschlagpunkten (Kopf-/Fußende)
    const litters = nodes.filter(n => n.type === 'person' && n.role === 'heavy').map(b => ({ b, ends: nodes.filter(e => e.type === 'litterEnd' && e.parent === b.id) })).filter(L => L.ends.length);
    const inLitter = new Set(litters.flatMap(L => [L.b.id, ...L.ends.map(e => e.id)]));
    const momRows = [];
    for (const L of litters) {
      const e = ext(L.b), rx = new Array(m).fill(0), ry = new Array(m).fill(0), rm = new Array(m).fill(0);
      let any = false;
      for (const en of L.ends) for (const s of incident(en.id)) {
        const d = dirFrom(s, en.id); if (!d) continue; any = true;
        const k = idx.get(s.id), w = wt.get(s.id), ax = en.x - L.b.x, ay = en.y - L.b.y;
        rx[k] += d[0] * w; ry[k] += d[1] * w; rm[k] += (ax * d[1] - ay * d[0]) * w;
      }
      if (!any) { if (e[1]) warnings.push({ lvl: 'err', kind: 'drop', node: L.b.id, msg: `${label(L.b)} hängt an keinem tragenden Seil.` }); continue; }
      rows.push(rx, ry); rhs.push(-e[0], -e[1]); rowNode.push(L.b.id, L.b.id);
      if (L.ends.length > 1) momRows.push(rm);
    }
    for (const n of nodes) {
      if (isFixed(n) || inLitter.has(n.id)) continue;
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
    for (const r of momRows) { rows.push(r); rhs.push(0); }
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
      if (inLitter.has(id)) for (const en of nodes.filter(x => x.parent === id)) for (const s of incident(en.id)) scale = Math.max(scale, Math.abs(Tof(T, s.id)));
      const rel = Math.hypot(fx, fy) / Math.max(scale, 0.05 * W, 1);
      imbalance.set(id, rel);
      if (rel > 0.2) warnings.push({ lvl: 'err', kind: 'drop', node: id, msg: `${label(n)} ist so nicht im Gleichgewicht (würde pendeln/verrutschen). Lage oder Verbindungen prüfen.` });
      else if (rel > 0.05) warnings.push({ lvl: 'warn', node: id, msg: `${label(n)}: Geometrie nur näherungsweise im Gleichgewicht (${Math.round(rel * 100)} %).` });
    }
    const tension = new Map();
    for (const s of segs) tension.set(s.id, s.slack || zero.has(s.id) ? 0 : Tof(T, s.id));
    for (const s of active) {
      const t = tension.get(s.id);
      if (t < -Math.max(1, W * 0.01)) warnings.push(anyFail ? { lvl: 'warn', seg: s.id, msg: `${s.name || (s.kind === 'sling' ? 'Schlinge' : 'Seil')} wird nach dem Ausfall schlaff – das System verlagert sich.` } : { lvl: 'err', seg: s.id, msg: `${s.name || (s.kind === 'sling' ? 'Schlinge' : 'Seil')} müsste Druck aufnehmen – System so nicht möglich.` });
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
      else if (n.type === 'litterEnd') nodeLoad.set(n.id, Math.hypot(rx, ry)); // Kraft am Anschlagpunkt der Trage
      else if (n.type === 'grab' && incident(n.id).some(x => x.kind === 'sling')) {
        // Seilklemme: Kraft am Anschlagloch = Resultierende der angeschlagenen Schlingen
        let gx = 0, gy = 0;
        for (const x of incident(n.id)) { if (x.kind !== 'sling') continue; const d = dirFrom(x, n.id); if (d) { gx += d[0] * tension.get(x.id); gy += d[1] * tension.get(x.id); } }
        nodeLoad.set(n.id, Math.hypot(gx, gy));
      }
      else if (n.type === 'absorber') {
        // Bandfalldämpfer mit beliebig vielen Anschlüssen: Kräfte nach den beiden Enden trennen
        // (Achse = stärkster Strang); Last = Resultierende einer Seite
        const fs = incident(n.id).map(x => { const d = dirFrom(x, n.id), t = Math.max(0, tension.get(x.id) || 0); return d ? [d[0] * t, d[1] * t] : null; }).filter(Boolean);
        const ax = fs.reduce((m, f) => Math.hypot(f[0], f[1]) > Math.hypot(m[0], m[1]) ? f : m, [0, 0]);
        let px = 0, py = 0, qx = 0, qy = 0;
        for (const f of fs) { if (f[0] * ax[0] + f[1] * ax[1] >= 0) { px += f[0]; py += f[1]; } else { qx += f[0]; qy += f[1]; } }
        const e = ext(n); qx += e[0]; qy += e[1];
        nodeLoad.set(n.id, Math.max(Math.hypot(px, py), Math.hypot(qx, qy)));
      }
      else nodeLoad.set(n.id, (sum + Math.abs(ext(n)[1])) / 2);
    }
    // Hochpunkte (Multipods): Beine als Druckstäbe, Abspannungen als Zugglieder
    const POD = root.SRHT_POD || (typeof require === 'function' ? (() => { try { return require('./pod.js'); } catch (e) { return null; } })() : null);
    const pods = new Map();
    for (const s of guySegs) tension.set(s.id, 0);
    if (POD) for (const n of nodes) {
      if (n.type !== 'pod') continue;
      const R = reaction.get(n.id) || [0, 0], gs = guySegs.filter(s => s.a === n.id || s.b === n.id);
      const guys = gs.map(s => { const o = other(s, n.id); return { id: s.id, d: [o.x - n.x, o.y - n.y] }; });
      const st = POD.statics(n, R, guys), rt = POD.rating(n);
      st.rating = rt; pods.set(n.id, st);
      for (const [id, t] of st.guys) {
        tension.set(id, t);
        const s = gs.find(x => x.id === id), o = other(s, n.id);
        if (!isFixed(o)) warnings.push({ lvl: 'warn', seg: id, msg: `Abspannung von ${label(n)} endet nicht an einem Festpunkt.` });
        else if (t > 0) { const l = Math.hypot(n.x - o.x, n.y - o.y) || 1, r0 = reaction.get(o.id) || [0, 0]; const r1 = [r0[0] + (n.x - o.x) / l * t, r0[1] + (n.y - o.y) / l * t]; reaction.set(o.id, r1); nodeLoad.set(o.id, Math.hypot(r1[0], r1[1])); }
      }
      for (const m of st.msgs) warnings.push(Object.assign({ lvl: m.lvl, node: m.guy ? undefined : n.id, seg: m.guy, msg: `${label(n)}: ${m.msg}` }, m.kind ? { kind: m.kind === 'tip' ? 'tip' : m.kind } : {}));
      if (rt.warn) warnings.push({ lvl: 'warn', node: n.id, msg: `${label(n)}: ${rt.warn}.` });
      if (rt.wll) { const F = nodeLoad.get(n.id) || 0, kN = v => (v / 1000).toFixed(1).replace('.', ','); if (F > rt.wll * 1000) warnings.push({ lvl: 'err', node: n.id, msg: `${label(n)}: Kraft am Kopf ${kN(F)} kN über der zulässigen Last von ${String(rt.wll).replace('.', ',')} kN (${rt.cert}).` }); else if (F > rt.wll * 900) warnings.push({ lvl: 'warn', node: n.id, msg: `${label(n)}: Kraft am Kopf ${kN(F)} kN – über 90 % der zulässigen Last von ${String(rt.wll).replace('.', ',')} kN.` }); }
      else if (rt.err) warnings.push({ lvl: 'warn', node: n.id, msg: `${label(n)}: ${rt.err} – keine Bruchlast hinterlegt.` });
      else if (rt.mbs && (nodeLoad.get(n.id) || 0) > rt.mbs * 250) warnings.push({ lvl: 'err', node: n.id, msg: `${label(n)}: Kraft am Kopf ${(nodeLoad.get(n.id) / 1000).toFixed(1).replace('.', ',')} kN über der Arbeitslast WLL ${(rt.mbs / 4).toFixed(1).replace('.', ',')} kN (MBS ${rt.mbs} kN / 4).` });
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
    for (const L of litters) if (L.ends.some(e => heldSet.has(e.id))) heldSet.add(L.b.id);
    const massNodes = nodes.filter(n => isMass(n.type));
    let held = W > 0 && massNodes.every(n => heldSet.has(n.id));
    if ([...pods.values()].some(p => !p.ok) && W > 0) held = false;
    // Laufrolle (Seilbahn): Rolle läuft frei auf einem zwischen zwei Festpunkten gespannten Seil. Fehlt nach einem Ausfall die
    // Rückhaltung (Ablass-/Zugseil), fährt sie mit der Last zum Tiefpunkt des Seils (Ellipse um die Festpunkte) – ungebremst.
    if (anyFail && held) {
      const near = id => { const out = new Set([id]); for (let k = 0; k < 3; k++) for (const x of [...out]) for (const s of incident(x)) { const o = other(s, x); if (!isFixed(o)) out.add(o.id); } return [...out]; };
      for (const n of nodes) {
        if (n.type !== 'pulley' || isFixed(n)) continue;
        const rs = active.filter(x => x.kind !== 'sling' && (x.a === n.id || x.b === n.id));
        if (rs.length !== 2 || find(rs[0].id)[0] !== find(rs[1].id)[0]) continue;
        const [A, B] = rs.map(x => other(x, n.id));
        if (!isFixed(A) || !isFixed(B)) continue;
        const imb = Math.max(...near(n.id).map(id => imbalance.get(id) || 0));
        if (imb < 0.15) continue;
        const L = Math.hypot(n.x - A.x, n.y - A.y) + Math.hypot(n.x - B.x, n.y - B.y), c = Math.hypot(B.x - A.x, B.y - A.y) / 2;
        if (L / 2 <= c + 1e-6) continue;
        const a = L / 2, b = Math.sqrt(a * a - c * c), ux = (B.x - A.x) / (2 * c), uy = (B.y - A.y) / (2 * c), cx = (A.x + B.x) / 2, cy = (A.y + B.y) / 2;
        let best = null;
        for (let i = 0; i < 720; i++) { const t = i / 720 * 2 * Math.PI, px = cx + a * Math.cos(t) * ux - b * Math.sin(t) * uy, py = cy + a * Math.cos(t) * uy + b * Math.sin(t) * ux; if (py <= n.y + 1e-9 && (!best || py < best[1])) best = [px, py]; }
        if (!best) continue;
        const run = Math.hypot(best[0] - n.x, best[1] - n.y);
        if (run < 1) continue;
        held = false;
        const toEnd = [A, B].sort((p, q) => Math.hypot(p.x - best[0], p.y - best[1]) - Math.hypot(q.x - best[0], q.y - best[1]))[0];
        const dEnd = Math.hypot(toEnd.x - best[0], toEnd.y - best[1]);
        for (let i = warnings.length - 1; i >= 0; i--) if (/Druck aufnehmen|nach dem Ausfall schlaff/.test(warnings[i].msg)) warnings.splice(i, 1);
        warnings.push({ lvl: 'err', kind: 'run', node: n.id, msg: `${label(n)}: Rückhaltung ausgefallen – die Last fährt ungebremst ca. ${run.toFixed(1).replace('.', ',')} m am Seil ab${dEnd < 2 ? ` bis an ${label(toEnd)}` : ' bis zum Tiefpunkt'} (${(n.y - best[1]).toFixed(1).replace('.', ',')} m Höhenverlust). Systemversagen.` });
      }
    }
    // Ausgefallene Umlenkung: das Seil läuft direkt zwischen den Nachbarpunkten – die Umweglänge wird frei. Was lastseitig an
    // diesem Seil hängt, fällt um diese Schlappseillänge, bis das Seil wieder strafft (Sturz ins Seil mit Fangstoß).
    // Hindernisse (Kanten) werden berücksichtigt: das Seil legt sich um die Ecke. Geräte/Klemmen begrenzen den Seilverlauf.
    if (anyFail && W > 0) for (const s of active) {
      if (!s.bridged || s.slack) continue;
      const A = byId.get(s.a), B = byId.get(s.b); if (!A || !B) continue;
      const free = (s.len || 0) - wrapLen(A, B, orig); if (free < 0.5) continue;
      const STOP = t => t === 'device' || t === 'grab' || t === 'arrester';
      const seen = new Set([A.id, B.id]), q = [A, B].filter(n => !isFixed(n) && !STOP(n.type)), hit = [];
      while (q.length) { const c = q.shift(); if (isMass(c.type)) hit.push(c); for (const x of incident(c.id)) { const o = other(x, c.id); if (o && !seen.has(o.id) && !isFixed(o) && !STOP(o.type)) { seen.add(o.id); q.push(o); } } }
      if (!hit.length) continue;
      // Hält ein anderer Strang (z. B. Sicherungsseil) die Last auch ohne dieses Seil? Dann nur Verlagerung, kein Absturz
      const fid = s.bridged, alt = JSON.parse(JSON.stringify(orig));
      for (const x of alt.segments) if (x.kind !== 'sling' && !x.guy && (x.a === fid || x.b === fid)) x.failed = true;
      const r2 = solve(alt), backed = r2.held;
      const fn = (sc.nodes || []).find(n => n.id === fid), f = free.toFixed(1).replace('.', ','), who = hit.map(label).join(', ');
      if (backed) { warnings.push({ lvl: 'warn', kind: 'fall', node: hit[0].id, msg: `Ausfall ${fn ? label(fn) : 'Umlenkung'}: Das Seil wird um ca. ${f} m frei – ${who} sackt ab, bis der andere Strang (z. B. Sicherungsseil) die Last übernimmt.` }); continue; }
      held = false;
      for (let i = warnings.length - 1; i >= 0; i--) if (/nach dem Ausfall schlaff/.test(warnings[i].msg)) warnings.splice(i, 1);
      warnings.push({ lvl: 'err', kind: 'fall', node: hit[0].id, msg: `Ausfall ${fn ? label(fn) : 'Umlenkung'}: Das Seil läuft direkt weiter und wird um ca. ${f} m frei – ${who} stürzt ca. ${f} m ins Seil, bevor es wieder strafft (hoher Fangstoß, Absturzgefahr). Systemversagen.` });
    }
    if (anyFail) for (const w of warnings) if (w.kind === 'drop' && w.msg.includes('Gleichgewicht')) { w.lvl = 'warn'; w.msg = w.msg.replace('ist so nicht im Gleichgewicht (würde pendeln/verrutschen). Lage oder Verbindungen prüfen.', 'ist nach dem Ausfall nicht in Ruhelage – pendelt bzw. verlagert sich.'); }
    if (anyFail && !held) for (const n of massNodes) if (!heldSet.has(n.id)) warnings.push({ lvl: 'err', node: n.id, msg: `${label(n)}: kein tragender Lastpfad mehr zu einem Festpunkt – Absturz.` });
    const sys = new Map(active.map(s => { const [root, w] = find(s.id); return [s.id, [root, w]]; })); // Seilgruppen mit Kraftverhältnis (für die Gleichgewichtssuche)
    return { sys, anyFail, held, phase, pods, tension, zero, devInfo, brake, undetermined, reaction, nodeLoad, imbalance, warnings, W, haul, MA, ok: !warnings.some(w => w.lvl === 'err') };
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

  const api = { TYPES, NONMECH, isMass, effModeOf, solve, calc, label, isFixed, isRedirect, effOf, devEff, EFF_DEF };
  api.bridgeFailed = bridgeFailed;
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SRHT = api;
})(this);
