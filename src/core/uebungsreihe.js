/*
 * Eine Reihe von Fragen, der Reihe nach beantwortet: Schreiben,
 * Buchstabieren, Fragen, Vorab. Ohne Oberfläche und ohne Bestand; jede
 * Funktion gibt eine neue Reihe zurück.
 *
 * Was falsch war, kommt am Ende noch einmal, bis es sitzt (`wieder`). Am
 * Ende zählt je Karte der erste Versuch: „auf Anhieb gewusst“.
 */

import { fortschrittAnteil, inStuecke } from "./fortschritt.js";

/** `aufgaben`: [{ karte, richtung, … }] in ihrer Folge. */
export function reiheBeginnen(aufgaben, { wieder = false } = {}) {
  return { wieder, stelle: 0, fertig: false, urteile: [],
    aufgaben: aufgaben.map((a, i) => ({ ...a, schluessel: a.karte.id + ":" + a.richtung + ":" + i })) };
}

/** Karten für eine Richtung; „beide“ wechselt sich ab. */
export const inRichtung = (karten, richtung) => karten.map((karte, i) => ({ karte, richtung: richtung === "beide" ? (i % 2 ? "dt" : "td") : richtung }));

export const aufgabeJetzt = (r) => (r && !r.fertig ? r.aufgaben[r.stelle] || null : null);

/** Das Urteil über die Aufgabe, die gerade dran ist. */
export function werten(r, richtig) {
  const a = aufgabeJetzt(r);
  if (!a) return r;
  return { ...r, urteile: [...r.urteile, { schluessel: a.karte.id, richtig }],
    aufgaben: !richtig && r.wieder ? [...r.aufgaben, { ...a, wiederholung: true, schluessel: a.schluessel + ":w" }] : r.aufgaben };
}

/** Das letzte Urteil war falsch und doch richtig: Dann fällt auch die Wiederholung weg. */
export function dochRichtig(r) {
  const a = aufgabeJetzt(r);
  if (!a || !r.urteile.length) return r;
  return { ...r, urteile: [...r.urteile.slice(0, -1), { schluessel: a.karte.id, richtig: true }],
    aufgaben: r.aufgaben.filter((b, i) => i <= r.stelle || b.schluessel !== a.schluessel + ":w") };
}

export function weiter(r) {
  return r.stelle + 1 >= r.aufgaben.length ? { ...r, fertig: true } : { ...r, stelle: r.stelle + 1 };
}

/** Ohne diese Karte weiter: Sie kommt nicht dran. */
export function ohneKarte(r, id) {
  const aufgaben = r.aufgaben.filter((a, i) => i < r.stelle || a.karte.id !== id);
  return { ...r, aufgaben, fertig: r.stelle >= aufgaben.length };
}

/** Was Balken, Ende und Verlauf brauchen. */
export function bilanz(r) {
  const erste = new Map();
  for (const u of r.urteile) if (!erste.has(u.schluessel)) erste.set(u.schluessel, u.richtig);
  const gesamt = new Set(r.aufgaben.map((a) => a.karte.id)).size;
  const falsch = [...erste].filter(([, gut]) => !gut).map(([id]) => id);
  return {
    gesamt, beantwortet: erste.size, noch: r.fertig ? 0 : r.aufgaben.length - r.stelle,
    balken: inStuecke(gesamt * fortschrittAnteil(r.urteile, gesamt), gesamt),
    karten: [...erste].map(([id, gut]) => ({ id, stand: gut ? "gut" : "falsch" })),
    aufAnhieb: erste.size - falsch.length, falsch,
    /* Alle Versuche, für den Verlauf der Sitzungen. */
    versuche: r.urteile.length, treffer: r.urteile.filter((u) => u.richtig).length,
  };
}
