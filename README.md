# QRS.AI – Webseite (Entwurf)

Webseite für **QRS.AI – Quick Recording System AI**, „das erste Stromnetz, das sich selbst prüft“.

Die komplette Seite steckt in **einer Datei: `index.html`**. Dazu gehören:

- **Startseite:** ein Bildschirm ohne Scrollen, mit großem, interaktivem „Puls“ als Animation.
- **Unterseiten:** So funktioniert's, Footprint-Technologie, Leitstand, Leistungen, Einsatzgebiete und Kontakt. Sie öffnen sich über das Menü (Hash-Routing, z. B. `index.html#leitstand`).
- **Interaktive Demos:** Footprint-Erkennung und Leitstand laufen mit Beispieldaten, die auf der Seite als solche gekennzeichnet sind.

## Ansehen / Veröffentlichen

- **Lokal:** `index.html` im Browser öffnen.
- **Vercel / Netlify / GitHub Pages:** Das Repo als statische Seite verbinden. Es gibt keinen Build-Schritt, Einstiegsdatei ist `index.html`.

## Offene Punkte vor dem Livegang

Alle unbekannten Inhalte sind auf der Seite **gestrichelt als Platzhalter** markiert. Im Code stehen sie als `<!-- PLATZHALTER: … -->`, Kontaktdaten im `CONFIG`-Block am Anfang des Skripts.

- [ ] Betreiber der Seite für Impressum, Datenschutz und Footer
- [ ] Ansprechpartner (Name, Funktion, Foto) und Kontaktdaten (E-Mail, Telefon)
- [ ] Showroom: ob es einen gibt, wo und wessen
- [ ] Referenzen: Namen und Details nur nach Freigabe der Kunden
- [ ] Freigabe der Formulierung zu DGUV Vorschrift 3 / TRBS 1201
- [ ] Freigabe der Angabe „Oberschwingungen bis 9 kHz“
- [ ] Begriff „Endverteiler (EVT)“ bestätigen
- [ ] Offizielles Logo (aktuell Wortmarke „QRS.AI“ als Platzhalter)
- [ ] Fotos: 9 Foto-Platzhalter, nur eigenes oder lizenziertes Bildmaterial verwenden
- [ ] Schriften (Saira, Hanken Grotesk) **selbst hosten** statt über Google Fonts laden (DSGVO)
- [ ] Beim Livegang `<meta name="robots" content="noindex, nofollow">` aus `index.html` **entfernen** (verhindert im Entwurf, dass die Seite bei Google auftaucht)

Erledigt: Die Partnernennung (A. Eberle, Bender, INDU Electric Gerber, Schneider Electric, Siemens, Statworx KI Service, Vibrations German Electronic Solutions) ist freigegeben.

## Wichtig: Vertraulichkeit und Bildrechte

- Keine Fotos oder Grafiken aus dem Exposé, dem alten Flyer oder von Screenshots übernehmen. Die Bildrechte sind ungeklärt.
- Nicht auf die Seite gehören: technische Details wie Gerätetypen, Hardware-Aufbau und Funktionsweise des Selbsttests, außerdem Messdaten-Screenshots, Kosten, Markt- und Vertriebsinfos sowie Kunden- und Event-Namen ohne Freigabe.
