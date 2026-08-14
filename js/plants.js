/**
 * Pflanzendaten für das Sortierspiel.
 *
 * toxic: true  -> Korb "GIFTIG"   (Giftpflanzen-Poster)
 * toxic: false -> Korb "UNGIFTIG" (Wildkräuter-Tafel)
 * image:       -> Dateiname in /images
 *
 * Fehlt `image`, sucht das Spiel selbst nach images/<slug>.(png|jpg|jpeg|webp).
 * Wird gar nichts gefunden, zeichnet es eine neutrale Platzhalter-Illustration,
 * die die Lösung nicht verrät.
 */
export const PLANTS = [
  // ---------- giftig ----------
  { name: 'Bergahorn',             slug: 'bergahorn',             toxic: true, image: 'bergahorn.png' },
  { name: 'Adlerfarn',             slug: 'adlerfarn',             toxic: true, image: 'adlerfarn.png' },
  { name: 'Blauer Eisenhut',       slug: 'blauer-eisenhut',       toxic: true, image: 'blauer-eisenhut.png' },
  { name: 'Eibe',                  slug: 'eibe',                  toxic: true, image: 'eibe.png' },
  { name: 'Roter Fingerhut',       slug: 'roter-fingerhut',       toxic: true, image: 'roter-fingerhut.png' },
  { name: 'Gefleckter Schierling', slug: 'gefleckter-schierling', toxic: true, image: 'gefleckter-schierling.png' },
  { name: 'Goldregen',             slug: 'goldregen',             toxic: true, image: 'goldregen.png' },
  { name: 'Herbstzeitlose',        slug: 'herbstzeitlose',        toxic: true, image: 'herbstzeitlose.png' },
  { name: 'Jakobskreuzkraut',      slug: 'jakobskreuzkraut',      toxic: true, image: 'jakobskreuzkraut.png' },

  // ---------- ungiftig ----------
  { name: 'Gänseblümchen',               slug: 'gaensebluemchen',              toxic: false, image: 'gaensebluemchen.png' },
  { name: 'Schafgarbe',                  slug: 'schafgarbe',                   toxic: false, image: 'schafgarbe.jpg' },
  { name: 'Wiesen-Sauerampfer',          slug: 'wiesen-sauerampfer',           toxic: false },
  { name: 'Kleiner Wiesenknopf',         slug: 'kleiner-wiesenknopf',          toxic: false, image: 'kleiner-wiesenknopf.png' },
  { name: 'Barbarakraut',                slug: 'barbarakraut',                 toxic: false, image: 'barbarakraut.png' },
  { name: 'Vogelmiere',                  slug: 'vogelmiere',                   toxic: false, image: 'vogelmiere.png' },
  { name: 'Vielstängeliges Schaumkraut', slug: 'vielstaengeliges-schaumkraut', toxic: false, image: 'vielstaengeliges-schaumkraut.png' },
  { name: 'Scharbockskraut',             slug: 'scharbockskraut',              toxic: false, image: 'scharbockskraut.png' },
  { name: 'Spitzwegerich',               slug: 'spitzwegerich',                toxic: false, image: 'spitzwegerich.png' },
  { name: 'Wiesen-Labkraut',             slug: 'wiesen-labkraut',              toxic: false, image: 'wiesen-labkraut.png' },
  { name: 'Knoblauchsrauke',             slug: 'knoblauchsrauke',              toxic: false, image: 'knoblauchsrauke.png' },
  { name: 'Gundermann',                  slug: 'gundermann',                   toxic: false, image: 'gundermann.png' },
  { name: 'Löwenzahn',                   slug: 'loewenzahn',                   toxic: false, image: 'loewenzahn.png' }
];

/** Fisher-Yates – neue, gemischte Kopie der Liste. */
export function shuffled(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
