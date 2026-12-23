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
 */

import { useSyncExternalStore } from "react";

let bereit = null;
const hoerer = new Set();

/** `{ basis, weg, karten, zustaende, menge, stand }`; `stand()` misst erst beim Übernehmen. null: nichts bereit. */
export function bereitlegen(was) {
  const anders = bereit?.weg !== was?.weg;
  bereit = was;
  if (anders) hoerer.forEach((fn) => fn());
}

/** Der Stand für diesen Ort oder null. Mehrfach lesbar, weil React beim Entwickeln doppelt zeichnet. */
export function bereitNehmen(basis, { karten, zustaende, menge }) {
  return bereit && bereit.basis === basis && bereit.menge === menge && bereit.karten === karten && bereit.zustaende === zustaende ? bereit.stand() : null;
}

/** Wohin die Frage führt, die gerade auf der Startseite steht. */
export const bereitWeg = () => bereit?.weg || null;
const hoeren = (fn) => { hoerer.add(fn); return () => hoerer.delete(fn); };
export const useBereitWeg = () => useSyncExternalStore(hoeren, bereitWeg);
