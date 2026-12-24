/*
 * Das Ende einer Runde: Linien sinken dorthin, wo die Karten jetzt stehen,
 * dazu ein Satz, was sie gebracht hat. In Tagen, nicht in Prozent.
 */

import { NOTEN } from "./fsrs.js";
import { tageBisTermin } from "./lote.js";
import { zahlwort, gross } from "./startseite.js";

/** Mehr Linien zeichnet das Ende nicht. */
export const LINIEN_HOECHSTENS = 30;
/** Ab hier kommt eine Karte „erst in über zwei Wochen“ wieder. */
export const LANG_AB_TAGEN = 14;

/** Je Karte der Stand vor der Runde und danach, in Tagen bis zum Termin. */
export function rundenLinien(ergebnisse, zustaende = {}, zeit = Date.now()) {
  const je = new Map();
  for (const e of ergebnisse || []) {
    if (!e?.schluessel) continue;
    const jetzt = tageBisTermin(zustaende[e.schluessel], zeit);
    const alt = je.get(e.schluessel);
    je.set(e.schluessel, {
      schluessel: e.schluessel, note: e.note,
      alt: alt ? alt.alt : e.verbucht?.zustand ? tageBisTermin(e.verbucht.vorher, zeit) : jetzt,
      neu: jetzt,
    });
  }
  return [...je.values()].map((x) => ({ ...x, tiefer: x.note !== NOTEN.NOCHMAL && x.neu > x.alt }));
}

/** „18 Tage“ unter einer Linie; noch einmal heute heißt „gleich“. */
export const tageKurz = (tage) => (tage <= 0 ? "gleich" : tage === 1 ? "1 Tag" : tage + " Tage");

/** Ein bis zwei Sätze unter der Überschrift. `uebung`: nichts davon änderte Termine. */
export function rundenSatz(linien, { offen = 0, morgen = 0, uebung = false } = {}) {
  const n = linien.length;
  const anzahl = (k, eins, viele) => gross(zahlwort(k)) + " " + (k === 1 ? "Karte " + eins : "Karten " + viele);
  const rest = offen ? " " + gross(zahlwort(offen)) + (offen === 1 ? " ist" : " sind") + " heute noch dran."
    : morgen ? " Morgen " + (morgen === 1 ? "wartet eine." : "warten " + zahlwort(morgen) + ".") : "";
  if (!n) return rest.trim();
  if (uebung) return anzahl(n, "geübt", "geübt") + ". Deine Termine bleiben, wie sie sind.";
  const tiefer = linien.filter((l) => l.tiefer).length;
  const lange = linien.filter((l) => l.tiefer && l.neu > LANG_AB_TAGEN).length;
  if (n > 12) {
    return anzahl(n, "abgerufen", "abgerufen") + "."
      + (tiefer * 2 > n ? " Die meisten sitzen jetzt fester." : tiefer ? " " + gross(zahlwort(tiefer)) + (tiefer === 1 ? " sitzt" : " sitzen") + " jetzt fester." : "")
      + (offen ? rest : "");
  }
  const satz = lange ? anzahl(lange, "kommt", "kommen") + " erst in über zwei Wochen wieder."
    : tiefer ? anzahl(tiefer, "sitzt", "sitzen") + " jetzt fester."
      : anzahl(n, "abgerufen", "abgerufen") + ", bald kommen sie wieder.";
  return satz + rest;
}
