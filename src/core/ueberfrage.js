/*
 * Woher eine Karte kommt, klein über der Frage: Fach und Stapel. Es darf nichts
 * verraten: Steht der Stapelname oder ein Wort daraus in der Lösung, bleibt nur
 * das Fach, und trifft es auch das, gar nichts.
 */

import { normalisiere } from "./text.js";

const AB_BUCHSTABEN = 5;
const glatt = (text) => normalisiere(text, { ohneKlammern: false, ohneArtikel: false });
const stamm = (wort) => wort.slice(0, Math.max(AB_BUCHSTABEN, wort.length - 2));

/** Verrät `name` etwas von der Lösung? Ganze Wörter immer, längere auch gebeugt und in Zusammensetzungen. */
export function verraet(name, loesung) {
  const n = glatt(name), l = glatt(loesung);
  if (!n || !l) return false;
  if ((" " + l + " ").includes(" " + n + " ") || (" " + n + " ").includes(" " + l + " ")) return true;
  const woerter = n.split(/[^\p{L}\p{N}]+/u).filter((w) => w.length >= AB_BUCHSTABEN);
  return woerter.some((w) => l.includes(stamm(w)));
}

/** { fach, stapel } zum Zeigen, was etwas verriete, fehlt; null, wenn nichts bleibt. */
export function herkunft({ fach, stapel, loesung }) {
  const f = fach && !verraet(fach, loesung) ? fach : null, s = stapel?.trim() && !verraet(stapel, loesung) ? stapel.trim() : null;
  return f || s ? { fach: f, stapel: s } : null;
}

/** Kommen die Karten aus mehr als einem Stapel? */
export const ausMehreren = (karten) => new Set(karten.map((k) => k.setId)).size > 1;
