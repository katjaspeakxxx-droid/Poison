# Pflanzenfotos

Jedes Bild ist in [`js/plants.js`](../js/plants.js) über das Feld `image`
direkt mit seiner Pflanze verknüpft. Ist dort kein `image` eingetragen, sucht
das Spiel selbst nach `images/<slug>.png|jpg|jpeg|webp`. Wird gar nichts
gefunden, zeichnet es eine neutrale Platzhalter-Illustration, die die Lösung
nicht verrät.

Format: Hochkant (die Karten sind auf ca. 4:5 bis 2:3 ausgelegt). Die Fotos
werden vollständig gezeigt – freie Ränder füllt das Spiel mit einer unscharfen
Version desselben Bildes, es wird also nichts abgeschnitten.

Dateinamen bitte klein schreiben: Webserver unterscheiden Groß-/Kleinschreibung.

## Giftig

| Datei | Pflanze | Status |
| --- | --- | --- |
| `bergahorn.png` | Bergahorn | ✔ |
| `adlerfarn.png` | Adlerfarn | ✔ |
| `blauer-eisenhut.png` | Blauer Eisenhut | ✔ |
| `eibe.png` | Eibe | ✔ |
| `roter-fingerhut.png` | Roter Fingerhut | ✔ |
| `gefleckter-schierling.png` | Gefleckter Schierling | ✔ |
| `goldregen.png` | Goldregen | ✔ |
| `herbstzeitlose.png` | Herbstzeitlose | ✔ |
| `jakobskreuzkraut.png` | Jakobskreuzkraut | ✔ |

## Ungiftig

| Datei | Pflanze | Status |
| --- | --- | --- |
| `gaensebluemchen.png` | Gänseblümchen | ✔ |
| `schafgarbe.jpg` | Schafgarbe | ✔ |
| `wiesen-sauerampfer.png` | Wiesen-Sauerampfer | **fehlt noch** |
| `kleiner-wiesenknopf.png` | Kleiner Wiesenknopf | ✔ |
| `barbarakraut.png` | Barbarakraut | ✔ |
| `vogelmiere.png` | Vogelmiere | ✔ |
| `vielstaengeliges-schaumkraut.png` | Vielstängeliges Schaumkraut | ✔ |
| `scharbockskraut.png` | Scharbockskraut | ✔ |
| `spitzwegerich.png` | Spitzwegerich | ✔ |
| `wiesen-labkraut.png` | Wiesen-Labkraut | ✔ |
| `knoblauchsrauke.png` | Knoblauchsrauke | ✔ |
| `gundermann.png` | Gundermann | ✔ |
| `loewenzahn.png` | Löwenzahn | ✔ |

Zum Ergänzen von `wiesen-sauerampfer`: Bild hier ablegen und in
`js/plants.js` bei der Pflanze `image: 'wiesen-sauerampfer.png'` eintragen –
oder den Dateinamen einfach passend zum `slug` wählen, dann findet das Spiel
es von allein.

## Hinweis zur Dateigröße

Die Bilder sind aktuell ca. 1000 × 1500 px und je ~2 MB. Lokal ist das kein
Problem. Für den Einsatz im Netz lohnt es sich, sie auf ca. 700 × 1050 px zu
verkleinern und als JPG/WebP zu speichern – das spart rund 90 % Ladezeit.
