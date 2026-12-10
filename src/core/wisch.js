/*
 * Die Rechnung hinter dem Wischen (ui/wischen.js), ohne Browserfenster.
 */

/** Bis hierher ist es noch ein Tippen (Punkte). */
export const ANLAUF = 8;

/* Der Daumen wischt im Bogen: Auch ein deutlich schräger Zug gilt als
   waagrecht. Erst wer klar nach oben oder unten zieht, blättert die Seite. */
const SCHRAEG = 0.8;

/**
 * Waagrecht (true), senkrecht (false) oder noch offen (null). Mit
 * `hoch: true` gibt ein klar nach oben gerichteter Zug "hoch" (Karteikarten:
 * „gewusst, mit Mühe“, 10.12.2026); nach unten blättert die Seite weiter.
 */
export function wischAchse(x, y, anlauf = ANLAUF, { hoch = false } = {}) {
  if (Math.abs(x) < anlauf && Math.abs(y) < anlauf) return null;
  if (Math.abs(x) >= Math.abs(y) * SCHRAEG) return true;
  return hoch && y < 0 ? "hoch" : false;
}

/* Nur die letzten Augenblicke zählen: Wer den Finger erst ruhen lässt und dann
   schnippt, ist schnell — der Mittelwert über den ganzen Zug sagte das nicht. */
const FENSTER = 100;     // Millisekunden
const SCHNELL = 0.3;     // Punkte je Millisekunde
const MINDESTWEG = 24;   // so weit muss auch ein schneller Zug gehen

/** Geschwindigkeit beim Loslassen aus Proben `{ x, t }`, Punkte je ms. */
export function wischTempo(proben, jetzt) {
  const frisch = proben.filter((p) => jetzt - p.t <= FENSTER);
  if (frisch.length < 2) return 0;
  const erste = frisch[0], letzte = frisch[frisch.length - 1];
  /* Mindestens 16 ms: zwei fast gleichzeitige Meldungen wären sonst rasend. */
  return (letzte.x - erste.x) / Math.max(16, letzte.t - erste.t);
}

/**
 * Zählt der Wisch? −1 links, 1 rechts, 0 zurückfedern.
 * Weit genug oder schnell genug — aber nicht, wenn der Finger beim Loslassen
 * schon wieder zurückschnippt (dann hat man es sich anders überlegt).
 */
export function wischRichtung(weg, tempo, schwelle) {
  const richtung = Math.sign(weg);
  if (!richtung) return 0;
  if (Math.sign(tempo) === -richtung && Math.abs(tempo) > SCHNELL / 2) return 0;
  if (Math.abs(weg) >= schwelle) return richtung;
  if (Math.abs(weg) >= MINDESTWEG && Math.sign(tempo) === richtung && Math.abs(tempo) >= SCHNELL) return richtung;
  return 0;
}
