/* Seilplaner – kompaktes Teilen-Format (Format „C“).
   Szenario → kompaktes JSON (Kurzschlüssel, Indizes statt IDs, Wörterbuch für häufige Bezeichnungen,
   Gerätenamen aus dem Katalog) → deflate-raw → Basis-41 aus dem QR-Alphanumerik-Zeichensatz.
   Die Tabellen unten sind eingefroren: nur am Ende ergänzen, nie umsortieren, sonst brechen alte Links. */
(function (root) {
  'use strict';
  const TYPES = ['anchor', 'pulley', 'karabiner', 'grab', 'arrester', 'device', 'ring', 'load', 'person', 'haul', 'brake', 'end', 'note', 'hazard', 'obstacle', 'pod', 'knot', 'litterEnd', 'ladder', 'ladderPt', 'absorber'];
  const KINDS = ['rope', 'sling'];
  const KEYS = { name: 'N', model: 'M', fixed: 'F', ratio: 'R', mode: 'O', mbs: 'B', role: 'L', mass: 'G', art: 'A', note: 'Z', pcd: 'P', absorber: 'S', motor: 'W', tackle: 'T', ma: 'X', maReal: 'Y', hasPulley: 'H', w: 'J', h: 'K', r: 'Q', dia: 'D', slack: 'U', color: 'C', color2: 'V', pat: 'E', kAxis: 'I' };
  const ENUM = { // Wertelisten für bestimmte Schlüssel
    mode: ['auto', 'locked', 'haul', 'pcd', ''], role: ['rescuer', 'patient', 'both', 'walker', 'heavy']
  };
  const DICT = ['Sicherungsseil', 'Hauptseil', 'Anschlagschlinge', 'Kantenrolle', 'Retter mit Patient', 'Gebäude', 'Bremshand', 'Bremshand Sicherung', 'Kantenschutz Sicherung', 'Sicherungsseil (auslaufend)', 'Anschlag Hauptseil', 'Anschlag Sicherung', 'Absturzkante', 'Dynamikseil', 'Lastseil 1', 'Lastseil 2', 'Hubseil', 'Umlenkkarabiner Bremsseil', 'Last', 'Anschlag Sicherungsseil', 'Höhenretter', 'Arbeitsseil', 'Arbeitsseil (Bremsseite)', 'Verbindung Gerät–Gurt', 'Hauptseil (auslaufend)', 'Hauptseil (Bremsseil)', 'Lose Rolle', 'Rolle + Rücklaufsperre', 'Anschlagpunkt', 'Zugmannschaft', 'Hauptseil (Zugende)', 'Verbindung Klemme–Rolle', 'Tragseil', 'Anschlag Arbeitsseil', 'Sicherungsseil (eingeholt)', 'Arbeitsseil Retter', 'Laufrolle 1', 'Laufrolle 2', 'Retter', 'Patient in Trage', 'Patient (gehfähig, Gurt)', 'Scharfe Kante', 'Steinschlag', 'Stromleitung / Elektrik', 'Wasser / Strömung', 'Feuer / Hitze', 'Instabiler Untergrund', 'Gefahrstoff / Atemgift', 'Verkehr / Maschinen', 'Sonstige Gefahr', 'Mauer / Wand', 'Fels / Gelände', 'Baum', 'Mast / Gerüst', 'Fahrzeug / Maschine', 'Schacht / Behälter', 'Sonstiges', 'Seilende', 'Notiz – antippen zum Bearbeiten', 'Umlenkrolle', 'Karabiner', 'Seilklemme', 'Auffanggerät', 'Riggingplatte', 'Seil', 'Schlinge', 'Festpunkt', 'Anschlag', 'Seilreserve', 'Seilsack / Seilreserve', 'Sicherungsseil läuft schlaff mit (Zweiseiltechnik).'];
  const PHRASES = ['Taktische Grundvariante nach AGBF-Empfehlung „Spezielle Rettung aus Höhen und Tiefen“ (3. Aufl. 2019), Anhang 2 – schematische Darstellung, Werte sind Beispiele.', 'Werte sind Beispiele.', 'Sicherungsseil', 'Hauptseil', 'Einsatzkräfte', 'Anschlagpunkt', 'Flaschenzug', 'Rücklaufsperre', 'Ablassen', 'Aufziehen'];
  const PM = '\u0002', ptx = t => typeof t !== 'string' ? t : PHRASES.reduce((a, p, i) => a.split(p).join(PM + String.fromCharCode(65 + i)), t.split(PM).join('')), untx = t => typeof t !== 'string' ? t : t.replace(/\u0002([A-Z])/g, (_, c) => PHRASES[c.charCodeAt(0) - 65] || '');
  const SET_DEF = { g: 9.81, factor: 1, sf: 10, grid: 0.2, gridV: 2 };
  const META = { title: 't', kind: 'k', date: 'd', place: 'p', lead: 'l', notes: 'n' };
  const BOOL = ['fixed', 'pcd', 'absorber', 'motor', 'tackle', 'hasPulley', 'slack', 'failed', 'guy', 'hobble', 'sideGuys'];
  const ROPE_DIA = 11, MARK = '\u0001';
  const inv = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [v, k]));
  const KEYS_INV = inv(KEYS), META_INV = inv(META);
  const sk = k => KEYS[k] || (/^[A-Z!]/.test(k) ? '!' + k : k), uk = k => KEYS_INV[k] || (k[0] === '!' ? k.slice(1) : k);

  function compact(sc, catName) {
    const ids = new Map(); sc.nodes.forEach((n, i) => ids.set(n.id, i)); sc.segments.forEach((s, i) => { if (!ids.has(s.id)) ids.set(s.id, '~' + i); });
    const ref = v => (typeof v === 'string' && ids.has(v)) ? ['#', ids.get(v)] : v;
    const extras = (o, skip, kindRope) => {
      const e = {};
      for (const [k, v0] of Object.entries(o)) {
        if (skip.includes(k) || v0 === undefined) continue;
        let v = v0;
        if (k === 'name' && typeof v === 'string') {
          const cn = catName(o);
          if (cn && v === cn) continue; // Katalogname → weglassen
          const di = DICT.indexOf(v);
          if (di >= 0) v = di; else { if (cn && v.includes(cn)) v = v.replace(cn, MARK); v = ptx(v); }
        } else if (k === 'dia' && kindRope && v === ROPE_DIA) continue;
        else if (ENUM[k] && ENUM[k].includes(v)) v = ENUM[k].indexOf(v);
        else if (k === 'art' && typeof v === 'string' && DICT.includes(v)) v = DICT.indexOf(v);
        else if (k === 'note' && typeof v === 'string') v = ptx(v);
        else if (typeof v === 'boolean' && BOOL.includes(k)) v = v ? 1 : 0;
        else v = ref(v);
        e[sk(k)] = v;
      }
      if (o.name === undefined && catName(o)) e.N = null; // ausdrücklich ohne Namen
      return e;
    };
    const n = sc.nodes.map(o => { const t = TYPES.indexOf(o.type), r = [t >= 0 ? t : o.type, o.x, o.y], e = extras(o, ['id', 'type', 'x', 'y']); if (Object.keys(e).length) r.push(e); return r; });
    const s = sc.segments.map(o => { const k = KINDS.indexOf(o.kind || 'rope'), r = [ids.get(o.a), ids.get(o.b), k >= 0 ? k : o.kind], e = extras(o, ['id', 'a', 'b', 'kind'], (o.kind || 'rope') === 'rope'); if (Object.keys(e).length) r.push(e); return r; });
    const out = { n, s };
    const m = {}; for (const [k, v] of Object.entries(sc.meta || {})) if (v !== '' && v != null) m[META[k] || '!' + k] = k === 'notes' ? ptx(v) : v; if (Object.keys(m).length) out.m = m;
    const g = {}; for (const [k, v] of Object.entries(sc.settings || {})) if (SET_DEF[k] !== v) g[k] = v; if (Object.keys(g).length) out.g = g;
    for (const [k, v] of Object.entries(sc)) if (!['id', 'meta', 'settings', 'nodes', 'segments'].includes(k)) out['!' + k] = v;
    // Bemaßungen: Bezüge auf Elemente auf die beim Entpacken vergebenen Kennungen (n0, n1, …) umstellen
    if (Array.isArray(sc.dims)) out['!dims'] = sc.dims.map(d => Object.assign({}, d, { pts: d.pts.map(q => { const r = Object.assign({}, q); if (q.n != null) { if (ids.has(q.n) && typeof ids.get(q.n) === 'number') r.n = 'n' + ids.get(q.n).toString(36); else delete r.n; } return r; }) }));
    return out;
  }

  function expand(c, catName) {
    const nid = i => 'n' + i.toString(36), sid = i => 's' + i.toString(36);
    const deref = v => (Array.isArray(v) && v.length === 2 && v[0] === '#') ? (typeof v[1] === 'number' ? nid(v[1]) : sid(+String(v[1]).slice(1))) : v;
    const ext = (o, e, isSeg) => {
      for (const [k0, v0] of Object.entries(e || {})) {
        const k = uk(k0); let v = v0;
        if (k === 'name') continue;
        if (ENUM[k] && typeof v === 'number') v = ENUM[k][v];
        else if (k === 'art' && typeof v === 'number') v = DICT[v];
        else if (k === 'note') v = untx(v);
        else if (BOOL.includes(k) && typeof v === 'number') v = !!v;
        else v = deref(v);
        o[k] = v;
      }
      if (isSeg && (o.kind || 'rope') === 'rope' && o.dia === undefined) o.dia = ROPE_DIA;
      const nv = e && e.N, cn = catName(o);
      if (nv === null) { /* ohne Namen */ }
      else if (nv === undefined) { if (cn) o.name = cn; }
      else if (typeof nv === 'number') o.name = DICT[nv];
      else o.name = untx(cn ? nv.replace(MARK, cn) : nv.replace(MARK, ''));
      return o;
    };
    const nodes = c.n.map((r, i) => ext({ id: nid(i), type: typeof r[0] === 'number' ? TYPES[r[0]] : r[0], x: r[1], y: r[2] }, r[3], false));
    const segments = c.s.map((r, i) => ext({ id: sid(i), a: nid(r[0]), b: nid(r[1]), kind: typeof r[2] === 'number' ? KINDS[r[2]] : r[2] }, r[3], true));
    const meta = { title: '', kind: 'Übung', date: '', place: '', lead: '', notes: '' };
    for (const [k, v] of Object.entries(c.m || {})) meta[META_INV[k] || k.replace(/^!/, '')] = k === 'n' ? untx(v) : v;
    const sc = { meta, settings: Object.assign({}, SET_DEF, c.g || {}), nodes, segments };
    for (const [k, v] of Object.entries(c)) if (k[0] === '!') sc[k.slice(1)] = v;
    return sc;
  }

  // Basis 41 aus dem QR-Alphanumerik-Zeichensatz (ohne Leerzeichen, % und /): 2 Byte → 3 Zeichen
  const B41 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ*+-.:';
  function enc41(u8) {
    let s = '';
    for (let i = 0; i + 1 < u8.length; i += 2) { let v = u8[i] * 256 + u8[i + 1]; s += B41[v % 41]; v = Math.floor(v / 41); s += B41[v % 41] + B41[Math.floor(v / 41)]; }
    if (u8.length % 2) { const v = u8[u8.length - 1]; s += B41[v % 41] + B41[Math.floor(v / 41)]; }
    return s;
  }
  function dec41(s) {
    const val = c => { const i = B41.indexOf(c); if (i < 0) throw new Error('Ungültiges Zeichen im Link'); return i; };
    const out = [];
    for (let i = 0; i < s.length; i += 3) {
      if (i + 2 < s.length) { const v = val(s[i]) + val(s[i + 1]) * 41 + val(s[i + 2]) * 1681; if (v > 65535) throw new Error('Link beschädigt'); out.push(v >> 8, v & 255); }
      else if (i + 1 < s.length) out.push(val(s[i]) + val(s[i + 1]) * 41);
      else throw new Error('Link unvollständig');
    }
    return new Uint8Array(out);
  }

  const api = { compact, expand, enc41, dec41, B41 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SRHT_SHARE = api;
})(typeof self !== 'undefined' ? self : this);
