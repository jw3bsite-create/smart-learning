/*
 * Welche Seite einer Karte ist die Frage, welche die Antwort?
 *
 * Steht im Kern und nicht bei den Modi, weil es reine Logik ist: keine
 * Oberfläche, kein React, und darum ohne Browser prüfbar. Hier lag einmal ein
 * Fehler, den niemand bemerkt hatte — Lückentexte zeigten in den Übungsmodi
 * ihre geschweiften Klammern, Rechenwege verschwanden ganz. Solche Fehler
 * fallen nur auf, wenn sich die Sache prüfen lässt.
 */

import { kartenArt, clozeTeile, schritteVon } from "./model.js";
import { mische } from "./util.js";

/**
 * Übersetzt eine Karte in die zwei Seiten, die die Übungsmodi kennen.
 *
 * - **Lückentext**: Die Lücken werden zu Unterstrichen, die Lösungen wandern
 *   auf die Rückseite.
 * - **Mehrschritt**: Die Aufgabe ist die Frage, der nummerierte Rechenweg die
 *   Antwort. Zum Üben genügt das; Schritt für Schritt abgefragt wird er nur
 *   im Abrufmodus.
 */
export function seitenFuer(karte, richtung) {
  const art = kartenArt(karte);

  if (art === "cloze") {
    const stuecke = clozeTeile(karte.term);
    const mitLuecken = stuecke.map((s) => (s.art === "luecke"
      ? "_".repeat(Math.max(3, Math.min(12, s.text.length)))
      : s.text)).join("");
    const loesungen = stuecke.filter((s) => s.art === "luecke")
      .map((s) => s.text).join(" · ");
    const rueckseite = [loesungen, karte.definition].filter(Boolean).join("\n");
    return richtung === "dt"
      ? { art, frage: rueckseite, frageBild: karte.defImage,
        antwort: mitLuecken, antwortBild: karte.termImage }
      : { art, frage: mitLuecken, frageBild: karte.termImage,
        antwort: rueckseite, antwortBild: karte.defImage };
  }

  if (art === "mehrschritt") {
    const weg = schritteVon(karte)
      .map((s, i) => (i + 1) + ". " + (s.frage ? s.frage + ": " : "") + s.antwort)
      .join("\n");
    return { art, frage: karte.term, frageBild: karte.termImage,
      antwort: weg || karte.definition, antwortBild: karte.defImage };
  }

  if (richtung === "dt")
    return { art, frage: karte.definition, frageBild: karte.defImage,
      antwort: karte.term, antwortBild: karte.termImage };
  return { art, frage: karte.term, frageBild: karte.termImage,
    antwort: karte.definition, antwortBild: karte.defImage };
}

/* Woran man eine Seite erkennt: Text und Bild, Schreibung und Leerzeichen egal. */
const kennzeichen = (text, bild) => String(text || "").trim().replace(/\s+/g, " ").toLowerCase() + "|" + (bild || "");

/**
 * Bis zu `anzahl` andere Karten als falsche Antworten. Keine lautet wie die
 * richtige und keine zweimal gleich: Haben zwei Karten dieselbe Antwort, wäre
 * sonst eine davon richtig und zählte als falsch.
 */
export function fremdeKarten(karten, karte, richtung, anzahl) {
  const seite = (k) => { const s = seitenFuer(k, richtung); return kennzeichen(s.antwort, s.antwortBild); };
  const schon = new Set([seite(karte)]), gewaehlt = [];
  for (const k of mische(karten)) {
    if (gewaehlt.length >= anzahl) break;
    const s = seite(k);
    if (k.id === karte.id || schon.has(s)) continue;
    schon.add(s);
    gewaehlt.push(k);
  }
  return gewaehlt;
}

/** Bis zu `anzahl` Karten zum Zuordnen, von denen sich keine zwei auf einer Seite gleichen. */
export function verschiedeneKarten(karten, anzahl) {
  const vorn = new Set(), hinten = new Set(), gewaehlt = [];
  for (const k of mische(karten)) {
    if (gewaehlt.length >= anzahl) break;
    const s = seitenFuer(k, "td"), v = kennzeichen(s.frage, s.frageBild), h = kennzeichen(s.antwort, s.antwortBild);
    if (vorn.has(v) || hinten.has(h)) continue;
    vorn.add(v); hinten.add(h);
    gewaehlt.push(k);
  }
  return gewaehlt;
}

/** Lässt sich mit dieser Karte üben? Geprüft wird auf der übersetzten Fassung. */
export function istUebbar(karte) {
  if (karte?.art === "aufgabe") return false;     // nur im Modus „Aufgaben“ (M9)
  const s = seitenFuer(karte, "td");
  return Boolean(((s.frage || "").trim() || s.frageBild)
    && ((s.antwort || "").trim() || s.antwortBild));
}

export function sprachenFuer(derStapel, richtung) {
  const t = derStapel?.termLang || "de";
  const d = derStapel?.defLang || "de";
  return richtung === "dt" ? { frage: d, antwort: t } : { frage: t, antwort: d };
}
