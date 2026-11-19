# Q.R.S AI – Webseite (Entwurf)

Webseite für **Q.R.S AI – Quick Recording System Artificial Intelligence** (Kundenwunsch 19.11.2026: Name überall und im Logo „Q.R.S AI“; Originallogo mit „QRS“ liegt als `assets/logo/qrs-logo-original.png` bei) – „das erste Stromnetz, das sich selbst prüft“.

## Aufbau

Statische Seiten ohne Build-Schritt, jede mit eigener Adresse:

| Seite | Datei | Adresse |
|---|---|---|
| Startseite (3D-Erlebnis: Stromkabel, Einstieg per Wisch, 8 Stationen) | `index.html` | `/` |
| So funktioniert’s | `so-funktionierts.html` | `/so-funktionierts` |
| Footprint-Technologie (Demo mit Beispieldaten) | `footprint.html` | `/footprint` |
| Leitstand (Simulation mit Beispieldaten, drei Reiter: Vergangenheit, Gegenwart, Zukunft) | `leitstand.html` | `/leitstand` |
| Leistungen (3D-Hero-Bild, vier Rollen als Karten, Ablauf „Was Q.R.S AI misst“, Gutachten-Bericht, Service-Kacheln) | `leistungen.html` | `/leistungen` |
| Einsatzgebiete (3D-Hero, Sprungkacheln, drei Bereiche mit 3D-Dioramen) | `einsatzgebiete.html` | `/einsatzgebiete` |
| Kontakt mit Anfrage-Formular | `kontakt.html` | `/kontakt` (Formular: `/kontakt#anfrage`) |
| Impressum (Firmendaten noch Platzhalter) | `impressum.html` | `/impressum` |
| Datenschutzerklärung (Firmendaten noch Platzhalter) | `datenschutz.html` | `/datenschutz` |

- `assets/site.css` – alle Stile · `assets/site.js` – Header, Menü, Kontaktdaten (`CONFIG`), Hilfsfunktionen
- `assets/reise.js` (Steuerung Startseite), `assets/reise-3d.js` (3D, gebaut aus `src/reise3d.js`), `assets/pulse3d.js` (2D-Rückfall ohne WebGL)
- `assets/pulse.js` (alte 2D-Startseite, derzeit unbenutzt), `journey.js`, `footprint.js`, `leitstand.js` (Reiter „Gegenwart“), `zeitreise.js` (Reiter „Vergangenheit“ und „Zukunft“), `einsatz.js`, `anfrage.js`, `leistungen.js` – Skripte der einzelnen Seiten
- `api/anfrage.js` – Vercel-Funktion, die Formular-Anfragen per E-Mail weiterleitet
- `assets/media/` – Bilder und kurze 3D-Schleifen aus den eigenen 3D-Szenen (z. B. für „So funktioniert’s“), kein Fremdmaterial
- `assets/fonts.css` + `assets/fonts/` – Schriften Saira und Hanken Grotesk, selbst gehostet (SIL Open Font License, keine Verbindung zu Google)
- `vercel.json` – saubere Adressen ohne `.html` (`cleanUrls`)
- Alte Entwurfs-Adressen wie `/#leitstand` leiten automatisch auf die neue Seite um.

## Ansehen / Veröffentlichen

- **Vercel:** Jeder Push auf `main` wird automatisch veröffentlicht (Vorschau: https://qrs-ai.vercel.app).
- **Lokal:** Die Seiten nutzen Adressen wie `/leitstand` – daher über einen kleinen Webserver öffnen (z. B. `npx vercel dev`), nicht per Doppelklick.

## Anfrage-Formular freischalten

Solange keine Empfängeradresse hinterlegt ist, zeigt das Formular nach dem Absenden einen Platzhalter-Hinweis („wird freigeschaltet, sobald die Empfängeradresse feststeht“) – die Eingaben gehen dabei nicht verloren. Zum Freischalten:

1. Konto bei [Resend](https://resend.com) anlegen, API-Schlüssel erzeugen und die Absender-Domain (z. B. `qrs-ai.com`) verifizieren.
2. In Vercel → Projekt → **Settings → Environment Variables** eintragen:
   - `RESEND_API_KEY` – der API-Schlüssel
   - `ANFRAGE_EMPFAENGER` – wer die Anfragen bekommt (mehrere Adressen mit Komma trennen)
   - `ANFRAGE_ABSENDER` – optional, z. B. `QRS Webseite <anfrage@qrs-ai.com>` (ohne verifizierte Domain nur zum Testen geeignet)
3. Neu deployen (Deployments → Redeploy). Danach kommen Anfragen als E-Mail an; „Antworten“ geht direkt an den Absender.

Die Funktion prüft alle Angaben erneut auf dem Server, hat einen versteckten Spam-Schutz (Honeypot) und speichert oder protokolliert keine personenbezogenen Daten.

## Offene Punkte vor dem Livegang

Alle unbekannten Inhalte sind auf der Seite **gestrichelt als Platzhalter** markiert; im Code als `<!-- PLATZHALTER: … -->`, Kontaktdaten im `CONFIG`-Block in `assets/site.js`.

- [ ] Betreiber der Seite: Firmendaten in `impressum.html`, `datenschutz.html` und im Footer eintragen (Seiten stehen, Angaben sind gestrichelte Platzhalter); Firmenname, Telefon und E-Mail zusätzlich im `CONFIG`-Block in `assets/site.js`
- [ ] Verträge zur Auftragsverarbeitung (AVV) mit Vercel und Resend auf den Kunden abschließen; Impressum und Datenschutz vor dem Livegang fachlich prüfen lassen
- [x] Ansprechpartnerin für Anfragen (19.11.2026): Ursula Hotz, Vibrations German Electronic Solutions & Academy – auf /kontakt und in Station 7; das Formular öffnet bis zur Freischaltung eine fertige E-Mail an academy@vibrations-academy.com (Foto noch offen)
- [ ] Showroom (ob es einen gibt, wo, wessen)
- [ ] Referenzen – Namen und Details nur nach Freigabe der Kunden
- [ ] Freigabe der Formulierung zu DGUV Vorschrift 3 / TRBS 1201
- [ ] Freigabe der Angabe „Oberschwingungen bis 9 kHz“
- [ ] Begriff „Endverteiler (EVT)“ bestätigen
- [x] Offizielles Logo eingebaut (Kundenlogo, 06.11.2026): `assets/logo/qrs-logo.png` (Original freigestellt), `qrs-logo.webp`, `qrs-logo-kopfzeile.webp`, Favicons in `assets/`
- [ ] Fotos: Foto-Platzhalter nur mit eigenem oder lizenziertem Bildmaterial füllen
- [ ] Empfängeradresse für das Anfrage-Formular festlegen und das Formular freischalten (siehe oben)
- [ ] Antwortzeit für die Bestätigung nach dem Absenden festlegen (Platzhalter im Formular)
- [x] Datenschutzerklärung enthält Anfrage-Formular und E-Mail-Dienstleister Resend (06.11.2026)
- [x] Schriften (Saira, Hanken Grotesk) selbst gehostet statt über Google Fonts (06.11.2026)
- [ ] Beim Livegang `<meta name="robots" content="noindex, nofollow">` aus **allen** Seiten entfernen (verhindert im Entwurf, dass die Seite bei Google auftaucht)

Erledigt: Partnernennung (A. Eberle, Bender, INDU Electric Gerber, Siemens, Vibrations German Electronic Solutions) ist freigegeben. Schneider Electric und Statworx wurden auf Kundenwunsch entfernt (09.11.2026).

## Wichtig: Vertraulichkeit und Bildrechte

- Keine Fotos oder Grafiken aus dem Exposé, dem alten Flyer oder von Screenshots übernehmen – Bildrechte ungeklärt.
- Nicht auf die Seite: technische Details (Gerätetypen, Hardware-Aufbau, Funktionsweise des Selbsttests), Messdaten-Screenshots, Kosten, Markt-/Vertriebsinfos, Kunden- und Event-Namen ohne Freigabe.
