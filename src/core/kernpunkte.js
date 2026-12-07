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
 * Die Vorbelegung kommt aus dem eigenen Abhaken, nie aus der Tippeingabe —
 * Regel 1 bleibt unberührt. Überschreiben geht immer.
 */

import { NOTEN } from "./fsrs.js";

export const PUNKT = "•";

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
 * Die vorbelegte Bewertung: alle abgehakt = Gut, mindestens die Hälfte =
 * Schwer, weniger = Nochmal. Ohne Kernpunkte: keine (null).
 */
export function vorbelegung(anzahl, abgehakt) {
  if (!anzahl) return null;
  if (abgehakt >= anzahl) return NOTEN.GUT;
  if (abgehakt * 2 >= anzahl) return NOTEN.SCHWER;
  return NOTEN.NOCHMAL;
}

/** „Leicht“ gibt es bei Karten mit Kernpunkten nur mit getippten Stichworten. */
export function leichtErlaubt(anzahl, eingabeLeer, mitHinweis = false) {
  // Mit Hinweis ist „Leicht“ (sofort gewusst) nie die Wahrheit.
  if (mitHinweis) return false;
  return !(anzahl > 0 && eingabeLeer);
}

/** Was je Bewertung gespeichert wird (`reviews.kernpunkte`). */
export function kernpunktDaten(anzahl, abgehakt, bewertung) {
  if (!anzahl) return null;
  return { anzahl, abgehakt, vorbelegt: vorbelegung(anzahl, abgehakt), gewaehlt: bewertung };
}
