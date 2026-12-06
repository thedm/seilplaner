# Fehlermeldungen ohne GitHub-Konto

Kleiner Cloudflare Worker: Das Formular „Fehler melden“ in der App schickt die Meldung hierher, der Worker legt sie als Issue in `thedm/seilplaner` an. Es wird nichts gespeichert; die IP-Adresse wird nur flüchtig für die Mengenbegrenzung genutzt und nicht ins Issue geschrieben.

## 1. GitHub-Token anlegen

1. GitHub → Settings → Developer settings → Personal access tokens → **Fine-grained tokens** → *Generate new token*
2. Name: `seilplaner-meldung`, Ablauf nach Wahl (z. B. 1 Jahr – im Kalender notieren)
3. Repository access: **Only select repositories** → `thedm/seilplaner`
4. Permissions → Repository permissions → **Issues: Read and write** (sonst nichts)
5. Token kopieren (wird nur einmal angezeigt)

Optional: im Repository unter *Issues → Labels* die Labels `Fehler` und `ohne Konto` anlegen. Fehlen sie, legt der Worker die Meldung ohne Labels an.

## 2. Worker einrichten (im Browser, ohne Kommandozeile)

1. Kostenloses Konto auf dash.cloudflare.com anlegen
2. **Workers & Pages → Create → Create Worker**, Name `seilplaner-meldung` → *Deploy*
3. **Edit code** → Inhalt von `worker.js` vollständig einfügen → *Deploy*
4. **Settings → Variables and Secrets → Add**
   - `GITHUB_TOKEN` – Typ **Secret** – der Token aus Schritt 1
   - `REPO` – Typ Text – `thedm/seilplaner`
   - `ALLOWED_ORIGINS` – Typ Text – `https://seilplaner.link,https://www.seilplaner.link,https://thedm.github.io`
5. Die Adresse des Workers kopieren (`https://seilplaner-meldung.<konto>.workers.dev`) und in `index.html` bei `REPORT_API` eintragen.

Alternativ mit der Kommandozeile im Ordner `worker/`: `npx wrangler deploy` und `npx wrangler secret put GITHUB_TOKEN`.

## Spam-Schutz

- verstecktes Feld (Honeypot), Formular muss mindestens 4 s offen sein, Mindestlänge
- höchstens 5 Meldungen je IP und Stunde (je Worker-Instanz), optional Cloudflare-Rate-Limit (siehe `wrangler.toml`)
- nur Aufrufe von den erlaubten Adressen (`ALLOWED_ORIGINS`)
- `@`-Erwähnungen und HTML aus Eingaben werden entschärft; Szenario-Links nur von seilplaner.link bzw. thedm.github.io/seilplaner

Reicht das nicht, lässt sich später Cloudflare Turnstile ergänzen.
