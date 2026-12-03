/*
 * Verpixeln von Kartenbildern (Wunsch des Nutzers, 01.12.2026).
 *
 * Seit dem 3.12.2026 setzt die Oberfläche keine Pinselstriche mehr, sondern
 * Bildmasken (core/masken.js). Was hier steht, bleibt für Karten, die schon
 * verpixelt wurden: Originale zählen weiter als gebraucht und lassen sich
 * zurückholen.
 *
 * Wer ein Arbeitsblatt abfotografiert, hat die Lösung oft gleich mit im
 * Bild. Mit dem Pinsel lässt sie sich unkenntlich machen — als **neues**
 * Bild. Das Original bleibt in der Ablage und an der Karte vermerkt
 * (`termImageOriginal`, `defImageOriginal`) und lässt sich zurückholen.
 *
 * Wichtig für alles, was Bilder zählt: Auch das Original ist „gebraucht“ —
 * sonst räumte `verwaisteMedien` es weg und der Abgleich ließe es liegen.
 *
 * Gelöscht wird hier nichts sofort: Eine kopierte Karte zeigt auf dieselben
 * Bilder. Was keine Karte mehr braucht, nimmt der Aufräumer
 * (`verwaisteBilderAufraeumen` in media.js).
 */

export const BILDFELDER = { vorn: "termImage", hinten: "defImage" };
export const ORIGINALFELDER = { vorn: "termImageOriginal", hinten: "defImageOriginal" };

/** Alle Bildkennungen einer Karte, samt aufbewahrter Originale. */
export function bilderDerKarte(karte) {
  if (!karte) return [];
  return [karte.termImage, karte.defImage, karte.termImageOriginal, karte.defImageOriginal].filter(Boolean);
}

/**
 * Die Änderung an der Karte, wenn eine Seite verpixelt wurde. Das Original
 * ist das erste Bild vor jedem Verpixeln: Wer zweimal verpixelt, behält das
 * ursprüngliche, nicht das einmal verpixelte.
 */
export function verpixeltSetzen(karte, seite, neueKennung) {
  const feld = BILDFELDER[seite], orig = ORIGINALFELDER[seite];
  return { [feld]: neueKennung, [orig]: karte[orig] || karte[feld] || null };
}

/** Das Original zurückholen; `null`, wenn es keins gibt. */
export function originalZurueck(karte, seite) {
  const feld = BILDFELDER[seite], orig = ORIGINALFELDER[seite];
  return karte[orig] ? { [feld]: karte[orig], [orig]: null } : null;
}

/** Ein neues Bild oder keins: Das Original des alten gilt nicht mehr. */
export function bildErsetzen(seite, kennung) {
  return { [BILDFELDER[seite]]: kennung || null, [ORIGINALFELDER[seite]]: null };
}

/**
 * Wie grob verpixelt wird: Kantenlänge eines Klötzchens in Bildpunkten, an
 * der Bildgröße gemessen, damit es auf großen und kleinen Bildern gleich
 * unkenntlich wirkt.
 */
export function kloetzchen(breite, hoehe, stufe = "mittel") {
  const teiler = { fein: 70, mittel: 45, grob: 25 }[stufe] || 45;
  return Math.max(4, Math.round(Math.max(breite, hoehe) / teiler));
}
