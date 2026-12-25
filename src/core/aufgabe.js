/*
 * Kartenart „Aufgabe“ (M9, Recherche 1.12.2026): Prüfungssimulation mit
 * Operator und Erwartungshorizont.
 *
 * Übung wirkt stärker, wenn sie dem Prüfungsformat entspricht (g = 0,53
 * gegen 0,40). Vorn stehen Operator („Erörtern Sie …“) und Material, dazu
 * eine Zeitvorgabe; bearbeitet wird auf Papier. Die Rückseite ist der
 * Erwartungshorizont: eine Liste (core/kernpunkte.js), Punkte davor in
 * Klammern, etwa „• (3) nennt zwei Gegenargumente“. Ohne Klammer zählt ein
 * Punkt.
 *
 * Aufgaben kommen in kein Abrufen und keinen Übungsmodus (keine Richtungen,
 * nicht übbar), sondern nur in den Modus „Aufgaben“. Ergebnisse werden mit
 * Datum und Punktzahl gespeichert, ohne Wirkung auf den Plan. Sie dienen
 * zugleich als verzögerter Test für die Wirksamkeitsprüfung.
 */

import { kernpunkte } from "./kernpunkte.js";

export const istAufgabe = (karte) => karte?.art === "aufgabe";

/** Die Punkte des Erwartungshorizonts: [{ text, punkte }]. */
export function erwartungshorizont(text) {
  return kernpunkte(text, "aufgabe").map((z) => {
    const m = z.match(/^\(\s*(\d+(?:[.,]\d+)?)\s*(?:P|Pkt|Punkte?)?\.?\s*\)\s*(.*)$/is);
    return m ? { text: m[2].trim(), punkte: Number(m[1].replace(",", ".")) } : { text: z, punkte: 1 };
  });
}

/** Erreichte und mögliche Punkte zu den abgehakten Stellen. */
export function punkteVon(horizont, abgehakt) {
  const haken = new Set(abgehakt);
  const moeglich = horizont.reduce((n, h) => n + h.punkte, 0);
  const erreicht = horizont.reduce((n, h, i) => n + (haken.has(i) ? h.punkte : 0), 0);
  return { erreicht, moeglich, anteil: moeglich ? erreicht / moeglich : 0 };
}

/** Zeitvorgabe in Minuten, oder null. */
export function minutenVon(karte) {
  const m = Number(karte?.minuten);
  return Number.isFinite(m) && m > 0 ? Math.min(600, Math.round(m)) : null;
}

/** „12:05“ aus Sekunden; negativ mit Minuszeichen (überzogen). */
export function uhrText(sekunden) {
  const s = Math.abs(Math.round(sekunden));
  return (sekunden < 0 ? "−" : "") + Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}
