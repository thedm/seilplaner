# Seilplaner – PWA

**App öffnen:** https://seilplaner.link/  (weiterhin auch unter https://thedm.github.io/seilplaner/)  
**Instagram:** https://www.instagram.com/seilplaner/  
**Fehler melden:** in der App über den Käfer-Knopf oder direkt unter https://github.com/thedm/seilplaner/issues/new?template=fehlermeldung.yml

Planungswerkzeug für Seilsysteme der Speziellen Rettung aus Höhen und Tiefen (SRHT).

> ## ⚠️ Mit KI erstellt
> **Dieses Projekt fußt auf sehr viel KI-Arbeit.** Programmcode, Rechen- und Simulationsmodell,
> die Recherche und Zusammenstellung der Gerätedaten, die Vorlagen und die Texte wurden überwiegend
> von einer künstlichen Intelligenz (Claude, Anthropic) erzeugt und nur teilweise von Menschen geprüft.
> KI kann Fehler machen, Werte falsch übernehmen oder Zusammenhänge falsch darstellen – auch wenn das
> Ergebnis plausibel aussieht. **Alle Angaben und Ergebnisse müssen unabhängig geprüft werden.**
>
> Der Seilplaner ist eine Planungs- und Ausbildungshilfe, keine Freigabe eines Seilsystems.
> Maßgeblich sind Ausbildung, Gebrauchsanleitungen der Hersteller, Dienstvorschriften und die Beurteilung vor Ort.

## Haftungsausschluss
- Das Projekt beruht zu einem sehr großen Teil auf KI-Arbeit (siehe oben) und ist nicht von Fachleuten vollständig geprüft oder freigegeben.
- Das Rechenmodell ist vereinfacht (statisch, Zeichenebene, ideale Rollen, keine Dynamik- und Sturzlasten, keine Seildehnung).
- Gerätedaten stammen aus öffentlich zugänglichen Herstellerangaben und können unvollständig, veraltet oder falsch übernommen sein. Maßgeblich ist immer die Gebrauchsanleitung des eingesetzten Geräts.
- Die Nutzung erfolgt auf eigene Verantwortung. Eine Haftung für Schäden aus der Nutzung der App oder der angezeigten Ergebnisse ist ausgeschlossen, soweit gesetzlich zulässig.

## Dateien
- index.html – App (Zeichenfläche, Rechner, Szenarien, Bericht)
- sim.js – Bewegungssimulation für die animierte Ausfallprüfung (Position Based Dynamics, qualitativ)
- solver.js – Statik-Löser und Schnellrechner
- devices.js – Gerätekatalog (Abseil-/Sicherungsgeräte, vorkonfektionierte Flaschenzüge, maschinelle Zugeinrichtungen, manuelle Winden (Harken LokHead, Access Winch, Rigging Winch 200/500), Seilklemmen, Auffanggeräte, Karabiner, Riggingplatten) (Herstellerangaben)
- pod.js – Hochpunkte (Arizona Vortex): Einzelteile, Geometrie, Statik am Kopf (Beine/Abspannungen), Herstellerfreigaben, Stückliste
- templates.js – Vorlagen (Ablassen, Z-System 3:1, Y-Verankerung, Seilbahn, Seilzugang) sowie die taktischen Grundvarianten 1–6b nach AGBF-Empfehlung SRHT (Anhang 2), schematisch
- version.json – aktuelle Version und Changelog
- manifest.json, sw.js, icon-*.png – PWA (Installation, Offline-Betrieb)

## Installation als PWA
Ordner auf einen beliebigen HTTPS-Webserver legen (z. B. GitHub Pages, Intranet, Netlify).
Dann im Browser öffnen und „Zum Startbildschirm hinzufügen“ / „App installieren“ wählen.
Lokal testen: `python3 -m http.server` im Ordner, dann http://localhost:8000 öffnen.

## Funktionen
- Zeichenfläche: Anschlagpunkte, Rollen, Karabiner, Seilklemmen, Geräte, Lastverteiler, Lasten,
  Personen (Retter, Patient in Trage, Retter mit Patient, gehfähiger Patient), Zugmannschaft, Notizen
- Abseil-/Sicherungsgerät mit einlaufendem (Lastseite) und auslaufendem Seil (Bremsseite):
  Element „Bremshand / Seilreserve“ am Auslauf, Bremsverhältnis Last : Bremshand (Annahme, Standard 20 : 1)
  oder Betriebsart „blockiert“ (Auslauf unbelastet). Die Kraft auf den Anschlag des Geräts enthält beide Stränge.
- Gerätekatalog (devices.js) mit Herstellerangaben: Petzl I’D S und I’D L, Edelrid Megawatt, Petzl Maestro S/L,
  CMC Clutch (11 und 13 mm), CT Sparrow 200R, Skylotec Sirius, HMS-Karabiner mit (doppeltem) Halbmastwurf, Abseilachter (Petzl HUIT/HUIT ANTIBRULURE, CMC Rescue 8 Alu/Stahl, CT Otto Rescue, Edelrid Rescue 8, Kong Rescue 8) – Seil-Ø, Arbeitslast, Bruchlast, Funktionen, Normen.
  Prüft Last am Gerät, Seildurchmesser und Umlenkung des Bremsseils (I’D am Anschlag, Megawatt > 120 kg); Geräte mit Rolle (Maestro, Clutch) auch im Modus „Aufziehen“.
- Seilklemmen-Katalog: Mittelmann Rettungsklemme uni, Petzl Basic, Croll L, Rescucender, Ascension,
  CMC Capto (11/13 mm), CT Cric, CT Quick’Up+, Edelrid Hand Cruiser – prüft Seil-Ø (EN 567 / EN 12841)
  und Last am Anschlagloch der Klemme.
- Szenario-Modus Halten / Ablassen / Aufziehen: Geräte mit Betriebsart „automatisch“ folgen dem Modus
  (Halten = blockiert, Ablassen = Bremshand, Aufziehen = Rolle bzw. Rücklaufsperre); im Modus Halten ist die
  Zugmannschaft entlastet und Rollen mit Rücklaufsperre halten die Last. Entlastete Stränge werden gestrichelt.
- Reibung an Umlenkungen mit Hersteller-Wirkungsgraden (sonst gekennzeichnete Annahmen), Knoten an Seilenden (Mastwurf, Doppelter Achterknoten, Palstek), Materialliste und Seilbedarf, Mehrfachauswahl mit Kopieren und eigenen Bausteinen, bleibende Bemaßung.
- Teilen ohne Server: der Plan steckt komprimiert im Link bzw. QR-Code. Unter „Szenarien“ liest ein eigener QR-Code-Leser (qrdec.js, ohne fremde Bibliotheken) den Code über die Kamera oder aus einem Foto – komplett offline.
- Versionsnummer in der Kopfzeile mit Update-Prüfung und Changelog.
- Hinweisfenster beim Start: Haftungsausschluss, Marken- und Urheberrechte der Hersteller (vollständige Übersicht), Hinweis zur AGBF-Empfehlung 2019, QR-Code-Marke und Schriftlizenz (abschaltbar, jederzeit über „Hinweise“ erreichbar).
- Ausklappbare Legende der Seile (Farbe, Ø, Abschnitte, Länge, max. Kraft); Seiltabelle im Bericht.
- Seil-Ø gilt für das ganze zusammenhängende Seil (Abschnitte gleicher Farbe über Rollen, Karabiner, Klemmen, Geräte).
- Kraftbeschriftungen lassen sich verschieben (Hilfslinie zum Bezugspunkt, zurücksetzbar).
- Mitlaufende Auffanggeräte (Petzl ASAP, ASAP Lock, Edelrid Fuse) mit zugehörigen Bandfalldämpfern
  (ASAP’SORBER 20/40/AXESS, Defuser S/L/Rescue/Rescue L); prüft Zulassung der Kombination, angeschlagene
  Masse (1 Person / Rettung) und Seil-Ø. Vorlage „Seilzugang mit Auffanggerät“.
- Karabiner-Katalog (Sonderkarabiner Petzl Omni und Edelrid Cupid Steel; Petzl Am’D, William, OK, Vulcan, Oxan; Edelrid HMS Strike, Magnum, Big Bo, Bulletproof,
  Bruce Steel, Steel Oval) mit Material, Form und Bruchlast für Längsachse, Querachse und offenen Schnapper;
  Belastungsart wählbar, Sicherheitsfaktor je Richtung.
- Ausfallsimulation: Elemente/Seile als „ausgefallen“ markieren (Blitz-Werkzeug oder Eigenschaften). Danach tragen
  Sicherungsstränge und Rücklaufsperren mit; eine Lastpfad-Prüfung meldet „Redundanz hält“ oder „Systemversagen“.
  Einzelfehler-Prüfung listet alle Bestandteile, deren Ausfall zum Absturz führt (auch im Bericht). Statisch, ohne Fangstoß.
- Hindernisse (Gebäude, Mauer, Fels, Baum, Mast …) als Rechtecke mit Breite/Höhe
- Gefahren (Absturzkante, scharfe Kante, Steinschlag, Stromleitung …) mit optionalem Gefahrenbereich;
  Seile oder Personen im Gefahrenbereich und Seile durch Hindernisse werden gemeldet.
  Eine eingetragene Maßnahme stuft die Warnung zum Hinweis herab.
- Schnellrechner, Szenarien mit Export/Import, druckbarer Bericht

## Versionen
Die Versionsnummer steht in `index.html` (`APP_VERSION` und `?v=` an den Skript-Einbindungen), in `version.json` (aktuelle Version + Changelog) und im
Cache-Namen in `sw.js`. Bei jedem Release alle drei erhöhen und einen Eintrag im Changelog ergänzen.
Ein Klick auf die Versionsnummer in der Kopfzeile prüft `version.json` und bietet die Aktualisierung an.

## Automatische Prüfung
`node tests/run.js` (ohne Abhängigkeiten, läuft bei jedem Push und Pull Request auf GitHub): von Hand hergeleitete Referenzfälle, Kräfte aller Vorlagen in allen Modi gegen `tests/vorlagen.json`, Lesbarkeit alter Teilen-Links, Versionsnummern und Offline-Dateien. Der Vergleich mit `vorlagen.json` erkennt nur Änderungen, nicht deren Richtigkeit. Nach einer gewollten Änderung: `node tests/run.js --update` und die Unterschiede mit `git diff` prüfen.

## Rechenmodell
Ebene Seitenansicht, statisch. Seile/Schlingen sind reine Zugglieder. Ein Seil, das über
Umlenkrolle oder Karabiner läuft, hat beidseitig dieselbe Kraft (ideal, ohne Reibung).
Seilklemmen trennen die Seilkraft. Gleichgewicht an allen beweglichen Elementen,
Lösung per Ausgleichsrechnung; statische Unbestimmtheit und Ungleichgewicht werden gemeldet.
Reibung nur im Flaschenzug-Rechner (η je Umlenkung). Keine Dynamik-/Sturzlasten –
Zuschlag über den Lastfaktor.
