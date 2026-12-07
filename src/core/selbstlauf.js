/*
 * Selbstlauf der Karteikarten (7.12.2026, Wunsch des Nutzers): Die Karten
 * laufen von allein durch, und wie lange die Vorderseite steht, richtet sich
 * nach der Rückseite. Eine kurze Antwort lässt wenig Zeit — das zwingt zum
 * schnellen Abrufen. Eine lange bekommt mehr, aber nie so viel, dass man
 * gemütlich wird.
 *
 * Zwei Zeiten je Karte:
 *   denkzeit  Vorderseite, bis sie sich von selbst umdreht
 *   lesezeit  Rückseite, bis die nächste Karte kommt (zum Vergleichen)
 *
 * Gezählt werden Wörter des Klartexts (Formeln als Klartext, Kernpunkte und
 * Zeilen wie Wörter); ein sehr langes Wort zählt mehrfach, damit „Desoxy-
 * ribonukleinsäure“ nicht wie „Hund“ behandelt wird.
 *
 * Übungsmodus: Nichts davon berührt Termine. Eine von selbst umgedrehte
 * Karte hat keine Erinnerungszeit — wer erst nach dem Umdrehen bewertet, hat
 * nicht in dieser Zeit abgerufen (siehe Karteikarten.jsx).
 */

import { alsKlartext } from "./formel.js";

export const TEMPI = {
  ruhig: { name: "Ruhig", faktor: 1.5 },
  normal: { name: "Normal", faktor: 1 },
  zuegig: { name: "Zügig", faktor: 0.65 },
};

export const WERTE = {
  DENK_SOCKEL: 1500,       // ms, auch für ein einziges Wort
  DENK_JE_WORT: 350,
  DENK_MIN: 1500,
  DENK_MAX: 9000,
  LESE_SOCKEL: 1200,
  LESE_JE_WORT: 220,
  LESE_MIN: 1500,
  LESE_MAX: 9000,
  WORT_LAENGE: 9,          // Zeichen, die als ein Wort gelten
};

/** Gewichtete Wortzahl eines Kartentexts. */
export function textGewicht(text) {
  const rein = alsKlartext(String(text || "")).replace(/[•*_#>`]/g, " ");
  const woerter = rein.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w));
  return woerter.reduce((s, w) => s + Math.max(1, Math.ceil(w.length / WERTE.WORT_LAENGE)), 0);
}

const klemmen = (x, a, b) => Math.min(b, Math.max(a, x));

/** Zeiten für eine Karte, nach dem Text der Seite, die aufgedeckt wird. */
export function zeitenFuer(antwort, tempo = "normal", w = WERTE) {
  const f = (TEMPI[tempo] || TEMPI.normal).faktor;
  const n = textGewicht(antwort);
  return {
    denkzeit: Math.round(klemmen((w.DENK_SOCKEL + n * w.DENK_JE_WORT) * f, w.DENK_MIN * Math.min(1, f), w.DENK_MAX * f)),
    lesezeit: Math.round(klemmen((w.LESE_SOCKEL + n * w.LESE_JE_WORT) * f, w.LESE_MIN * Math.min(1, f), w.LESE_MAX * f)),
  };
}
