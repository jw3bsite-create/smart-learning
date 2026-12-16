/*
 * Härtetest (16.12.2026, Wunsch des Nutzers aus der Verbesserungsliste:
 * „Hardcore-Modus“). Eine Spielart des Fragemodus, also Übung: Antworten
 * tragen `practice`, Termine bleiben beim Planer (Regel 7). Drei Schalter:
 *
 *   Zeitdruck      je Frage eine Uhr; läuft sie ab, wird aufgedeckt, und
 *                  ein leeres Feld zählt als nicht gewusst.
 *   Nur Schwaches  Abfragen mit Rückfällen oder niedriger Behaltens-
 *                  wahrscheinlichkeit — nie Ungesehenes.
 *   Klausur        nur Stapel der jeweils nächsten Klausur eines Fachs.
 *
 * Gewählt wird Umfang und Art, nie einzelne Karten.
 */
import { istNeu, behaltenswahrscheinlichkeit } from "./fsrs.js";
import { naechsteKlausur, stapelDerKlausur } from "./klausuren.js";

export const HAERTE = {
  SCHWACH_UNTER: 0.85,     // Behaltenswahrscheinlichkeit
  SCHWACH_RUECKFAELLE: 2,  // ab so vielen „Nochmal“ gilt eine Abfrage als schwach
  ZEIT_SOCKEL: 4000,       // ms, Lesen und Ansetzen
  ZEIT_JE_ZEICHEN: 180,    // ms, Tippen der Lösung
  ZEIT_MIN: 6000,
  ZEIT_MAX: 30000,
};

/** Ist diese Abfrage schwach? Ungesehenes und Stillgelegtes nie. */
export function istSchwach(zustand, zeit = Date.now(), w = HAERTE) {
  if (!zustand || zustand.gesperrt || istNeu(zustand)) return false;
  if (Math.max(zustand.lapses || 0, zustand.nochmalGesamt || 0) >= w.SCHWACH_RUECKFAELLE) return true;
  return behaltenswahrscheinlichkeit(zustand, zeit) < w.SCHWACH_UNTER;
}

/** Zeit für eine Frage, aus der Länge der erwarteten Antwort. */
export function haerteZeit(antwort = "", w = HAERTE) {
  const n = String(antwort || "").trim().length;
  return Math.round(Math.min(w.ZEIT_MAX, Math.max(w.ZEIT_MIN, w.ZEIT_SOCKEL + n * w.ZEIT_JE_ZEICHEN)));
}

/** Die Stapel der jeweils nächsten Klausur aller Fächer (Menge von Kennungen). */
export function klausurStapel(faecher, stapel, ordner, zeit = Date.now()) {
  const ids = new Set();
  for (const fach of faecher || []) {
    if (!fach || fach.deleted) continue;
    const k = naechsteKlausur(fach, zeit);
    if (!k) continue;
    for (const sid of stapelDerKlausur(k, fach, stapel, ordner)) ids.add(sid);
  }
  return ids;
}
