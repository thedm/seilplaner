/* Seilplaner – Bewegungssimulation nach einem Ausfall (Position Based Dynamics).
   Seile und Schlingen sind undehnbare Zugglieder (können durchhängen). Ein Seil läuft über Umlenkrollen und
   Karabiner (Länge des ganzen Seilzugs bleibt gleich), Geräte, Seilklemmen, Rücklaufsperren und Auffanggeräte
   klemmen das Seil. Anschläge, Zugmannschaft (außer im Modus Halten) und als fest markierte Elemente bleiben stehen.
   Rein qualitativ: keine Seildehnung, kein Fangstoß, keine Reibung an Kanten. */
(function (root) {
  'use strict';
  const NONMECH = new Set(['note', 'hazard', 'obstacle', 'ladder']);
  const MASSY = new Set(['load', 'person']);
  const REDIR = new Set(['pulley', 'karabiner', 'pod']);
  // Leichte Ausrüstung (Geräte, Rollen, Karabiner, Klemmen): wird im Wesentlichen vom Seil bewegt. Ihr Eigengewicht ist gegenüber
  // Person/Last und dem nachschlagenden Seil vernachlässigbar – sie fällt bei kurz schlaffem Seil nicht frei herunter.
  const LIGHT = new Set(['pulley', 'karabiner', 'device', 'grab', 'arrester', 'ring', 'knot', 'absorber', 'brake']);

  // Ausgefallene Umlenkung: das Seil liegt im ersten Moment noch an der alten Stelle und wird erst herausgezogen.
  // Dafür läuft es über einen freien Seilpunkt (Typ ropePt) an der Stelle der Umlenkung – ohne Halt, nur vom Seil bewegt.
  function ropePoints(sc) {
    const fr = (sc.nodes || []).filter(n => n.failed && (n.type === 'pulley' || n.type === 'karabiner' || n.type === 'pod'));
    if (!fr.length) return sc;
    sc = JSON.parse(JSON.stringify(sc));
    for (const n of fr) {
      const rs = sc.segments.filter(s => !s.failed && s.kind !== 'sling' && !s.guy && (s.a === n.id || s.b === n.id));
      if (rs.length !== 2) continue;
      const id = '~rp_' + n.id; sc.nodes.push({ id, type: 'ropePt', x: n.x, y: n.y, of: n.id });
      for (const s of rs) { if (s.a === n.id) s.a = id; else s.b = id; }
    }
    return sc;
  }
  function simulate(sc, opt = {}) {
    sc = ropePoints(sc);
    if (opt.bridge) sc = opt.bridge(sc);
    const phase = opt.phase || (sc.settings && sc.settings.phase) || 'lower';
    const damp = opt.damp || 0.999, dur = opt.dur || 4, fps = opt.fps || 30, sub = 10, iters = 14, g = 9.81;
    const nodes = sc.nodes.filter(n => !NONMECH.has(n.type) && !n.failed);
    const byId = new Map(nodes.map(n => [n.id, n]));
    const segs = sc.segments.filter(s => !s.failed && byId.has(s.a) && byId.has(s.b) && s.a !== s.b);
    const isFixed = n => n.type === 'anchor' || n.type === 'pod' || n.type === 'ladderPt' || (n.type === 'haul' && phase !== 'hold') || (!!n.fixed && n.type !== 'brake');
    const P = new Map();
    for (const n of nodes) {
      const m = MASSY.has(n.type) ? (+n.mass || 100) : n.type === 'brake' || n.type === 'haul' || n.type === 'end' ? 0.4 : 2;
      P.set(n.id, { id: n.id, x: n.x, y: n.y, px: n.x, py: n.y, w: isFixed(n) || (opt.hold && opt.hold.has(n.id)) ? 0 : 1 / m, mass: MASSY.has(n.type), gf: n.type === 'ropePt' ? 0 : LIGHT.has(n.type) ? 0.1 : 1 });
    }
    // Kippende Hochpunkte (opt.tip): Kopf und Füße werden ein beweglicher starrer Körper (Seitenansicht).
    // Fuß lose: steht auf dem Boden (Reibung), kann abheben und wegrutschen. Fuß fest verankert: bleibt am Ort, der Hochpunkt dreht um ihn.
    const POD = root.SRHT_POD || (typeof require === 'function' ? (() => { try { return require('./pod.js'); } catch (e) { return null; } })() : null);
    const rigidPod = [], podFeet = new Map(), feetP = [];
    for (const n of nodes) {
      if (n.type !== 'pod' || !(opt.tip && opt.tip.has(n.id)) || !POD) continue;
      const gm = POD.geom(n); if (gm.err) continue;
      const fix = !!POD.par(n).footFix, hp = P.get(n.id), uniq = [];
      hp.w = 1 / (n.model === 'egs' ? 60 : 25);
      const legs = gm.legs.map(l => {
        const fx = n.x + l.foot[0], fy = n.y + l.foot[1];
        let u = uniq.find(f => Math.abs(f.x - fx) < 0.05 && Math.abs(f.y - fy) < 0.05);
        if (!u) { u = { id: '__f' + n.id + '_' + uniq.length, x: fx, y: fy, px: fx, py: fy, w: fix ? 0 : 1 / 10, foot: true, fy0: fy }; uniq.push(u); P.set(u.id, u); feetP.push(u); }
        return { id: u.id, x: fx, y: fy };
      });
      const pts = [hp, ...uniq];
      for (let a = 0; a < pts.length; a++) for (let b = a + 1; b < pts.length; b++) rigidPod.push({ seq: [pts[a].id, pts[b].id], L: Math.hypot(pts[a].x - pts[b].x, pts[a].y - pts[b].y), rigid: true });
      podFeet.set(n.id, legs);
    }
    // Seilzüge bilden: Seilabschnitte über Umlenkungen zu einem durchlaufenden Seil verbinden
    const isGuy = s => s.guy && [s.a, s.b].some(id => byId.get(id).type === 'pod');
    const ropes = segs.filter(s => s.kind !== 'sling' && !isGuy(s));
    const at = id => ropes.filter(s => s.a === id || s.b === id);
    const isRed = n => (REDIR.has(n.type) || n.type === 'ropePt' || (n.type === 'knot' && n.knot === 'dfish')) && !(n.type === 'pulley' && n.pcd);
    const col = x => x.color || 'a';
    // Partnerstrang an einer Umlenkung: bei zwei Strängen der andere, sonst der Strang gleicher Farbe (Doppelrolle, mehrere Seile)
    const partner = (id, sg) => { const n = byId.get(id); if (!isRed(n)) return null; const rs = at(id); if (rs.length === 2) return rs.find(x => x !== sg); const same = rs.filter(x => x !== sg && col(x) === col(sg)); return same.length === 1 ? same[0] : null; };
    const other = (s, id) => (s.a === id ? s.b : s.a);
    const seen = new Set(), chains = [];
    const len = (a, b) => Math.hypot(P.get(a).x - P.get(b).x, P.get(a).y - P.get(b).y);
    const segLen = x => x.len || len(x.a, x.b);
    const origRopes = (id, c) => sc.segments.filter(x => x.kind !== 'sling' && !x.guy && (x.a === id || x.b === id) && (!c || col(x) === c)).length;
    for (const s0 of ropes) {
      if (seen.has(s0.id)) continue;
      seen.add(s0.id);
      let seq = [s0.a, s0.b], sids = [s0.id], slack = !!s0.slack, L = segLen(s0);
      for (const dir of [0, 1]) { // in beide Richtungen verlängern
        let last = s0;
        for (let k = 0; k < 200; k++) {
          const end = dir ? seq[seq.length - 1] : seq[0];
          const nx = partner(end, last);
          if (!nx || seen.has(nx.id)) break;
          last = nx;
          seen.add(nx.id); slack = slack || !!nx.slack; L += segLen(nx);
          const o = other(nx, end);
          if (dir) { seq.push(o); sids.push(nx.id); } else { seq.unshift(o); sids.unshift(nx.id); }
        }
      }
      // Seil endet an einer Umlenkung, deren zweiter Strang fehlt: es rutscht durch und hält nichts
      // Seil endet an einer Umlenkung, deren zweiter Strang (desselben Seils) fehlt: es rutscht durch und hält nichts
      const multiAt = id => origRopes(id) > 2;
      if ([seq[0], seq[seq.length - 1]].some(id => { const n = byId.get(id); if (!isRed(n)) return false; return multiAt(id) ? origRopes(id, col(s0)) >= 2 && at(id).filter(x => col(x) === col(s0)).length < 2 : origRopes(id) >= 2 && at(id).length < 2; })) continue;
      chains.push({ seq, sids, L: L * (slack ? 1.02 : 1), slackStart: slack });
    }
    chains.push(...rigidPod);
    for (const s of segs.filter(s => s.kind === 'sling' || isGuy(s))) chains.push({ seq: [s.a, s.b], sids: [s.id], L: segLen(s) * (s.slack ? 1.02 : 1), slackStart: !!s.slack });
    // Schwerlasttrage: starrer Körper (Kopf-/Fußende und Mitte über feste Abstände gekoppelt)
    for (const b of nodes.filter(n => n.type === 'person' && n.role === 'heavy')) {
      const ends = nodes.filter(e => e.type === 'litterEnd' && e.parent === b.id);
      for (const e of ends) chains.push({ seq: [e.id, b.id], L: len(e.id, b.id), rigid: true });
      if (ends.length === 2) chains.push({ seq: [ends[0].id, ends[1].id], L: len(ends[0].id, ends[1].id), rigid: true });
    }
    // Hindernisse und Boden
    const obst = sc.nodes.filter(n => n.type === 'obstacle').map(o => ({ x0: o.x, x1: o.x + (+o.w || 0), y1: o.y, y0: o.y - (+o.h || 0) }));
    const ground = opt.ground ?? Math.min(...nodes.map(n => n.y), ...obst.map(o => o.y0)) - 4;

    const solveChain = c => {
      const q = c.seq.map(id => P.get(id));
      let C = -c.L; const gr = q.map(() => [0, 0]);
      for (let i = 0; i < q.length - 1; i++) {
        const dx = q[i + 1].x - q[i].x, dy = q[i + 1].y - q[i].y, d = Math.hypot(dx, dy);
        C += d; if (d < 1e-9) continue;
        const ux = dx / d, uy = dy / d;
        gr[i][0] -= ux; gr[i][1] -= uy; gr[i + 1][0] += ux; gr[i + 1][1] += uy;
      }
      if (C <= 0 && !c.rigid) return; // Seil hängt durch (starre Verbindungen wirken in beide Richtungen)
      let den = 0; q.forEach((p, i) => { den += p.w * (gr[i][0] ** 2 + gr[i][1] ** 2); });
      if (den < 1e-12) return;
      const lam = C / den;
      q.forEach((p, i) => { p.x -= lam * p.w * gr[i][0]; p.y -= lam * p.w * gr[i][1]; });
    };
    // Füße: stehen sie nicht auf einem Hindernis, gilt ihre Ausgangshöhe als ebener Boden
    for (const f of feetP) f.floor = obst.some(o => Math.abs(o.y1 - f.fy0) < 0.2 && f.x >= o.x0 - 0.05 && f.x <= o.x1 + 0.05) ? null : f.fy0;
    const collide = p => {
      if (!p.w) return;
      if (p.y < ground) { p.y = ground; p.px = p.x; p.py = p.y; }
      if (p.foot) {
        const top = p.floor != null ? p.floor : null;
        if (top != null && p.y < top) { p.y = top; p.py = top; }
        const onObst = obst.find(o => p.x > o.x0 && p.x < o.x1 && p.y <= o.y1 + 1e-3 && p.y > o.y1 - 0.3);
        if ((top != null && p.y <= top + 1e-3) || onObst) { if (onObst && p.y < onObst.y1) { p.y = onObst.y1; p.py = p.y; } p.x = p.px + (p.x - p.px) * 0.15; } // Haftreibung am Boden
      }
      for (const o of obst) {
        if (p.x > o.x0 && p.x < o.x1 && p.y > o.y0 && p.y < o.y1) {
          const d = [p.x - o.x0, o.x1 - p.x, p.y - o.y0, o.y1 - p.y], k = d.indexOf(Math.min(...d));
          if (k === 0) p.x = o.x0; else if (k === 1) p.x = o.x1; else if (k === 2) p.y = o.y0; else p.y = o.y1;
          p.px = p.x; p.py = p.y; // Aufprall: Bewegung gestoppt
        }
      }
    };
    const list = [...P.values()];
    const y0 = new Map(list.map(p => [p.id, p.y]));
    const frames = [], h = 1 / (fps * sub);
    // Durchhang je Seilabschnitt (m Überlänge): schlaffes Seil wird in der Animation durchhängend gezeichnet, bis es wieder strafft
    const sag = [];
    const snap = () => { const f = {}; for (const p of list) if (p.w) f[p.id] = [p.x, p.y]; frames.push(f);
      const sg = {};
      for (const c of chains) { if (!c.sids || c.slackStart) continue; const q = c.seq.map(id => P.get(id)), ds = []; let cur = 0;
        for (let i = 0; i < q.length - 1; i++) { const d = Math.hypot(q[i + 1].x - q[i].x, q[i + 1].y - q[i].y); ds.push(d); cur += d; }
        const ex = c.L - cur; if (ex > 0.05 && cur > 1e-6) c.sids.forEach((id, i) => { sg[id] = ex * ds[i] / cur; }); }
      sag.push(sg); };
    snap();
    for (let f = 0; f < dur * fps; f++) {
      for (let s = 0; s < sub; s++) {
        for (const p of list) {
          if (!p.w) continue;
          const vx = (p.x - p.px) * damp, vy = (p.y - p.py) * damp;
          p.px = p.x; p.py = p.y; p.x += vx; p.y += vy - g * (p.gf ?? 1) * h * h;
        }
        for (let k = 0; k < iters; k++) { for (const c of chains) solveChain(c); for (const p of list) collide(p); }
      }
      snap();
    }
    const drop = new Map(), trail = new Map();
    for (const p of list) if (p.mass) {
      let mx = 0; const tr = [];
      frames.forEach((fr, i) => { const q = fr[p.id] || [p.x, p.y]; mx = Math.max(mx, y0.get(p.id) - q[1]); if (i % 3 === 0) tr.push(q); });
      drop.set(p.id, mx); trail.set(p.id, tr);
    }
    const last = frames[frames.length - 1], first = frames[0];
    const moved = new Map(list.filter(p => p.mass).map(p => [p.id, Math.hypot((last[p.id] || [0, 0])[0] - (first[p.id] || [0, 0])[0], (last[p.id] || [0, 0])[1] - (first[p.id] || [0, 0])[1])]));
    const hitGround = list.some(p => p.mass && Math.abs(p.y - ground) < 1e-6);
    return { frames, sag, fps, ground, drop, trail, moved, hitGround, podFeet };
  }
  const api = { simulate, ropePoints };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SRHT_SIM = api;
})(typeof self !== 'undefined' ? self : this);
