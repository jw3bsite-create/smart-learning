/*
 * Wann der Abgleich von sich aus läuft (4.12.2026).
 *
 * Vorher lief er beim Start, 20 s nach einer Änderung und beim Verlassen der
 * App — aber nie beim Zurückkehren. Eine App, die offen bleibt (am PC den
 * ganzen Tag, am iPhone aus dem Hintergrund geholt), holte darum nichts von
 * den anderen Geräten, solange man dort selbst nichts änderte: Am Handy
 * eingetragene Noten fehlten am PC, bis man ihn neu startete.
 *
 * Jetzt zusätzlich:
 *   - beim Zurückkehren, wenn der letzte Abgleich mindestens ZURUECK_NACH her ist,
 *   - im Takt, solange die App sichtbar ist,
 *   - noch einmal gleich danach, wenn während eines laufenden Abgleichs ein
 *     neuer verlangt wurde (sonst ginge die letzte Änderung vor dem Verlassen
 *     erst beim nächsten Öffnen hinaus).
 */

export const ZURUECK_NACH = 30 * 1000;
export const TAKT = 5 * 60 * 1000;

/**
 * Soll aus diesem Anlass abgeglichen werden?
 * @param anlass  "sichtbar" (zurück in der App) | "takt" (Uhr)
 * @param zuletzt Zeit des letzten Abgleichs (Beginn), 0 = noch keiner
 */
export function sollAbgleichen({ anlass, jetzt = Date.now(), zuletzt = 0, sichtbar = true }) {
  if (!sichtbar) return false;
  const her = jetzt - (zuletzt || 0);
  if (anlass === "sichtbar") return her >= ZURUECK_NACH;
  if (anlass === "takt") return her >= TAKT;
  return false;
}

/** Muss nach dem Abgleich neu geladen werden? Nur, wenn etwas kam. */
export function neuLadenNoetig(ergebnis) {
  return !ergebnis || (ergebnis.geholt || 0) > 0 || (ergebnis.bilder || 0) > 0;
}
