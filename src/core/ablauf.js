/*
 * Die Reihenfolge je Karte im Abrufen und im Lernsnack.
 *
 * Bisher: Einschätzung → tippen → aufdecken → bewerten.
 * Mit „Einschätzung nach dem Antworten“ (M2, 1.12.2026): tippen →
 * Einschätzung → aufdecken → bewerten. Die Wahl der Einschätzung deckt
 * zugleich auf, so bleibt es bei drei Entscheidungen je Karte.
 *
 * Warum: Ein Urteil über eine schon gegebene Antwort ist genauer als eine
 * Vorhersage, und die Befunde zur Hyperkorrektur („sicher, aber falsch“
 * wird eher berichtigt) beruhen auf dieser nachträglichen Sicherheit.
 *
 * Wiedervorlagen kommen in beiden Fällen ohne Einschätzung (Regel 55).
 * Die Phasen heißen weiter konfidenz | tippen | aufgedeckt.
 */

/** Womit eine Karte beginnt. */
export function startPhase({ danach = false, wiederholung = false } = {}) {
  return danach || wiederholung ? "tippen" : "konfidenz";
}

/** Was nach dem Tippen kommt (Enter, „Aufdecken“, letzter Rechenschritt). */
export function nachTippen({ danach = false, wiederholung = false } = {}) {
  return danach && !wiederholung ? "konfidenz" : "aufgedeckt";
}

/** Was nach der Wahl der Einschätzung kommt. */
export function nachKonfidenz({ danach = false } = {}) {
  return danach ? "aufgedeckt" : "tippen";
}

/*
 * Zurück zur Eingabe (8.12.2026, Wunsch des Nutzers): Fällt einem bei der
 * Einschätzung noch etwas ein, darf man die Antwort weiterschreiben — die
 * Lösung ist ja noch nicht zu sehen, also bleibt es ein Abruf. Nur nach dem
 * Antworten (M2), nie bei einem Rechenweg: Dessen Schritte sind schon geprüft.
 */
export function eingabeWiederOffen(phase, { danach = false, mehrschritt = false } = {}) {
  return danach && phase === "konfidenz" && !mehrschritt;
}

/** Steht die Uhr der Erinnerungszeit? Sie misst bis zum Ende des Antwortens. */
export function erinnerungVorbei(phase, { danach = false } = {}) {
  return phase === "aufgedeckt" || (danach && phase === "konfidenz");
}

/*
 * Hinweise im Abrufen (7.12.2026, Wunsch des Nutzers): erst nach zehn
 * Sekunden sichtbarer Zeit an der Karte, nie vorher — zuerst wird ohne Hilfe
 * versucht. In den Karteikarten (Übung) bleibt der Hinweis sofort da.
 */
export const HINWEIS_NACH_MS = 10000;

/** Darf der Hinweis erscheinen? Nur vor dem Aufdecken; wer ihn schon `gezeigt` bekam, wartet nach dem Neuladen nicht noch einmal. */
export function hinweisFrei({ hinweis, sichtbarMs = 0, phase, gezeigt = false }) {
  return Boolean(hinweis) && phase !== "aufgedeckt" && (gezeigt || sichtbarMs >= HINWEIS_NACH_MS);
}
