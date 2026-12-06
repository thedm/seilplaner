/* Seilplaner – Fehlermeldungen ohne GitHub-Konto
 * Cloudflare Worker: nimmt Meldungen aus der App entgegen und legt sie als Issue in thedm/seilplaner an.
 * Geheimnis (per „wrangler secret put GITHUB_TOKEN“ bzw. im Dashboard als „Secret“):
 *   GITHUB_TOKEN  – Fine-grained Token, nur für dieses Repository, Berechtigung „Issues: Read and write“
 * Variablen (wrangler.toml [vars]):
 *   REPO, ALLOWED_ORIGINS (kommagetrennt)
 * Optional: Rate-Limit-Binding „RL“ (siehe wrangler.toml).
 * Es wird nichts gespeichert und keine IP-Adresse ins Issue geschrieben. */

const MAX = { beschreibung: 5000, schritte: 3000, link: 30000, version: 20, geraet: 200 };
const recent = new Map(); // einfache Bremse je Instanz: IP → Zeitstempel der letzten Meldungen

function cors(origin, env) {
  const ok = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
  const h = { 'Vary': 'Origin' };
  if (ok.includes(origin)) Object.assign(h, {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400'
  });
  return { h, allowed: ok.includes(origin) };
}
const json = (obj, status, h) => new Response(JSON.stringify(obj), { status, headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8' }, h) });
// keine @-Erwähnungen, keine HTML-Kommentare/Tags aus Nutzereingaben auslösen
const clean = (s, n) => String(s || '').replace(/\r\n?/g, '\n').slice(0, n).replace(/@/g, '@​').replace(/</g, '&lt;').trim();

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const { h, allowed } = cors(origin, env);
    if (req.method === 'OPTIONS') return new Response(null, { status: allowed ? 204 : 403, headers: h });
    if (req.method !== 'POST') return json({ ok: false, error: 'Nur POST' }, 405, h);
    if (!allowed) return json({ ok: false, error: 'Herkunft nicht erlaubt' }, 403, h);

    let d; try { d = await req.json(); } catch (e) { return json({ ok: false, error: 'Ungültige Daten' }, 400, h); }

    // Spam-Schutz: verstecktes Feld muss leer sein, Formular mindestens 4 s offen, Mindestlänge
    if (d.website) return json({ ok: true, number: 0, url: '' }, 200, h); // Bots nicht merken lassen
    if (!(+d.t >= 4000)) return json({ ok: false, error: 'Bitte etwas mehr Zeit lassen und erneut senden.' }, 429, h);
    const beschreibung = clean(d.beschreibung, MAX.beschreibung);
    if (beschreibung.length < 10) return json({ ok: false, error: 'Bitte den Fehler etwas genauer beschreiben (mind. 10 Zeichen).' }, 400, h);

    // Mengenbegrenzung je IP (die IP wird nur flüchtig im Speicher gehalten, nicht weitergegeben)
    const ip = req.headers.get('CF-Connecting-IP') || '';
    if (env.RL) { const { success } = await env.RL.limit({ key: ip }); if (!success) return json({ ok: false, error: 'Zu viele Meldungen – bitte später erneut versuchen.' }, 429, h); }
    const now = Date.now(), list = (recent.get(ip) || []).filter(x => now - x < 3600e3);
    if (list.length >= 5) return json({ ok: false, error: 'Zu viele Meldungen – bitte später erneut versuchen.' }, 429, h);
    list.push(now); recent.set(ip, list); if (recent.size > 5000) recent.clear();

    const schritte = clean(d.schritte, MAX.schritte);
    let link = String(d.link || '').slice(0, MAX.link).trim();
    if (link && !/^https:\/\/(seilplaner\.link|thedm\.github\.io\/seilplaner)\/[^\s<>"']*$/.test(link)) link = '';
    const version = clean(d.version, MAX.version), geraet = clean(d.geraet, MAX.geraet);

    const title = '[Fehler] ' + String(d.beschreibung).trim().split(/\r?\n/)[0].replace(/\s+/g, ' ').slice(0, 80);
    const body = [
      '_Gemeldet über das Formular in der App (ohne GitHub-Konto)._',
      '', '### Fehlerbeschreibung', '', beschreibung,
      '', '### Link zum Szenario', '', link || '_kein Link_',
      '', '### Schritte zum Nachstellen', '', schritte || '_keine Angabe_',
      '', '### App-Version', '', version || '_unbekannt_',
      '', '### Gerät und Browser', '', geraet || '_unbekannt_'
    ].join('\n');

    const token = String(env.GITHUB_TOKEN || '').trim();
    if (!token) return json({ ok: false, error: 'Im Dienst ist kein GITHUB_TOKEN hinterlegt.' }, 500, h);
    const api = `https://api.github.com/repos/${env.REPO || 'thedm/seilplaner'}/issues`;
    const send = labels => fetch(api, {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + token,
        'Accept': 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'seilplaner-meldung'
      },
      body: JSON.stringify(labels ? { title, body, labels } : { title, body })
    });
    let r = await send(['Fehler', 'ohne Konto']);
    if (r.status === 422 || r.status === 403) r = await send(null); // Labels fehlen oder dürfen nicht angelegt werden
    if (!r.ok) return json({ ok: false, error: r.status === 401 ? 'GitHub lehnt den Token ab (401) – Token prüfen bzw. neu anlegen.' : 'GitHub hat die Meldung nicht angenommen (' + r.status + ')' }, 502, h);
    const iss = await r.json();
    return json({ ok: true, number: iss.number, url: iss.html_url }, 201, h);
  }
};
