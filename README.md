# Giftpflanzen sortieren – 3D Drag & Drop

Ein Lernspiel mit [three.js](https://threejs.org/): In der Mitte steht ein Tisch,
darauf zwei Körbe mit den Schildern **GIFTIG** und **UNGIFTIG**. Vor dem Tisch
erscheint nacheinander je eine Pflanzenkarte (2D-Karte im 3D-Raum), die per
Drag & Drop in den richtigen Korb einsortiert werden muss.

## Starten

Die 3D-Modelle dürfen nicht per Doppelklick (`file://`) geladen werden – dafür
braucht es einen kleinen lokalen Webserver:

```bash
npx serve .
# oder
python -m http.server 8000
```

Danach `http://localhost:3000` bzw. `http://localhost:8000` im Browser öffnen.
three.js wird per Import-Map von jsDelivr geladen, beim ersten Start ist also
eine Internetverbindung nötig.

## Bedienung

| Aktion | Eingabe |
| --- | --- |
| Karte ziehen | linke Maustaste / ein Finger |
| Kamera drehen | rechte Maustaste / zwei Finger |
| Zoomen | Mausrad / Pinch |
| Schnellzuordnung | `←` giftig, `→` ungiftig |

## Aufbau

```
index.html          Seite, HUD, Import-Map
css/style.css       Overlays, HUD, Toast
js/main.js          Szene, Spielablauf, Drag & Drop
js/plants.js        Pflanzenliste (Name, slug, giftig ja/nein)
js/textures.js      Kartentexturen + Korbschilder (Canvas)
js/models.js        GLB-Laden, Ausrichten, Ersatzgeometrie
images/             Pflanzenfotos (optional, siehe images/README.md)
wood_table.glb      Tischmodell
bamboo_basket.glb   Korbmodell
```

## Anpassen

* **Pflanzen** ändern/ergänzen: `js/plants.js` – ein Eintrag pro Pflanze.
* **Fotos**: Datei als `images/<slug>.jpg` ablegen, siehe `images/README.md`.
  Ohne Foto wird eine neutrale Platzhalter-Illustration gezeichnet, die die
  Lösung nicht verrät.
* **Größen/Position** von Tisch, Körben und Karten: Konstanten oben in
  `js/main.js` (`TABLE_WIDTH`, `BASKET_WIDTH`, `CARD_W`, `CARD_H`).

Fehlen die GLB-Dateien, baut `js/models.js` automatisch einen einfachen Tisch
und zwei Körbe aus Grundkörpern – das Spiel läuft dann trotzdem.
