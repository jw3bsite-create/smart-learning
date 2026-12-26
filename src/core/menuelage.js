/*
 * Wohin ein kleines Menü aufklappt: unter seine Taste, sonst darüber. Passt es
 * weder noch, rückt es so weit in den Bildschirm, dass es ganz zu sehen ist.
 *
 * `anker`: die Taste oder die Stelle der Maus, `menue` und `fenster` nur Maße.
 * `rechts`: Die rechten Kanten liegen aufeinander, sonst die linken.
 */

const RAND = 8, ABSTAND = 6;

export function menueLage({ anker, menue, fenster, rechts = true }) {
  const klemme = (x, platz) => Math.max(RAND, Math.min(x, platz - RAND));
  const unten = anker.bottom + ABSTAND, oben = anker.top - ABSTAND - menue.height;
  const passtUnten = unten + menue.height <= fenster.height - RAND, passtOben = oben >= RAND;
  return {
    left: klemme(rechts ? anker.right - menue.width : anker.left, fenster.width - menue.width),
    top: passtUnten ? unten : passtOben ? oben : klemme(unten, fenster.height - menue.height),
  };
}
