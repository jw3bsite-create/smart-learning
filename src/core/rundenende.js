/*
 * Das Ende einer Runde: Linien sinken dorthin, wo die Karten jetzt stehen,
 * dazu ein Satz, was sie gebracht hat. In Tagen, nicht in Prozent.
 */

import { NOTEN, istNeu } from "./fsrs.js";
import { tageBisTermin } from "./lote.js";
import { lerntagBeginn } from "./util.js";
import { zahlwort, gross } from "./startseite.js";
import { flagFuer, wiederInRunde } from "./abruflauf.js";

/** Mehr Linien zeichnet das Ende nicht. */
export const LINIEN_HOECHSTENS = 30;
/** Ab hier kommt eine Karte „erst in über zwei Wochen“ wieder. */
export const LANG_AB_TAGEN = 14;

/** Je Karte der Stand vor der Runde und danach, in Tagen bis zum Termin. `gezaehlt`: Eine Antwort war nicht zu schnell. */
export function rundenLinien(ergebnisse, zustaende = {}, zeit = Date.now()) {
  const je = new Map();
  for (const e of ergebnisse || []) {
    if (!e?.schluessel) continue;
    const jetzt = tageBisTermin(zustaende[e.schluessel], zeit);
    const alt = je.get(e.schluessel), gezaehlt = !e.zuSchnell || Boolean(alt?.gezaehlt);
    je.set(e.schluessel, {
      schluessel: e.schluessel, note: e.note, gezaehlt,
      alt: alt ? alt.alt : e.verbucht?.zustand ? tageBisTermin(e.verbucht.vorher, zeit) : jetzt,
      neu: jetzt, wann: gezaehlt ? standKurz(zustaende[e.schluessel], zeit) : "nicht gezählt",
    });
  }
  return [...je.values()].map((x) => ({ ...x, tiefer: x.note !== NOTEN.NOCHMAL && x.neu > x.alt }));
}

/** „18 Tage“, „5 Monate“, „1,5 Jahre“. */
export function tageKurz(tage) {
  if (tage <= 0) return "heute noch";
  if (tage < 100) return tage === 1 ? "1 Tag" : tage + " Tage";
  return tage < 365 ? Math.round(tage / 30.44) + " Monate" : (tage / 365.25).toFixed(1).replace(".", ",").replace(",0", "") + " Jahre";
}

/** Bis zu einem Termin, auf dem Knopf und am Ende der Runde: „10 Min.“, „heute noch“, „18 Tage“. */
export function terminKurz(due, zeit = Date.now()) {
  const minuten = Math.ceil((due - zeit) / 60000);
  if (minuten > 0 && minuten < 60) return minuten + " Min.";
  return tageKurz(due <= zeit ? 0 : Math.round((lerntagBeginn(due) - lerntagBeginn(zeit)) / 86400000));
}

/** Dasselbe für einen Lernstand, der bleibt, wie er ist. */
export const standKurz = (zustand, zeit = Date.now()) => (!zustand || istNeu(zustand) ? "noch neu" : terminKurz(zustand.due, zeit));

/**
 * Was unter einer Note steht: wann die Karte danach wirklich wiederkommt. Kommt
 * sie erst in dieser Runde noch einmal und dann an ihrem Termin, steht beides
 * da, das Nähere zuerst: ["am Ende", "18 Tage"]. Nach „Nochmal“ legt erst der
 * nächste Versuch den Termin fest; kommt sie in der Runde nicht mehr, wäre
 * „1 Min.“ falsch.
 *
 * `termin`  ms bis zum Termin nach dieser Note, `stand` der jetzige Lernstand
 * `opt`     wie bei `wiederInRunde`
 */
export function wannUnterNote(lauf, note, { termin, stand, opt }) {
  const { jetzt } = opt, inRunde = wiederInRunde(lauf, note, opt);
  if (flagFuer(lauf, note) !== "normal") return [inRunde || standKurz(stand, jetzt)];
  if (note === NOTEN.NOCHMAL) return [inRunde || tageKurz(Math.floor(termin / 86400000))];
  const dann = terminKurz(jetzt + termin, jetzt);
  return inRunde ? [inRunde, dann] : [dann];
}

/** Ein bis zwei Sätze unter der Überschrift. `uebung`: nichts davon änderte Termine. */
export function rundenSatz(alle, { offen = 0, morgen = 0, uebung = false } = {}) {
  const linien = uebung ? alle : alle.filter((l) => l.gezaehlt !== false);
  const n = linien.length;
  const anzahl = (k, eins, viele) => gross(zahlwort(k)) + " " + (k === 1 ? "Karte " + eins : "Karten " + viele);
  const rest = offen ? " " + gross(zahlwort(offen)) + (offen === 1 ? " ist" : " sind") + " heute noch dran."
    : morgen ? " Morgen " + (morgen === 1 ? "wartet eine." : "warten " + zahlwort(morgen) + ".") : "";
  if (!n) return ((alle.length ? anzahl(alle.length, "ging zu schnell und zählt nicht", "gingen zu schnell und zählen nicht") + "." : "") + rest).trim();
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
