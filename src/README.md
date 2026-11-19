# Quellcode der 3D-Reise

`reise3d.js` enthält die 3D-Szenen der Reise (three.js). Für die Webseite wird die Datei zu
`/assets/reise-3d.js` gebündelt. Das Bündel ist bereits im Repo, die Webseite braucht keinen Build-Schritt.

Neu bauen, nachdem `reise3d.js` geändert wurde:

```bash
mkdir -p /tmp/build3d && cd /tmp/build3d && npm init -y && npm install three@0.187.0 esbuild@0.25
NODE_PATH=/tmp/build3d/node_modules npx esbuild <repo>/src/reise3d.js --bundle --format=esm --minify \
  --target=es2019 --legal-comments=eof --outfile=<repo>/assets/reise-3d.js
```

three.js steht unter der MIT-Lizenz. Der Lizenzhinweis steht am Ende von `assets/reise-3d.js`.
Es werden keine externen Server und keine CDN genutzt.

## Blender-Modelle (`src/blender/`)

`fabrik.py` baut die Fabrik für Station 01 in Blender (läuft auch per MCP im Blender der Kundin/des Teams).
`export_fabrik.py` baut sie im Hintergrund nach und exportiert `fabrik_raw.glb`; danach komprimieren:

```bash
/pfad/zu/blender-python export_fabrik.py          # oder: python mit pip-Paket bpy
npx gltf-transform meshopt fabrik_raw.glb assets/models/fabrik.glb (frühere Station 01, nicht mehr eingebunden)
```

Die Webseite lädt `/assets/models/fabrik.glb (frühere Station 01, nicht mehr eingebunden)` (meshopt-komprimiert, ca. 260 KB). Fenster `Fenster_Halle_*`,
Oberlichter `Oberlicht_*` und `LED_Status` werden auf der Webseite animiert, deshalb diese Namen beibehalten.

### Weitere Modelle (Station 04–06)
- `pumpe.py` → `assets/models/pumpe.glb` (Station 04/05: Kreiselpumpe mit Motor, Kupplungsschutz, Spiralgehäuse, Armaturen, QRS-Sensor)
- `ladepark.py` → `assets/models/ladepark.glb` (Station 04/05: Ladesäule mit Kabel und Elektroauto)
- `maschinen.py` → `assets/models/maschinen.glb` (Station 04/05: Kompressor, Lüftung mit eigenem Rotor `Luefter_Rotor`, Datenspeicher)
- `quelle_land.py` → `assets/models/quelle_land.glb` (Station 02, Teil 1: Landschaft in der Abenddämmerung – Umspannwerk, Solarpark, Dorf mit erleuchteten Fenstern am Ende des Hauptkabels, Bäume, Zaun am Kabelendverschluss; der Abendhimmel ist ein Shader in `reise3d.js`)
- `kraftwerk.py` → `assets/models/kraftwerk.glb` (Station 02: die Energiequelle – zwei Kühltürme, Kessel- und Maschinenhaus mit erleuchteten Fenstern, Schornstein mit Warnlicht `KW_Licht`; die Webseite verkleinert es auf 60 %, rückt es nach hinten und lässt Dampf aufsteigen)
- `kabeltrasse.py` → `assets/models/kabeltrasse.glb` (Station 02, Teil 2: Kabelkeller im Makro-Maßstab – drei Phasen L1/L2/L3 mit pulsierenden QRS-Messklemmen (Beschriftung L1–L3 auf der Webseite), Steuerleitungen, Wand mit Leuchten und Verteilerkasten)
- `glashaus.py` → `assets/models/glashaus.glb` (Station 03: gläsernes Gebäude mit drei Geschossen und rundem Atrium um das Nervennetz, Galerien mit Arbeitsplätzen; Glas wird auf der Webseite durchsichtig, das Gebäude blendet erst beim Herausfahren der Kamera ein)
- `verteilung.py` → `assets/models/verteilung.glb` (Station 03: die Anlage unter dem Nervennetz – Hauptverteilung als Schrankring, vier Unterverteilungen, zwölf Stromkreise mit Geräten, Kabelkanäle als Nervenbahnen; Winkel passend zum Netz)
- `werkhalle.py` → `assets/models/werkhalle.glb` (Station 04/05: Werkhalle als Hintergrund – Schaltschränke mit LED-Leisten `Halle_Schrank_LED_*`, Druckbehälter, Rohrbrücke mit Sammler der Pumpe, Kabelpritsche, Rolltor mit Ladeverteiler, Hochregal, Hallenstrahler mit Leeren `Lampe_*` für die Lichtkegel, Wandlüfter mit Rotor `Luefter_W*_Rotor`, fahrerloses Transportfahrzeug `AGV`; Farben dämpft die Webseite, damit die Maschinen vorne bleiben)
- `leitwarte.py` → `assets/models/leitwarte.glb` (Station 06: Kontrollraum mit Videowand, Pult, sechs Monitoren, Stühlen; Bildschirminhalte zeichnet die Webseite live, Leere `Videowand` und `Monitor_0…5` geben ihre Lage vor. Tablet und Smartphone auf dem Pult baut die Webseite selbst; alle Bildschirme zeigen je nach Reiter Vergangenheit, Gegenwart oder Zukunft)
- `einsatzorte.py` → `assets/models/einsatzorte.glb` (Station 07 „The World of Q.R.S AI“: neun Einsatzorte als Dioramen auf Sechseck-Sockeln – Baustelle, Rechenzentrum, Industrieanlage, Feldlager (Militär), Festivalbühne, Bohrinsel, Messestand, Kreuzfahrtschiff am Kai, Fernsehstudio – mit Zentrale in der Mitte; Wurzeln `Ort_*`, bewegliche Teile und Leuchtpunkte als eigene Knoten, z. B. `TV_Wand`, `TV_OnAir`, `TV_Kamera_*`, `Ind_Roboter`, `Mil_Radar`, `Ship_Blink`. Auf der Webseite lässt sich jeder Ort anklicken)
- `sensor.py` → `assets/models/sensor.glb` (Station 02: aufklappbarer QRS-Sensor)
- `einsatzgebiete.py` → Bilder der Seite „Einsatzgebiete“ aus den Dioramen von `einsatzorte.py`: `python3 einsatzgebiete.py <hero|ver|ind|anf> <datei.png>` → `assets/media/eg-hero.jpg` (Zentrale mit fünf Orten), `eg-ver.jpg` (Festival + TV-Studio), `eg-ind.jpg` (Industrie + Rechenzentrum), `eg-anf.jpg` (Baustelle + Bohrinsel)
- `leistungen.py` → Hero der Seite „Leistungen“ (derzeit Standbild `assets/media/le-fachleute.jpg`, als Video `le-fachleute.mp4` möglich): „Vier Fachleute in einem System“ – Sensor auf Sockel in der Mitte, vier Stationen (Analytiker: Diagramm, Informatiker: Bildschirm mit Ampel, Diagnostiker: Motor mit Lupe, Sicherheitsexperte: Schild), Lichtleitungen mit Lichtpunkten; nichts dreht sich, Schleife 4 s. Rendern mit Eevee über das Python-Modul `bpy`: `python3 leistungen.py <ordner> <von> <bis>` (ein Prozess pro Bild ist am schnellsten), danach mit ffmpeg zu MP4 (H.264, 960 × 540)
- `mast.py` → `assets/models/mast.glb` (Station 02: Hochspannungs-Gittermast, Kabelendverschluss, Hauptkabel, Netzstation)
- `kabel.py` → `assets/models/kabel.glb` (Station 02: abisoliertes Mittelspannungskabel auf Kabelpritsche, Makro)
- `halle.py` → `assets/models/halle.glb` (Station 01: Produktionshalle mit Förderband, Industrieroboter, Hallenlampen)
- `untergrund.py` → `assets/models/untergrund.glb` (Station 01: Bodenplatte, Erde und Kabelnetz unter der Halle)
- Gemeinsame Bausteine: `qrs_lib.py`. Bauen und exportieren: `python build.py <skript> <Sammlung> <ziel.glb>` (mit dem Python-Modul `bpy`), danach `gltf-transform meshopt`.

## Weltkarte (Station 07)

`src/weltkarte.mjs` erzeugt `assets/models/weltkarte.bin` (Punktraster der Landflächen, mittabstandstreue Projektion mit Deutschland in der Mitte, 180° = 40 m; Int16-Paare x·100, z·100). Benötigt die npm-Pakete `world-atlas`, `topojson-client` und `d3-geo`: `node src/weltkarte.mjs` im Ordner mit `node_modules` ausführen.
