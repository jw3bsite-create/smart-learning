/*
 * Eine Liste einlesen, aus welcher Quelle auch immer: eingefügter Text,
 * Quizlet, Anki, eine Tabelle. Anchor errät, was Frage und Antwort trennt;
 * wer es besser weiß, wählt selbst.
 */

import { SPALTEN_TRENNER, ankiLesen, aufbereiten, nurQuizletLink, quizletLesen, zerlege } from "./importer.js";
import { anzahl } from "./util.js";
import { blockAufEineZeile } from "./formel.js";
import { KARTEN_MAX, paareBegrenzen } from "./grenzen.js";

const TRENNUNG = {
  tab: "Tabulator", komma: "Komma", semikolon: "Semikolon", strich: "Gedankenstrich",
  doppelpunkt: "Doppelpunkt", gleich: "Gleichheitszeichen", eigen: "Zeichen, das du gewählt hast",
};

/** Zur Wahl, wie die Zeilen zu lesen sind; `null` errät es. */
export const LESARTEN = [
  { wert: null, name: "Von selbst erkennen" },
  { wert: "abwechselnd", name: "Zeile für Zeile abwechselnd" },
  ...SPALTEN_TRENNER.map(([wert, name]) => ({ wert, name })),
];

const LEER = { paare: [], uebrig: [], doppelte: 0, art: "leer", link: "" };

/**
 * → { paare, uebrig, doppelte, art, link, gekuerzt }
 * `art`: leer | link | anki | abwechselnd | einer der Trenner
 * `wahl`: { lesart, eigen, zeile, zeileEigen }; nichts gewählt = erraten
 */
export function listeLesen(text, wahl = {}) {
  const g = lesen(text, wahl);
  const paare = paareBegrenzen(g.paare);
  return { ...g, paare, gekuerzt: paare.length < g.paare.length };
}

function lesen(text, wahl) {
  const roh = String(text || "").trim();
  if (!roh) return LEER;
  if (nurQuizletLink(roh)) return { ...LEER, art: "link", link: roh.match(/https?:\/\/\S+/)?.[0] || "https://" + roh.split(/\s/)[0] };
  if (/^#\s*separator/im.test(roh)) return { ...LEER, art: "anki", paare: ankiLesen(text) };
  const { lesart = null, eigen = "", zeile = null, zeileEigen = "" } = wahl;
  text = blockAufEineZeile(String(text).replace(/\r\n?/g, "\n"));
  if (lesart === "abwechselnd") return { ...LEER, ...quizletLesen(text, { abwechselnd: true }), art: "abwechselnd" };
  if (lesart || zeile) {
    const spalte = lesart || quizletLesen(text).spalte;
    const g = zerlege(text, { spalte: spalte === "abwechselnd" ? "tab" : spalte, spalteEigen: eigen, zeile: zeile || "zeile", zeileEigen });
    return { ...LEER, ...aufbereiten(g.paare), uebrig: g.uebrig, art: spalte };
  }
  const g = quizletLesen(text);
  return { ...LEER, ...g, art: g.spalte };
}

/** Was gelesen wurde, in einem Satz oder zwei. */
export function gelesenSatz({ art, uebrig = [], doppelte = 0, gekuerzt = false }) {
  const wie = art === "anki" ? "Aus Anki gelesen."
    : art === "abwechselnd" ? "Frage und Antwort stehen in abwechselnden Zeilen."
      : TRENNUNG[art] ? "Zwischen Frage und Antwort steht ein " + TRENNUNG[art] + "." : "";
  const ohne = uebrig.length ? anzahl(uebrig.length, "Zeile", "Zeilen") + " ohne Antwort " + (uebrig.length === 1 ? "fehlt" : "fehlen") + " hier." : "";
  const doppelt = doppelte ? anzahl(doppelte, "doppelte Karte ist", "doppelte Karten sind") + " schon weg." : "";
  const zuViele = gekuerzt ? "Es sind mehr als " + KARTEN_MAX + " Karten, hier stehen die ersten davon." : "";
  return [wie, ohne, doppelt, zuViele].filter(Boolean).join(" ");
}

/** Nur, was wenigstens eine Seite hat. */
export const mitInhalt = (paare) => paare.filter((p) => String(p.term || "").trim() || String(p.definition || "").trim());
