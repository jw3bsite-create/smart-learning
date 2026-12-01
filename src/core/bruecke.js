/*
 * Die Brücke aus den Übungsmodi ins Abrufen (M4, Recherche 1.12.2026).
 *
 * Wiedererkennen ist als Übung schwächer als Abruf (g = 0,29 gegen 0,61).
 * Wer eine gute Runde Karteikarten, Lernen oder Test hinter sich hat, bekommt
 * darum genau ein Angebot: die richtig beantworteten Karten, die ohnehin bald
 * dran sind, jetzt echt abzurufen. Nur wenn
 *   - mindestens 80 % richtig waren („Weiß ich“ zählt als richtig) und
 *   - mindestens drei der richtigen Karten heute oder in den nächsten drei
 *     Lerntagen fällig sind.
 *
 * Keine Selbstauswahl (Regel 7): Welche Karten es sind, folgt aus Runde und
 * Plan, nicht aus einer Wahl. Was noch nicht fällig ist, wird im Abrufen als
 * Übung verbucht (wie „vorgezogen“), damit kein Abstand künstlich schrumpft.
 */

import { lerntagBeginn } from "./util.js";
import { istNeu } from "./fsrs.js";

export const BRUECKE_ANTEIL = 0.8;
export const BRUECKE_MINDEST = 3;
export const BRUECKE_TAGE = 3;
const TAG = 86400000;

/**
 * Die Schlüssel (`<karte>:<richtung>`) für das Abrufen, oder [] wenn es kein
 * Angebot gibt. `richtigIds`: Kennungen der richtig beantworteten Karten.
 * `passt(schluessel)`: ob das Abrufen die Karte nehmen würde (Fach,
 * abgehakt, ruhend) — im Kern nicht zu wissen, darum hereingereicht.
 */
export function brueckenSchluessel({
  richtigIds = [], richtig = 0, gesamt = 0, zustaende = {}, jetzt = Date.now(), passt = () => true,
}) {
  if (!gesamt || richtig / gesamt < BRUECKE_ANTEIL) return [];
  const ids = new Set(richtigIds);
  const grenze = lerntagBeginn(jetzt) + (BRUECKE_TAGE + 1) * TAG;
  const schluessel = [];
  const karten = new Set();
  for (const [s, z] of Object.entries(zustaende)) {
    const id = s.slice(0, s.lastIndexOf(":"));
    if (!ids.has(id) || !z || istNeu(z) || z.gesperrt || !(z.due < grenze) || !passt(s)) continue;
    schluessel.push(s);
    karten.add(id);
  }
  return karten.size >= BRUECKE_MINDEST ? schluessel.sort() : [];
}

/** Wie viele Karten (nicht Richtungen) das Angebot umfasst. */
export const brueckenKarten = (schluessel) => new Set(schluessel.map((s) => s.slice(0, s.lastIndexOf(":")))).size;

/** Der Weg ins Abrufen mit genau diesen Karten. */
export const brueckenWeg = (schluessel) => "/abrufen/alle/bruecke/" + schluessel.map(encodeURIComponent).join(",");

/** Ist die Karte noch nicht fällig? Dann zählt ihr Abruf als Übung. */
export const vorgezogen = (zustand, jetzt = Date.now()) => Boolean(zustand && zustand.due > jetzt);
