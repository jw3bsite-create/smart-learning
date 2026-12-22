/*
 * Der Weg zurück: dorthin, wo man wirklich herkam.
 *
 * Ein fester Zurück-Knopf („zum Stapel", „zu allen Stapeln") führt oft an
 * den falschen Ort. Wer über das Fach Mathematik in einen Stapel geht, will
 * zurück zu Mathematik, nicht zur Liste aller Stapel.
 *
 * Der Browser kennt den Verlauf, verrät ihn aber nicht. Darum schreibt die
 * App an jeden Eintrag, wie tief er liegt, und merkt sich die Wege dazu.
 * Zurück heißt dann: einen Schritt im Verlauf, wenn es einen gibt — sonst
 * der vernünftige Ersatz (etwa nach einem Neuladen der Seite).
 *
 * Diese Datei enthält nur, was sich ohne Browser prüfen lässt: die Liste
 * der Wege und ihre Fortschreibung. Das Anbinden steht in ui/wege.js.
 */

/**
 * Schreibt die Wegliste fort. → neue Liste.
 * `tiefe`  Stelle des jetzigen Eintrags im Verlauf
 * `weg`    der Weg, der jetzt angezeigt wird
 * Ein neuer Eintrag schneidet ab, was dahinter lag — wie im Browser, wo
 * ein neuer Schritt das „Vorwärts" verwirft.
 */
export function fortschreiben(wege, tiefe, weg, { neu = false } = {}) {
  /* Zurück, vor oder neu geladen: Was dahinter liegt, bleibt — sonst gäbe
     es nach dem Zurückgehen kein „Vor“ (seit dem 25.11.2026). */
  const liste = neu ? (wege || []).slice(0, tiefe) : [...(wege || [])];
  liste[tiefe] = weg;
  return liste;
}

/** Der Weg vor dem jetzigen — oder null. */
export function vorheriger(wege, tiefe) {
  if (!Number.isFinite(tiefe) || tiefe <= 0) return null;
  return (wege || [])[tiefe - 1] ?? null;
}
