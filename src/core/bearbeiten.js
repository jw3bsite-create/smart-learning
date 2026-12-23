/*
 * Was beim Bearbeiten eines Stapels gerechnet wird, ohne Oberfläche: was sich
 * an einer Karte wirklich geändert hat, wohin eine Pfeiltaste führt, wie eine
 * Karte eine Stelle rückt.
 */

import { kartenArt } from "./model.js";

/* Diese Felder sind leer, wenn sie fehlen. */
const LEER_ALS_TEXT = new Set(["hint", "pflicht", "operator"]);

/**
 * Nur, was sich gegenüber der Karte wirklich geändert hat, sonst null. Das
 * bloße Verlassen eines Feldes gäbe der Karte sonst einen neuen Zeitstempel,
 * und mit dem gewönne beim Abgleich ein alter Text gegen die Änderung vom
 * anderen Gerät.
 */
export function echteAenderung(karte, offen) {
  const echt = Object.entries(offen).filter(([feld, wert]) =>
    JSON.stringify(wert) !== JSON.stringify(LEER_ALS_TEXT.has(feld) ? karte[feld] || "" : karte[feld] ?? null));
  return echt.length ? Object.fromEntries(echt) : null;
}

/** Wo die Schreibmarke in einem Feld steht. */
export function markenLage({ value, selectionStart, selectionEnd }) {
  return {
    anfang: selectionStart === 0 && selectionEnd === 0,
    ende: selectionStart === value.length && selectionEnd === value.length,
    ersteZeile: !value.slice(0, selectionStart).includes("\n"),
    letzteZeile: !value.slice(selectionEnd).includes("\n"),
  };
}

/**
 * Wohin eine Pfeiltaste führt. Im Feld gehört sie der Schreibmarke; erst wenn
 * dort nichts mehr zu bewegen ist, geht es weiter: rechts am Ende zur
 * Rückseite und zur nächsten Karte, links am Anfang zurück, hoch und runter
 * aus der ersten und letzten Zeile.
 *
 * Zurück: null oder { schritt, seite, stelle } — `schritt` 0 bleibt auf der
 * Karte.
 */
export function pfeilZiel(taste, seite, lage) {
  const vorn = seite === "vorn";
  if (taste === "ArrowRight" && lage.ende)
    return vorn ? { schritt: 0, seite: "hinten", stelle: "anfang" } : { schritt: 1, seite: "vorn", stelle: "anfang" };
  if (taste === "ArrowLeft" && lage.anfang)
    return vorn ? { schritt: -1, seite: "hinten", stelle: "ende" } : { schritt: 0, seite: "vorn", stelle: "ende" };
  if (taste === "ArrowUp" && lage.ersteZeile) return { schritt: -1, seite, stelle: "ende" };
  if (taste === "ArrowDown" && lage.letzteZeile) return { schritt: 1, seite, stelle: "anfang" };
  return null;
}

/**
 * Eine Stelle nach oben (-1) oder unten (1). Über eine Überschrift hinweg
 * heißt das: in den Abschnitt daneben. null, wenn es nicht weitergeht.
 */
export function verrueckt(folge, kennung, richtung) {
  const von = folge.indexOf(kennung), nach = von + richtung;
  if (von < 0 || nach < 0 || nach >= folge.length) return null;
  const neu = [...folge];
  [neu[von], neu[nach]] = [neu[nach], neu[von]];
  return neu;
}

/** Eine neue Zeile „• “ unter die Rückseite (Kernpunkte, core/kernpunkte.js). */
export function kernpunktDazu(definition) {
  const text = String(definition || "").trimEnd();
  return (text ? text + "\n" : "") + "• ";
}

/** Was in den leeren Feldern einer Kartenart steht. */
export function feldTexte(karte) {
  const art = kartenArt(karte);
  if (art === "aufgabe") return { vorn: "Material und Aufgabe", hinten: "Je Punkt eine Zeile, etwa • (3) nennt zwei Gründe" };
  if (art === "cloze") return { vorn: "Satz mit Lücken, etwa: Wasser enthält {{Wasserstoff}}", hinten: "Zusatz nach dem Aufdecken, wenn du magst" };
  if (art === "mehrschritt") return { vorn: "Aufgabe", hinten: "Ein Schritt je Zeile, etwa ableiten: f'(x) = 2x" };
  return { vorn: "Frage", hinten: "Antwort" };
}

/** Darf „Kernpunkt“ und „Pflichtbegriffe“ an diese Karte? */
export const hatFreieAntwort = (karte) => ["frei", "bild"].includes(kartenArt(karte));
