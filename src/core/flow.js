/*
 * Dranbleiben ohne leichteres Abrufen (Flow-Recherche vom 15.12.2026,
 * notizen/Analysen/2026-12-15 Flow-Recherche.md).
 *
 * Alles hier ändert nur, *wann* und *wie viel* abgerufen wird, nie *wie*:
 * Keine Karte kommt dazu oder fällt weg, die Bewertung wählt weiter der
 * Mensch, die Termine rechnet weiter FSRS.
 *
 * - `sanfterRahmen`: leicht → schwer → leicht. Die Karte mit der höchsten
 *   Behaltenswahrscheinlichkeit kommt zuletzt, die zweithöchste zuerst; die
 *   Mitte bleibt, wie der Plan sie gezogen hat. Ein leichteres Ende macht
 *   eine anstrengende Runde in der Erinnerung angenehmer (Finn 2010), ein
 *   leichter Einstieg bringt einen in Gang. Beides nur aus den ohnehin
 *   gezogenen Karten.
 * - Rückstau: Fällt ein Fach weit zurück, kommen dort keine neuen Karten,
 *   bis er abgebaut ist (Anki-Handbuch), und vorn steht eine Tagesportion
 *   statt der ganzen Menge. Fällig bleibt fällig.
 */
import { behaltenswahrscheinlichkeit } from "./fsrs.js";
import { lerntagBeginn } from "./util.js";

/** Ab so vielen Abfragen, die seit einem früheren Lerntag fällig sind, gilt ein Fach als im Rückstau. */
export const RUECKSTAU_AB = 20;
/** Vorgabe der Tagesportion bei Rückstau (Einstellung `tagesportion`). */
export const TAGESPORTION = 40;

/* ------------------------------------------------ leicht · schwer · leicht */

/**
 * Ordnet eine Runde: die leichteste Karte ans Ende, die zweitleichteste an
 * den Anfang. Nur Karten mit Lernstand zählen als leicht (neue sind es nie).
 * Kürzer als vier Karten oder mit weniger als zwei Kandidaten: unverändert.
 */
export function sanfterRahmen(aufgaben, { zeit = Date.now(), r = behaltenswahrscheinlichkeit } = {}) {
  const liste = [...(aufgaben || [])];
  if (liste.length < 4) return liste;
  const werte = liste.map((a, i) => ({ i, w: a?.zustand && a.zustand.reps > 0 ? Number(r(a.zustand, zeit)) : NaN }))
    .filter((x) => Number.isFinite(x.w))
    .sort((a, b) => b.w - a.w || a.i - b.i);
  if (werte.length < 2) return liste;
  const ende = liste[werte[0].i];
  const anfang = liste[werte[1].i];
  const mitte = liste.filter((_, i) => i !== werte[0].i && i !== werte[1].i);
  return [anfang, ...mitte, ende];
}

/* ---------------------------------------------------------------- Rückstau */

/** Seit einem früheren Lerntag fällig (nicht erst heute)? */
export function ueberfaellig(zustand, zeit = Date.now()) {
  return Boolean(zustand && zustand.reps > 0 && zustand.due && zustand.due < lerntagBeginn(zeit));
}

/** Steht ein Fach im Rückstau? `anzahl` = überfällige Abfragen darin. */
export function imRueckstau(anzahl) {
  return Number(anzahl) >= RUECKSTAU_AB;
}

/**
 * Die Tagesportion: Wie viel heute noch dran ist, wenn ein Rückstau besteht.
 * `gesamt` alles Anstehende, `heuteSchon` heute schon abgerufene Karten,
 * `portion` die Tagesportion. Ohne Rückstau ist `heute` = `gesamt`.
 */
export function portionHeute({ gesamt = 0, heuteSchon = 0, portion = TAGESPORTION, rueckstau = false } = {}) {
  const p = Math.max(1, Number(portion) || TAGESPORTION);
  if (!rueckstau || gesamt <= 0) return { heute: gesamt, rest: 0, portion: null, geschafft: false };
  const heute = Math.min(gesamt, Math.max(0, p - heuteSchon));
  /* Passt alles in die Portion, gibt es nichts aufzuteilen. */
  if (heute === gesamt) return { heute, rest: 0, portion: null, geschafft: false };
  return { heute, rest: gesamt - heute, portion: p, geschafft: heute === 0 };
}

/** Wie viele verschiedene Abfragen heute schon echt abgerufen wurden. */
export function heuteAbgerufen(reviews, zeit = Date.now()) {
  const ab = lerntagBeginn(zeit);
  const schluessel = new Set();
  for (const r of reviews || []) {
    if (!r || r.deleted || r.flag !== "normal" || !(r.zeit >= ab)) continue;
    schluessel.add(r.cardId + ":" + r.richtung);
  }
  return schluessel.size;
}
