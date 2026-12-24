/*
 * Die Runde, die auf der Startseite steht, griffbereit für das große Abrufen
 * (Regel 251). Beide zeigen dieselbe Runde. Was schon beantwortet ist, liegt
 * im Schnappschuss (ui/runde.js); solange noch nichts geschah, gibt es keinen,
 * und auch die laufenden Uhren stehen dort nicht. Darum geht der Stand hier
 * unmittelbar mit.
 *
 * Er gilt nur, solange sich am Bestand nichts geändert hat. Sonst könnte eine
 * Karte darin stehen, die inzwischen anderswo beantwortet wurde. Ebenso die
 * Rundengröße: Wer sie in den Einstellungen ändert, beginnt gleich mit ihr.
 *
 * Zurück geht es ebenso: Schließt das große Abrufen, gibt es seinen Stand der
 * Startseite. Aus dem Schnappschuss allein finge die Uhr der Karte dort neu an,
 * und wer gleich nach dem Schließen bewertet, hätte „nur durchgeklickt“. Welche
 * Karte dran ist, sagt aber immer der Schnappschuss (`mitAugenblick`).
 */

import { useSyncExternalStore } from "react";

let bereit = null, zurueck = null;
const gilt = (x, basis, { karten, zustaende, menge }) => Boolean(x) && x.basis === basis && x.menge === menge && x.karten === karten && x.zustaende === zustaende;
const hoerer = new Set();

/** `{ basis, weg, karten, zustaende, menge, stand }`; `stand()` misst erst beim Übernehmen. null: nichts bereit. */
export function bereitlegen(was) {
  const anders = bereit?.weg !== was?.weg;
  bereit = was;
  if (anders) hoerer.forEach((fn) => fn());
}

/** Der Stand für diesen Ort oder null. Mehrfach lesbar, weil React beim Entwickeln doppelt zeichnet. */
export const bereitNehmen = (basis, bestand) => (gilt(bereit, basis, bestand) ? bereit.stand() : null);

/** Vom großen Abrufen beim Schließen: `{ basis, bruecke, stand }` oder null. */
export function zurueckgeben(was) { zurueck = was; }

/** Dasselbe, einmal. */
export function zurueckNehmen() {
  const x = zurueck;
  zurueck = null;
  return x;
}

/** Wohin die Frage führt, die gerade auf der Startseite steht. */
export const bereitWeg = () => bereit?.weg || null;
const hoeren = (fn) => { hoerer.add(fn); return () => hoerer.delete(fn); };
export const useBereitWeg = () => useSyncExternalStore(hoeren, bereitWeg);
