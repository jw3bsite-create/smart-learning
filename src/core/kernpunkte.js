/*
 * Kernpunkt-Abgleich vor der Selbstbewertung (M1, Recherche 1.12.2026).
 *
 * FSRS lernt aus den eigenen Bewertungen. Ein zu großzügiges „Gut“ streckt
 * die Abstände, ohne dass man es merkt. Eine Musterlösung, in einzelne
 * Kernpunkte zerlegt, macht das Urteil deutlich genauer: Man hakt ab, was
 * man hatte, statt die Lösung im Ganzen „ungefähr“ wiederzuerkennen.
 *
 * Kernpunkte sind Zeilen der Rückseite, die mit „•“ beginnen. Karten ohne
 * solche Zeilen (Vokabeln, Kurzfakten) bleiben genau wie bisher.
 *
 * Aus dem Abhaken folgt eine Note, sie wird aber nur neben der gewählten
 * gespeichert (Regel 120). Zu sehen ist sie nicht: Eine hervorgehobene
 * Antwort wäre schon ein Vorschlag (Regel 256).
 */

import { NOTEN } from "./fsrs.js";

/** Die Kernpunkte einer Rückseite, ohne das Zeichen davor. */
export function kernpunkte(text) {
  return String(text || "").split(/\r?\n/)
    .map((z) => z.match(/^\s*•\s*(.*)$/))
    .filter((m) => m && m[1].trim())
    .map((m) => m[1].trim());
}

/** Der Text ohne die Kernpunkt-Zeilen (was sonst noch auf der Rückseite steht). */
export function ohneKernpunkte(text) {
  return String(text || "").split(/\r?\n/).filter((z) => !/^\s*•/.test(z)).join("\n").trim();
}

/**
 * Die Note, die aus dem Abhaken folgt: alle abgehakt = Gut, mindestens die Hälfte =
 * Schwer, weniger = Nochmal. Ohne Kernpunkte: keine (null).
 */
export function vorbelegung(anzahl, abgehakt) {
  if (!anzahl) return null;
  if (abgehakt >= anzahl) return NOTEN.GUT;
  if (abgehakt * 2 >= anzahl) return NOTEN.SCHWER;
  return NOTEN.NOCHMAL;
}

/**
 * Warum „Leicht“ gerade nicht geht, oder null. Es heißt sofort und mühelos
 * gewusst: Das stimmt nicht, solange ein Punkt fehlt, und mit Hinweis nie.
 */
export function ohneLeicht(anzahl, abgehakt, mitHinweis = false) {
  if (mitHinweis) return "Nicht mit Hinweis";
  return abgehakt < anzahl ? "Erst wenn alle Punkte sitzen" : null;
}

/** Was je Bewertung gespeichert wird (`reviews.kernpunkte`). */
export function kernpunktDaten(anzahl, abgehakt, bewertung) {
  if (!anzahl) return null;
  return { anzahl, abgehakt, vorbelegt: vorbelegung(anzahl, abgehakt), gewaehlt: bewertung };
}
