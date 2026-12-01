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

/** Steht die Uhr der Erinnerungszeit? Sie misst bis zum Ende des Antwortens. */
export function erinnerungVorbei(phase, { danach = false } = {}) {
  return phase === "aufgedeckt" || (danach && phase === "konfidenz");
}
