/*
 * Was eine Runde gebracht hat, je Karte in Tagen und nicht in Prozent. Bild und
 * Satz macht daraus core/tauchgang.js.
 */

import { NOTEN, istNeu } from "./fsrs.js";
import { tageBisTermin } from "./lote.js";
import { lerntagBeginn } from "./util.js";
import { flagFuer, wiederInRunde } from "./abruflauf.js";

/** Mehr Linien zeichnet das Ende nicht. */
export const LINIEN_HOECHSTENS = 30;
/** Darüber hält eine Karte „länger als zwei Wochen“. */
export const LANG_AB_TAGEN = 14;

/* `tageBisTermin` nennt alles noch nicht Fällige mindestens einen Tag; hier ist heute noch heute. */
const tage = (zustand, zeit) => (zustand && !istNeu(zustand) && lerntagBeginn(zustand.due) <= lerntagBeginn(zeit) ? 0 : tageBisTermin(zustand, zeit));

/** Je Karte der Stand vor der Runde und danach, in Tagen bis zum Termin. `gezaehlt`: Eine Antwort war nicht zu
 *  schnell. `haelt`: Eine wurde gewertet, und keine war falsch. Nur dann ist es das Verdienst dieser Runde, dass sie sitzt. */
export function rundenLinien(ergebnisse, zustaende = {}, zeit = Date.now(), endeVon = () => Infinity) {
  const je = new Map();
  for (const e of ergebnisse || []) {
    if (!e?.schluessel) continue;
    const jetzt = tage(zustaende[e.schluessel], zeit);
    const alt = je.get(e.schluessel), gezaehlt = !e.zuSchnell || Boolean(alt?.gezaehlt);
    const falsch = e.note === NOTEN.NOCHMAL || Boolean(alt?.falsch);
    const gewertet = (!e.zuSchnell && (e.flag ?? "normal") === "normal") || Boolean(alt?.gewertet);
    je.set(e.schluessel, {
      schluessel: e.schluessel, note: e.note, gezaehlt, falsch, gewertet, haelt: gewertet && !falsch,
      alt: alt ? alt.alt : e.verbucht?.zustand ? tage(e.verbucht.vorher, zeit) : jetzt,
      neu: jetzt, wann: gezaehlt ? standKurz(zustaende[e.schluessel], zeit, endeVon(e.schluessel)) : "nicht gezählt",
    });
  }
  /* Was heute noch einmal kommt, sitzt nicht fester, auch wenn es vorher neu war. */
  return [...je.values()].map((x) => ({ ...x, tiefer: x.haelt && x.neu > Math.max(0, x.alt) }));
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

/* Liegt der Termin hinter der Klausur, für die allein die Karte da ist (222), kommt sie nicht mehr. */
const bisEnde = (due, zeit, ende) => (due >= ende ? "nicht mehr" : terminKurz(due, zeit));

/** Dasselbe für einen Lernstand, der bleibt, wie er ist. */
export const standKurz = (zustand, zeit = Date.now(), ende = Infinity) => (!zustand || istNeu(zustand) ? "noch neu" : bisEnde(zustand.due, zeit, ende));

/**
 * Was unter einer Note steht: wann die Karte danach wirklich wiederkommt. Kommt
 * sie erst in dieser Runde noch einmal und dann an ihrem Termin, steht beides
 * da, das Nähere zuerst: ["am Ende", "18 Tage"]. Nach „Nochmal“ legt erst der
 * nächste Versuch den Termin fest; kommt sie in der Runde nicht mehr, wäre
 * „1 Min.“ falsch.
 *
 * `termin`  ms bis zum Termin nach dieser Note, `stand` der jetzige Lernstand
 * `opt`     wie bei `wiederInRunde`
 * `ende`    ab wann die Karte nicht mehr drankommt (`endeDerKarte`)
 */
export function wannUnterNote(lauf, note, { termin, stand, opt, ende = Infinity }) {
  const { jetzt } = opt, inRunde = wiederInRunde(lauf, note, opt);
  if (flagFuer(lauf, note) !== "normal") return [inRunde || standKurz(stand, jetzt, ende)];
  if (note === NOTEN.NOCHMAL) return [inRunde || tageKurz(Math.floor(termin / 86400000))];
  const dann = bisEnde(jetzt + termin, jetzt, ende);
  return inRunde ? [inRunde, dann] : [dann];
}
