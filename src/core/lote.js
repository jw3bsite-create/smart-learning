/*
 * Die Linien: Jede hängt von oben herab und steht für eine Karte. Je länger,
 * desto fester sitzt sie. Noch nie gesehen: ein kurzer Stummel. Heute dran:
 * etwa ein Viertel. Danach wächst sie mit den Tagen bis zum nächsten Termin.
 *
 * Zählt eine Karte in mehreren Richtungen, gilt die schwächste — wie überall
 * sonst (stapelKartenStand). Bei sehr großen Stapeln steht eine Linie für
 * mehrere Karten.
 *
 * Reine Rechnung; gezeichnet wird in ui/Lote.jsx.
 */

import { istFaellig, istNeu } from "./fsrs.js";
import { istRelevant, richtungenFuer } from "./model.js";
import { lerntagBeginn } from "./util.js";

const TAG = 86400000;
export const UNGESEHEN = -1;
/** Mehr Linien zeichnet die große Ansicht nicht einzeln. */
export const HOECHSTENS = 120;
/** Mehr passen in die kleine Ansicht einer Zeile nicht. */
export const KLEIN_HOECHSTENS = 26;

/** Lerntage bis zum nächsten Termin: −1 nie gesehen, 0 heute dran. */
export function tageBisTermin(zustand, zeit = Date.now()) {
  if (!zustand || istNeu(zustand)) return UNGESEHEN;
  if (istFaellig(zustand, zeit)) return 0;
  return Math.max(1, Math.round((lerntagBeginn(zustand.due) - lerntagBeginn(zeit)) / TAG));
}

/** Länge zwischen 0 und 1. */
export function lotLaenge(tage) {
  if (tage < 0) return 0.05;
  if (tage === 0) return 0.24;
  return 0.36 + 0.6 * Math.min(1, Math.sqrt(tage / 95));
}

/** Eine Linie je Karte, in der Reihenfolge der Karten. */
export function loteVon(karten, zustaende, stapelVon, zeit = Date.now()) {
  const lote = [];
  for (const karte of karten) {
    if (karte.deleted || !istRelevant(karte)) continue;
    const stapel = typeof stapelVon === "function" ? stapelVon(karte.setId) : stapelVon;
    const alle = richtungenFuer(karte, stapel).map((r) => zustaende[karte.id + ":" + r]);
    if (!alle.length) continue;
    const tage = Math.min(...alle.map((z) => tageBisTermin(z, zeit)));
    lote.push({ id: karte.id, tage, laenge: lotLaenge(tage), ...(alle.some((z) => z?.gesperrt) ? { gesperrt: true } : {}) });
  }
  return lote;
}

/** Zu viele Linien zusammenfassen: gleich große Gruppen in ihrer Reihenfolge. */
export function gebuendelt(lote, hoechstens = HOECHSTENS) {
  if (lote.length <= hoechstens) return lote.map((l, i) => ({ ...l, von: i, anzahl: 1 }));
  return Array.from({ length: hoechstens }, (_, i) => {
    const von = Math.floor((i * lote.length) / hoechstens);
    const teil = lote.slice(von, Math.floor(((i + 1) * lote.length) / hoechstens));
    return { id: teil[0].id, tage: teil[0].tage, von, anzahl: teil.length,
      laenge: teil.reduce((summe, l) => summe + l.laenge, 0) / teil.length };
  });
}

/** „heute dran“, „hält noch 21 Tage“, „noch nie gesehen“. */
export function lotText(tage) {
  if (tage < 0) return "noch nie gesehen";
  if (tage === 0) return "heute dran";
  return "hält noch " + (tage === 1 ? "einen Tag" : tage + " Tage");
}

/**
 * Die Linien in einem Feld von 1000 × 1000, je Linie ihr Faden und ihr Ende.
 * Gezeichnet wird das Feld auf jede Größe gestreckt, ohne dass Striche und
 * Punkte mitwachsen.
 */
export function linienEinzeln(linien) {
  const n = linien.length;
  return linien.map((l, i) => {
    const x = n === 1 ? 500 : Math.round((i / (n - 1)) * 10000) / 10, y = Math.round(l.laenge * 10000) / 10;
    return { faden: `M${x} 0V${y}`, ende: `M${x} ${y}h.01` };
  });
}

/** Dasselbe als zwei Pfade: alle Fäden, alle Enden. */
export function linienPfade(linien) {
  const alle = linienEinzeln(linien);
  return { faeden: alle.map((l) => l.faden).join(""), enden: alle.map((l) => l.ende).join("") };
}
