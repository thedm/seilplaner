/* Seilplaner – eigener QR-Code-Leser (ISO/IEC 18004, Version 1–40), ohne fremde Bibliotheken und ohne Netzwerk.
   Ablauf: Graustufen → lokale Schwelle → Suchmuster (1:1:3:1:1) → Ausrichtung/Perspektive (Homographie + Ausrichtungsmuster)
   → Modulmatrix → Formatinfo → Maske → Codewörter → Reed-Solomon-Korrektur → Segmente (Numerisch, Alphanumerisch, Byte).
   Fehlerkorrektur nach dem bekannten Verfahren (Berlekamp-Massey, Chien-Suche, Forney). */
(function (root) {
  'use strict';
  /* ---------- GF(256), Polynom 0x11D ---------- */
  const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
  for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11D; }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  const mul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);
  const inv = a => EXP[255 - LOG[a]];
  const pow2 = e => EXP[((e % 255) + 255) % 255];
  const pScale = (p, x) => p.map(c => mul(c, x));
  const pAdd = (p, q) => { const r = new Array(Math.max(p.length, q.length)).fill(0); p.forEach((c, i) => { r[i + r.length - p.length] = c; }); q.forEach((c, i) => { r[i + r.length - q.length] ^= c; }); return r; };
  const pMul = (p, q) => { const r = new Array(p.length + q.length - 1).fill(0); for (let j = 0; j < q.length; j++) for (let i = 0; i < p.length; i++) r[i + j] ^= mul(p[i], q[j]); return r; };
  const pEval = (p, x) => { let y = p[0]; for (let i = 1; i < p.length; i++) y = mul(y, x) ^ p[i]; return y; };

  // Reed-Solomon: korrigiert msg (Daten + nsym Prüfwörter) in place; false, wenn nicht korrigierbar
  function rsCorrect(msg, nsym) {
    const synd = [0]; let bad = false;
    for (let i = 0; i < nsym; i++) { const s = pEval(msg, pow2(i)); synd.push(s); if (s) bad = true; }
    if (!bad) return true;
    let loc = [1], old = [1];
    for (let i = 0; i < nsym; i++) {
      const K = i + 1; let d = synd[K];
      for (let j = 1; j < loc.length; j++) d ^= mul(loc[loc.length - 1 - j], synd[K - j]);
      old = old.concat([0]);
      if (d) { if (old.length > loc.length) { const nl = pScale(old, d); old = pScale(loc, inv(d)); loc = nl; } loc = pAdd(loc, pScale(old, d)); }
    }
    while (loc.length && loc[0] === 0) loc.shift();
    const errs = loc.length - 1; if (errs * 2 > nsym) return false;
    const rl = loc.slice().reverse(), pos = [];
    for (let i = 0; i < msg.length; i++) if (pEval(rl, pow2(i)) === 0) pos.push(msg.length - 1 - i);
    if (pos.length !== errs) return false;
    // Forney
    const cpos = pos.map(p => msg.length - 1 - p);
    let eloc = [1]; for (const c of cpos) eloc = pMul(eloc, pAdd([1], [pow2(c), 0]));
    const sr = synd.slice().reverse(), prod = pMul(sr, eloc), evl = prod.slice(prod.length - eloc.length).reverse();
    const X = cpos.map(c => pow2(c));
    for (let i = 0; i < X.length; i++) {
      const xi = inv(X[i]); let lp = 1;
      for (let j = 0; j < X.length; j++) if (j !== i) lp = mul(lp, 1 ^ mul(xi, X[j]));
      if (!lp) return false;
      const y = mul(X[i], pEval(evl.slice().reverse(), xi));
      msg[pos[i]] ^= mul(y, inv(lp));
    }
    for (let i = 0; i < nsym; i++) if (pEval(msg, pow2(i))) return false;
    return true;
  }

  /* ---------- Tabellen ---------- */
  const ECC_PER_BLOCK = [
    [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
    [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
    [-1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
    [-1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30]];
  const NUM_BLOCKS = [
    [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
    [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
    [-1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
    [-1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81]];
  const rawModules = v => { let r = (16 * v + 128) * v + 64; if (v >= 2) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; } return r; };
  const alignPos = v => { if (v === 1) return []; const n = Math.floor(v / 7) + 2, step = v === 32 ? 26 : Math.ceil((v * 4 + 4) / (n * 2 - 2)) * 2, r = [6]; for (let p = v * 4 + 10; r.length < n; p -= step) r.splice(1, 0, p); return r; };
  const MASKS = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, x => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
    (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => x * y % 2 + x * y % 3 === 0,
    (x, y) => (x * y % 2 + x * y % 3) % 2 === 0, (x, y) => ((x + y) % 2 + x * y % 3) % 2 === 0];
  const FB2E = [1, 0, 3, 2]; // Formatbits → Fehlerkorrekturstufe (L, M, Q, H als 0..3)
  const FORMATS = []; // alle 32 gültigen Formatwörter
  for (let d = 0; d < 32; d++) { let rem = d; for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537); FORMATS.push({ d, bits: ((d << 10) | rem) ^ 0x5412 }); }
  const bitCount = x => { let c = 0; while (x) { c += x & 1; x >>>= 1; } return c; };

  /* ---------- Matrix dekodieren ---------- */
  function functionMask(v) {
    const n = v * 4 + 17, F = Array.from({ length: n }, () => new Uint8Array(n));
    const set = (x, y) => { if (x >= 0 && y >= 0 && x < n && y < n) F[y][x] = 1; };
    for (let i = 0; i < n; i++) { set(6, i); set(i, 6); }
    for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) set(cx + dx, cy + dy);
    const ap = alignPos(v), k = ap.length;
    for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) { if ((i === 0 && j === 0) || (i === 0 && j === k - 1) || (i === k - 1 && j === 0)) continue; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(ap[i] + dx, ap[j] + dy); }
    for (let i = 0; i <= 8; i++) { set(8, i); set(i, 8); }
    for (let i = 0; i < 8; i++) { set(n - 1 - i, 8); set(8, n - 1 - i); }
    if (v >= 7) for (let i = 0; i < 18; i++) { const a = n - 11 + i % 3, b = Math.floor(i / 3); set(a, b); set(b, a); }
    return F;
  }
  function readFormat(M) {
    const n = M.length, g = (x, y) => (M[y][x] ? 1 : 0);
    let a = 0, b = 0;
    for (let i = 0; i <= 5; i++) a |= g(8, i) << i;
    a |= g(8, 7) << 6; a |= g(8, 8) << 7; a |= g(7, 8) << 8;
    for (let i = 9; i < 15; i++) a |= g(14 - i, 8) << i;
    for (let i = 0; i < 8; i++) b |= g(n - 1 - i, 8) << i;
    for (let i = 8; i < 15; i++) b |= g(8, n - 15 + i) << i;
    let best = null, bd = 99;
    for (const f of FORMATS) for (const r of [a, b]) { const d = bitCount(f.bits ^ r); if (d < bd) { bd = d; best = f; } }
    return bd <= 3 ? { ecc: FB2E[best.d >> 3], mask: best.d & 7 } : null;
  }
  function decodeMatrix(M) {
    const n = M.length, v = (n - 17) / 4; if (v < 1 || v > 40 || v % 1) return null;
    const fm = readFormat(M); if (!fm) return null;
    const F = functionMask(v), mk = MASKS[fm.mask], raw = Math.floor(rawModules(v) / 8), bits = [];
    for (let right = n - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < n; vert++) for (let j = 0; j < 2; j++) {
        const x = right - j, up = ((right + 1) & 2) === 0, y = up ? n - 1 - vert : vert;
        if (!F[y][x] && bits.length < raw * 8) bits.push((M[y][x] ? 1 : 0) ^ (mk(x, y) ? 1 : 0));
      }
    }
    const cw = []; for (let i = 0; i < raw; i++) { let b = 0; for (let k = 0; k < 8; k++) b = (b << 1) | bits[i * 8 + k]; cw.push(b); }
    // Blöcke entflechten
    const nb = NUM_BLOCKS[fm.ecc][v], ec = ECC_PER_BLOCK[fm.ecc][v], nShort = nb - raw % nb, sLen = Math.floor(raw / nb);
    const blocks = Array.from({ length: nb }, (_, i) => new Array(i < nShort ? sLen : sLen + 1));
    let k = 0;
    for (let i = 0; i < sLen + 1; i++) for (let j = 0; j < nb; j++) { if (i === sLen - ec && j < nShort) continue; if (i < blocks[j].length || (i === sLen && j >= nShort)) { const idx = j < nShort && i > sLen - ec ? i - 1 : i; blocks[j][idx] = cw[k++]; } }
    const data = [];
    for (const blk of blocks) { if (!rsCorrect(blk, ec)) return null; for (let i = 0; i < blk.length - ec; i++) data.push(blk[i]); }
    return { text: parseSegments(data, v), version: v, ecc: 'LMQH'[fm.ecc] };
  }
  function parseSegments(data, v) {
    let p = 0; const rd = n => { let r = 0; for (let i = 0; i < n; i++) { const by = data[p >> 3]; r = (r << 1) | (by === undefined ? 0 : (by >> (7 - (p & 7))) & 1); p++; } return r; };
    const total = data.length * 8, AN = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:', bytes = []; let out = '';
    const flush = () => { if (bytes.length) { out += new TextDecoder().decode(new Uint8Array(bytes)); bytes.length = 0; } };
    const cb = (a, b, c) => (v < 10 ? a : v < 27 ? b : c);
    while (p + 4 <= total) {
      const m = rd(4); if (m === 0) break;
      if (m === 1) { flush(); let c = rd(cb(10, 12, 14)); while (c >= 3) { out += String(rd(10)).padStart(3, '0'); c -= 3; } if (c === 2) out += String(rd(7)).padStart(2, '0'); else if (c === 1) out += String(rd(4)); }
      else if (m === 2) { flush(); let c = rd(cb(9, 11, 13)); while (c >= 2) { const x = rd(11); out += AN[Math.floor(x / 45)] + AN[x % 45]; c -= 2; } if (c) out += AN[rd(6)]; }
      else if (m === 4) { const c = rd(cb(8, 16, 16)); for (let i = 0; i < c; i++) bytes.push(rd(8)); }
      else if (m === 7) { const a = rd(8); if ((a & 0xC0) === 0x80) rd(8); else if ((a & 0xE0) === 0xC0) rd(16); }
      else break;
    }
    flush(); return out;
  }

  /* ---------- Bild → Matrix ---------- */
  function binarize(img) {
    const { width: w, height: h, data } = img, L = new Uint8Array(w * h);
    for (let i = 0, j = 0; i < L.length; i++, j += 4) L[i] = (data[j] * 77 + data[j + 1] * 150 + data[j + 2] * 29) >> 8;
    const I = new Uint32Array((w + 1) * (h + 1));
    for (let y = 0; y < h; y++) { let s = 0; for (let x = 0; x < w; x++) { s += L[y * w + x]; I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + s; } }
    const r = Math.max(8, Math.round(Math.min(w, h) / 16)), B = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) { const y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1); for (let x = 0; x < w; x++) { const x0 = Math.max(0, x - r), x1 = Math.min(w, x + r + 1), s = I[y1 * (w + 1) + x1] - I[y0 * (w + 1) + x1] - I[y1 * (w + 1) + x0] + I[y0 * (w + 1) + x0], m = s / ((x1 - x0) * (y1 - y0)); B[y * w + x] = L[y * w + x] < m * 0.92 - 2 ? 1 : 0; } }
    return { B, w, h };
  }
  const ratioOk = (c, strict) => { const t = c[0] + c[1] + c[2] + c[3] + c[4]; if (t < 7) return 0; const m = t / 7, v = m * (strict ? 0.5 : 0.7); return Math.abs(m - c[0]) < v && Math.abs(m - c[1]) < v && Math.abs(3 * m - c[2]) < 3 * v && Math.abs(m - c[3]) < v && Math.abs(m - c[4]) < v ? t : 0; };
  // Läufe entlang einer Linie durch (cx, cy) in Richtung (dx, dy): 5 Läufe dunkel-hell-dunkel-hell-dunkel, Mitte ist dunkel
  function cross(g, cx, cy, dx, dy, maxC) {
    const { B, w, h } = g, at = (x, y) => (x >= 0 && y >= 0 && x < w && y < h ? B[y * w + x] : -1), c = [0, 0, 0, 0, 0];
    let x = cx, y = cy;
    while (at(x, y) === 1) { c[2]++; x -= dx; y -= dy; }
    if (at(x, y) < 0) return null;
    while (at(x, y) === 0 && c[1] <= maxC) { c[1]++; x -= dx; y -= dy; }
    if (at(x, y) < 0 || c[1] > maxC) return null;
    while (at(x, y) === 1 && c[0] <= maxC) { c[0]++; x -= dx; y -= dy; }
    if (c[0] > maxC) return null;
    x = cx + dx; y = cy + dy;
    while (at(x, y) === 1) { c[2]++; x += dx; y += dy; }
    if (at(x, y) < 0) return null;
    while (at(x, y) === 0 && c[3] <= maxC) { c[3]++; x += dx; y += dy; }
    if (at(x, y) < 0 || c[3] > maxC) return null;
    while (at(x, y) === 1 && c[4] <= maxC) { c[4]++; x += dx; y += dy; }
    if (c[4] > maxC) return null;
    if (!ratioOk(c, false)) return null;
    const off = (c[3] + c[4] + c[2] / 2) - (c[0] + c[1] + c[2] / 2); // Verschiebung der Mitte
    return { c, t: c[0] + c[1] + c[2] + c[3] + c[4], off: off / 2 };
  }
  // Breite eines Suchmusters (7 Module) entlang einer beliebigen Richtung durch seine Mitte
  function widthAlong(g, p, ux, uy) {
    const { B, w, h } = g, at = t => { const x = Math.round(p.x + ux * t), y = Math.round(p.y + uy * t); return x >= 0 && y >= 0 && x < w && y < h ? B[y * w + x] : -1; };
    const lim = p.ms * 12, side = sg => { let t = 0, st = 0; // dunkel → hell → dunkel → hell
      while (Math.abs(t) < lim) { const v = at(t); if (v < 0) return null; if ((st === 0 || st === 2) && v === 0) st++; else if (st === 1 && v === 1) st++; if (st === 3) return Math.abs(t); t += sg * 0.5; }
      return null; };
    const a = side(1), b = side(-1); return a && b ? a + b : null;
  }
  function findFinders(g) {
    const { B, w, h } = g, found = [], step = Math.max(1, Math.floor(h / 400));
    const hit = (c, x, y) => {
      const cx = Math.round(x - c[4] - c[3] - c[2] / 2), mc = c[2] * 2 + 2;
      const v = cross(g, cx, y, 0, 1, mc); if (!v) return;
      const cy = Math.round(y + v.off), hz = cross(g, cx, cy, 1, 0, mc); if (!hz) return;
      const fx = cx + hz.off, cv = cross(g, Math.round(fx), cy, 0, 1, mc); if (!cv) return;
      const fy = cy + cv.off, ms = (hz.t + cv.t) / 14;
      const e = found.find(f => Math.hypot(f.x - fx, f.y - fy) < ms * 3 && Math.abs(f.ms - ms) < ms * 0.6);
      if (e) { e.x = (e.x * e.n + fx) / (e.n + 1); e.y = (e.y * e.n + fy) / (e.n + 1); e.ms = (e.ms * e.n + ms) / (e.n + 1); e.n++; } else found.push({ x: fx, y: fy, ms, n: 1 });
    };
    for (let y = 0; y < h; y += step) {
      const c = [0, 0, 0, 0, 0]; let st = 0;
      for (let x = 0; x <= w; x++) {
        const dark = x < w && B[y * w + x] === 1;
        if (dark) { if (st & 1) st++; c[st]++; continue; }
        if (st & 1) { c[st]++; continue; }
        if (st === 0) { if (c[0] === 0) continue; st = 1; c[1] = 1; continue; }
        if (st === 4) {
          if (ratioOk(c, true)) hit(c, x, y);
          c[0] = c[2]; c[1] = c[3]; c[2] = c[4]; c[3] = 1; c[4] = 0; st = 3; continue;
        }
        st++; c[st] = 1;
      }
    }
    return found;
  }
  function pickTriples(F) {
    const C = F.slice().sort((a, b) => b.n - a.n).slice(0, 12), out = [];
    for (let i = 0; i < C.length; i++) for (let j = i + 1; j < C.length; j++) for (let k = j + 1; k < C.length; k++) {
      const P = [C[i], C[j], C[k]], ms = P.map(p => p.ms);
      if (Math.max(...ms) / Math.min(...ms) > 1.5) continue;
      const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), s = [[d(P[1], P[2]), 0], [d(P[0], P[2]), 1], [d(P[0], P[1]), 2]].sort((a, b) => b[0] - a[0]);
      const [c, a, b] = s.map(q => q[0]); if (Math.abs(a - b) / Math.max(a, b) > 0.35) continue;
      const hyp = Math.hypot(a, b); if (Math.abs(c - hyp) / hyp > 0.2) continue;
      if (a / ms[0] < 12) continue;
      let tl = P[s[0][1]], o = P.filter(p => p !== tl), tr = o[0], bl = o[1];
      if ((tr.x - tl.x) * (bl.y - tl.y) - (tr.y - tl.y) * (bl.x - tl.x) < 0) [tr, bl] = [bl, tr];
      out.push({ tl, tr, bl, score: Math.abs(a - b) / Math.max(a, b) * 0.5 + Math.abs(c - hyp) / hyp * 0.5 + (Math.max(...ms) / Math.min(...ms) - 1) * 0.5 - Math.min(P[0].n, P[1].n, P[2].n) * 0.03 });
    }
    return out.sort((a, b) => a.score - b.score).slice(0, 6);
  }
  // Homographie aus 4 Punktpaaren (src → dst)
  function homography(src, dst) {
    const A = [], bv = [];
    for (let i = 0; i < 4; i++) { const [x, y] = src[i], [u, v] = dst[i]; A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); bv.push(u); A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); bv.push(v); }
    const n = 8; for (let i = 0; i < n; i++) A[i].push(bv[i]);
    for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; [A[c], A[p]] = [A[p], A[c]]; if (Math.abs(A[c][c]) < 1e-12) return null; for (let r = 0; r < n; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let k = c; k <= n; k++) A[r][k] -= f * A[c][k]; } }
    const h = A.map((r, i) => r[n] / r[i]);
    return (x, y) => { const d = h[6] * x + h[7] * y + 1; return [(h[0] * x + h[1] * y + h[2]) / d, (h[3] * x + h[4] * y + h[5]) / d]; };
  }
  // Ausrichtungsmuster um (px, py) suchen: 5×5-Vorlage (dunkle Mitte, heller Ring, dunkler Rand) entlang der Code-Achsen A, B
  function findAlign(g, px, py, A, Bv, rad) {
    const { B, w, h } = g, at = (x, y) => { x = Math.round(x); y = Math.round(y); return x >= 0 && y >= 0 && x < w && y < h ? B[y * w + x] : 0; };
    const ms = Math.hypot(A[0], A[1]), st = Math.max(0.7, ms / 4);
    let best = null, bs = -1;
    for (let dy = -rad; dy <= rad; dy += st) for (let dx = -rad; dx <= rad; dx += st) {
      if (dx * dx + dy * dy > rad * rad) continue;
      const x = px + dx, y = py + dy; let sc = 0;
      for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
        const want = Math.max(Math.abs(i), Math.abs(j)) === 1 ? 0 : 1;
        for (const [a, b] of [[0, 0], [0.25, 0.25], [-0.25, -0.25]]) sc += at(x + (i + a) * A[0] + (j + b) * Bv[0], y + (i + a) * A[1] + (j + b) * Bv[1]) === want ? 1 : 0;
      }
      sc -= Math.hypot(dx, dy) / ms * 0.15;
      if (sc > bs) { bs = sc; best = [x, y]; }
    }
    return bs >= 66 ? best : null; // von 75 möglichen Treffern
  }
  function sampleGrid(g, T, v) {
    const n = v * 4 + 17, ms0 = (Math.hypot(T.tr.x - T.tl.x, T.tr.y - T.tl.y) + Math.hypot(T.bl.x - T.tl.x, T.bl.y - T.tl.y)) / 2 / (n - 7);
    const src = [[3.5, 3.5], [n - 3.5, 3.5], [3.5, n - 3.5]], dst = [[T.tl.x, T.tl.y], [T.tr.x, T.tr.y], [T.bl.x, T.bl.y]];
    const aff = (mx, my) => [T.tl.x + (T.tr.x - T.tl.x) * (mx - 3.5) / (n - 7) + (T.bl.x - T.tl.x) * (my - 3.5) / (n - 7), T.tl.y + (T.tr.y - T.tl.y) * (mx - 3.5) / (n - 7) + (T.bl.y - T.tl.y) * (my - 3.5) / (n - 7)];
    let H = null;
    const A = [(T.tr.x - T.tl.x) / (n - 7), (T.tr.y - T.tl.y) / (n - 7)], Bv = [(T.bl.x - T.tl.x) / (n - 7), (T.bl.y - T.tl.y) / (n - 7)];
    if (v >= 2) { // Ausrichtungsmuster entlang der Diagonale schrittweise suchen; die Abweichung von der affinen Schätzung wächst etwa quadratisch nach außen
      const apd = alignPos(v); let off = [0, 0], cOff = 3.5, far = null;
      for (let t = 1; t < apd.length; t++) {
        const c = apd[t] + 0.5, f = ((c - 3.5) / (cOff - 3.5 || 1)) ** 2, base = aff(c, c), pr = cOff > 3.5 ? [base[0] + off[0] * f, base[1] + off[1] * f] : base;
        const al = findAlign(g, pr[0], pr[1], A, Bv, ms0 * (apd.length === 2 ? Math.min(16, 4 + v / 2) : t === apd.length - 1 ? 8 : 5));
        if (al) { off = [al[0] - base[0], al[1] - base[1]]; cOff = c; far = [c, al]; }
      }
      if (far) H = homography(src.concat([[far[0], far[0]]]), dst.concat([far[1]]));
    }
    if (!H) H = homography(src.concat([[n - 3.5, n - 3.5]]), dst.concat([[T.tr.x + T.bl.x - T.tl.x, T.tr.y + T.bl.y - T.tl.y]]));
    if (!H) return null;
    // lokale Korrektur über alle Ausrichtungsmuster (gewölbte oder schräg fotografierte Codes)
    const ap = alignPos(v), k = ap.length, O = [];
    for (let i = 0; i < k; i++) { O.push([]); for (let j = 0; j < k; j++) {
      const corner = (i === 0 && j === 0) || (i === 0 && j === k - 1) || (i === k - 1 && j === 0);
      if (corner) { O[i].push([0, 0]); continue; }
      const p = H(ap[i] + 0.5, ap[j] + 0.5), f = findAlign(g, p[0], p[1], A, Bv, ms0 * 1.6);
      O[i].push(f ? [f[0] - p[0], f[1] - p[1]] : null);
    } }
    for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) if (!O[i][j]) { const nb = [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]].map(([a, b]) => O[a] && O[a][b]).filter(Boolean); O[i][j] = nb.length ? [nb.reduce((s, q) => s + q[0], 0) / nb.length, nb.reduce((s, q) => s + q[1], 0) / nb.length] : [0, 0]; }
    const cen = ap.map(a => a + 0.5), seg = m => { if (k < 2) return [0, 0]; let s = 0; while (s < k - 2 && m > cen[s + 1]) s++; return [s, Math.max(0, Math.min(1, (m - cen[s]) / (cen[s + 1] - cen[s])))]; };
    const map = (mx, my) => {
      const p = H(mx, my); if (k < 2) return p;
      const [i, fx] = seg(mx), [j, fy] = seg(my), o = (a, b, q) => O[a][b][q];
      const ox = (1 - fx) * (1 - fy) * o(i, j, 0) + fx * (1 - fy) * o(i + 1, j, 0) + (1 - fx) * fy * o(i, j + 1, 0) + fx * fy * o(i + 1, j + 1, 0);
      const oy = (1 - fx) * (1 - fy) * o(i, j, 1) + fx * (1 - fy) * o(i + 1, j, 1) + (1 - fx) * fy * o(i, j + 1, 1) + fx * fy * o(i + 1, j + 1, 1);
      return [p[0] + ox, p[1] + oy];
    };
    const { B, w, h } = g, d = ms0 * 0.18, M = [];
    for (let y = 0; y < n; y++) { const row = []; for (let x = 0; x < n; x++) {
      const [cx, cy] = map(x + 0.5, y + 0.5); let s = 0;
      for (const [a, b] of [[0, 0], [d, 0], [-d, 0], [0, d], [0, -d]]) { const X = Math.round(cx + a), Y = Math.round(cy + b); s += X >= 0 && Y >= 0 && X < w && Y < h ? B[Y * w + X] : 0; }
      row.push(s >= 3);
    } M.push(row); }
    return M;
  }
  // geschätzte Version und Nachbarn probieren (die Schätzung aus dem Abstand der Suchmuster kann um ±1–2 abweichen)
  const readVersion = (g, T, v0) => [v0, v0 - 1, v0 + 1, v0 - 2, v0 + 2].filter(v => v >= 1 && v <= 40);
  function decodeImage(img) {
    const g = binarize(img), F = findFinders(g);
    if (F.length < 3) return null;
    for (const T of pickTriples(F)) {
      const e1 = Math.hypot(T.tr.x - T.tl.x, T.tr.y - T.tl.y), e2 = Math.hypot(T.bl.x - T.tl.x, T.bl.y - T.tl.y);
      const u1 = [(T.tr.x - T.tl.x) / e1, (T.tr.y - T.tl.y) / e1], u2 = [(T.bl.x - T.tl.x) / e2, (T.bl.y - T.tl.y) / e2];
      const wa = [widthAlong(g, T.tl, ...u1), widthAlong(g, T.tr, ...u1)].filter(Boolean), wb = [widthAlong(g, T.tl, ...u2), widthAlong(g, T.bl, ...u2)].filter(Boolean);
      const m1 = wa.length ? wa.reduce((a, b) => a + b) / wa.length / 7 : T.tl.ms, m2 = wb.length ? wb.reduce((a, b) => a + b) / wb.length / 7 : T.tl.ms;
      const d = (e1 / m1 + e2 / m2) / 2; T.ms = (m1 + m2) / 2;
      let dim = Math.round(d) + 7; switch (dim & 3) { case 0: dim++; break; case 2: dim--; break; case 3: dim -= 2; break; }
      for (const v of readVersion(g, T, (dim - 17) / 4)) {
        const M = sampleGrid(g, T, v); if (!M) continue;
        let r = decodeMatrix(M); if (r) return r;
        const Mt = M.map((row, y) => row.map((_, x) => M[x][y])); r = decodeMatrix(Mt); if (r) return r; // gespiegelt
      }
    }
    return null;
  }
  const api = { decodeImage, decodeMatrix, rsCorrect };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SRHT_QRDEC = api;
})(typeof self !== 'undefined' ? self : this);
