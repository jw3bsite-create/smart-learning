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

/*
 * Welcher Reiter der Leiste leuchtet (0 Start, 1 Fächer, 2 Abrufen, 3 Stapel,
 * 4 Mehr): der, aus dem man gekommen ist. Ein Stapel aus „Fächer“ bleibt bei
 * „Fächer“. Die Herkunft hängt an jedem Eintrag im Browserverlauf, damit sie
 * auch zurück, vor und nach dem Neuladen stimmt.
 */
const WURZELN = { "/start": 0, "/faecher": 1, "/": 3, "/stapel": 3, "/mehr": 4 };
const NACH_ADRESSE = { start: 0, faecher: 1, fach: 1, abrufen: 2, "": 3, ordner: 3, ohnefach: 3, stapel: 3, suche: 3, aehnlich: 3 };
/* Die Unterseiten von „Mehr“. Jede andere Adresse zeigt die Stapel, also leuchtet auch dieser Reiter. */
for (const a of ["mehr", "einstellungen", "hilfe", "fehler", "papierkorb", "statistik", "kalibrierung", "auswertung", "punkte", "erklaeren", "pruefung", "tutor", "quizlet"]) NACH_ADRESSE[a] = 4;
const bereich = (weg) => weg.split("/").filter(Boolean)[0] || "";

/** Der Reiter nach der Adresse allein, etwa bei einem Link von außen. */
export const reiterNachAdresse = (weg) => NACH_ADRESSE[bereich(weg)] ?? 3;

/** Ob zwei Wege derselbe Eintrag sind: In der Suche steht der Begriff in der Adresse und ändert sich beim Tippen. */
export const derselbeOrt = (a, b) => a === b || (bereich(a) === "suche" && bereich(b) === "suche");

/** Welcher Reiter bei `weg` leuchtet, wenn der Eintrag die Herkunft `herkunft` trägt. */
export function reiterFuer(weg, herkunft) {
  if (bereich(weg) === "abrufen") return 2;
  return WURZELN[weg] ?? herkunft ?? reiterNachAdresse(weg);
}

/**
 * Was ein neuer Eintrag als Herkunft bekommt. `vorige` ist die des Eintrags,
 * von dem man kommt. Das Abrufen reicht sie nur durch: Seiten dahinter sollen
 * nicht beim Anker stehen.
 */
export function herkunftNach(weg, vorige = null) {
  if (bereich(weg) === "abrufen") return vorige;
  return reiterFuer(weg, vorige);
}
