/*
 * Die Stapelseite: in welcher Folge die Karten stehen, was der große Knopf
 * verspricht und was sich seit dem letzten Besuch gesenkt hat. Reine
 * Rechnung; gezeichnet wird in ui/stapel/.
 */

import { gliederung } from "./abschnitte.js";
import { istRelevant, richtungenFuer } from "./model.js";
import { tageBisTermin } from "./lote.js";
import { umfangVon } from "./rundenwahl.js";
import { dranText } from "./warteschlange.js";
import { lerntagBeginn } from "./util.js";

export const KARTEN_FOLGEN = [{ id: "eigen", name: "Der Reihe nach" }, { id: "schwach", name: "Schwächste zuerst" }];
export const ALPHABETISCH = "alphabetisch";
/** So viele Karten stehen da, bevor man alle aufklappt. */
export const ERST_ZEIGEN = 8;
export const AM_PC_ZEIGEN = 60;
/** Mehr nimmt der Knopf auf der Stapelseite nicht auf einmal. */
const KNOPF_HOECHSTENS = 20;

/** Tage bis zum Termin der schwächsten Richtung; −1 nie gesehen, null ohne Richtung (Aufgaben). */
export function kartenTage(karte, zustaende, stapel, zeit = Date.now()) {
  const alle = richtungenFuer(karte, stapel).map((r) => tageBisTermin(zustaende[karte.id + ":" + r], zeit));
  return alle.length ? Math.min(...alle) : null;
}

/* Fälliges ist am schwächsten, dann Ungesehenes, dann nach Tagen. */
const schwaeche = (tage) => (tage === null ? Infinity : tage < 0 ? 0.5 : tage);

/**
 * Die Karten in der gewählten Folge, ohne abgehakte und ohne die, die noch
 * auf ihre Durchsicht warten: `{ eintraege, karten, heraus }`. In der eigenen Folge stehen die
 * Überschriften mit in `eintraege` (core/abschnitte.js).
 */
export function kartenFolge({ karten, abschnitte = [], folge = "eigen", nurMarkierte = false, zustaende = {}, stapel, zeit = Date.now() }) {
  const dabei = karten.filter((k) => !k.deleted && istRelevant(k));
  const heraus = karten.filter((k) => !k.deleted && !k.wartet && !istRelevant(k));
  const liste = nurMarkierte ? dabei.filter((k) => k.starred) : dabei;
  if (folge === "eigen" && !nurMarkierte) {
    const eintraege = gliederung(liste, abschnitte);
    return { eintraege, karten: eintraege.filter((e) => e.art === "karte").map((e) => e.karte), heraus, gegliedert: true };
  }
  const sortiert = [...liste];
  if (folge === ALPHABETISCH) sortiert.sort((a, b) => (a.term || "").localeCompare(b.term || "", "de"));
  else if (folge === "schwach") {
    const wert = new Map(liste.map((k) => [k.id, schwaeche(kartenTage(k, zustaende, stapel, zeit))]));
    sortiert.sort((a, b) => wert.get(a.id) - wert.get(b.id));
  }
  return { eintraege: sortiert.map((karte) => ({ art: "karte", karte })), karten: sortiert, heraus, gegliedert: false };
}

/** Dieselbe Folge, aber mit dieser Karte zuerst (am PC die eben angelegte). */
export function nachVorn(folge, kennung) {
  const i = folge.eintraege.findIndex((e) => e.karte?.id === kennung);
  if (i < 1) return folge;
  const eintraege = [folge.eintraege[i], ...folge.eintraege.slice(0, i), ...folge.eintraege.slice(i + 1)];
  return { ...folge, eintraege, karten: eintraege.filter((e) => e.karte).map((e) => e.karte) };
}

/** Die ersten `n` Karten samt den Überschriften darüber. */
export function anfangDavon(eintraege, n) {
  let karten = 0;
  const bis = eintraege.findIndex((e) => e.art === "karte" && (karten += 1) > n);
  if (bis < 0) return eintraege;
  /* Eine Überschrift ganz am Ende hätte nichts mehr unter sich. */
  let ende = bis;
  while (ende > 0 && eintraege[ende - 1].art !== "karte") ende -= 1;
  return eintraege.slice(0, ende);
}

/**
 * Der große Knopf: `{ text, menge }`. Er hält, was er sagt — alles Fällige
 * dieses Stapels, bei sehr viel eine große Runde.
 */
export function abrufKnopf(heute) {
  if (!heute) return { text: "Noch eine Runde", menge: null };
  if (heute === 1) return { text: "Eine Karte abrufen", menge: "frei" };
  if (heute <= KNOPF_HOECHSTENS) return { text: heute + " Karten abrufen", menge: "frei" };
  return { text: umfangVon("gross") + " von " + heute + " Karten abrufen", menge: "gross" };
}

/** Wann die nächste Karte wiederkommt, wenn heute nichts wartet. `naechste`: ihr Termin oder null. */
export function naechsterSatz(naechste, zeit = Date.now()) {
  if (!naechste) return "";
  const tage = Math.max(1, Math.round((lerntagBeginn(naechste) - lerntagBeginn(zeit)) / 86400000));
  return "Heute ist hier nichts fällig. Die nächste Karte kommt " + (tage === 1 ? "morgen." : "in " + tage + " Tagen.");
}

/**
 * Der Satz unter dem großen Knopf: woraus seine Zahl besteht, sobald neue
 * Karten dabei sind, und wann es weitergeht, wenn heute nichts wartet.
 */
export const knopfSatz = ({ heute, faellig, neu, naechste }, zeit = Date.now()) =>
  (heute ? (neu ? dranText({ faellig, neu }) : "") : naechsterSatz(naechste, zeit));

/** Welche Linien seit dem letzten Besuch tiefer hängen, in ihrer Folge. */
export function gesunken(vorher, lote) {
  if (!vorher) return [];
  return lote.filter((l) => vorher.has(l.id) && l.laenge > vorher.get(l.id) + 0.001).map((l) => l.id);
}

/** Welche Karte unter dem Finger liegt: `anteil` 0–1 der Breite zwischen den Rändern. */
export const karteBei = (anteil, zahl) => Math.max(0, Math.min(zahl - 1, Math.round(anteil * (zahl - 1))));
