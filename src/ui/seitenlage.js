/*
 * Wie breit die Seitenleiste am PC steht, und wie sie von einer Stufe zur
 * anderen kommt: „auf“ (273), „schmal“ (77, nur Zeichen) und „zu“ (ganz weg).
 *
 * Gemerkt wird je Gerät (`kk:seitenleiste`). In einer Runde ist sie von selbst
 * weg; wer sie dort holt, ändert nur diese Runde (Regel 310). Ist sie weg,
 * holt die Maus am linken Fensterrand sie kurz über die Seite („lugt“).
 *
 * Der Platz daneben wird beim Wechsel ein einziges Mal neu gesetzt. Was
 * dadurch rückt, gleitet von dort, wo es gerade zu sehen war, an seinen
 * neuen Ort, und zwar mit `translate`, das der Browser ohne neues Setzen
 * bewegt. Gemessen wird mitten in einer laufenden Bewegung genauso, darum
 * endet auch ein schneller Doppelklick richtig.
 *
 * Die Stilblätter hängen am Wurzelelement: `data-leiste` ist die Stufe; fehlt
 * sie, gibt es keine Seitenleiste (schmales Fenster, erster Start).
 * `data-zeichenleiste` zeigt nur die Zeichen und bleibt im Hinausgleiten
 * stehen, `data-lugt` heißt, sie liegt gerade über der Seite.
 */

import { useEffect, useState, useSyncExternalStore } from "react";
import { STUFEN } from "../core/seitenleiste.js";
import { bewegt } from "./uebergang.js";

/** Ab hier steht links die Seitenleiste, darunter die Leiste unten. Im Stilblatt steht dieselbe Grenze. */
const BREIT = "(min-width: 1100px)";
const SCHLUESSEL = "kk:seitenleiste", FRUEHER = "kk:seitenleisteZu";
/* Dieselbe Kurve und Dauer wie `--sl-klappen` im Stilblatt. */
const KLAPPEN = { duration: 260, easing: "cubic-bezier(0.2, 0, 0, 1)" };

/** Bis zum 2.1.2027 gab es nur offen und zu. Wer zugeklappt hatte, beginnt mit „ganz weg“. */
const gemerkt = () => {
  try {
    const stufe = localStorage.getItem(SCHLUESSEL);
    return STUFEN.includes(stufe) ? stufe : localStorage.getItem(FRUEHER) === "true" ? "zu" : "auf";
  } catch { return "auf"; }
};
const lage = { da: false, stufe: gemerkt(), inRunde: false, rundeStufe: "zu", lugt: false };
const stufeJetzt = () => (lage.inRunde ? lage.rundeStufe : lage.stufe);
const stand = () => (lage.lugt ? "lugt" : stufeJetzt());
const hoerer = new Set();
const hoeren = (fn) => { hoerer.add(fn); return () => hoerer.delete(fn); };
const melden = () => hoerer.forEach((fn) => fn());
/** „auf“, „schmal“, „zu“ oder „lugt“. */
export const useLeistenstand = () => useSyncExternalStore(hoeren, stand);
/** Steht sie neben der Seite, breit oder schmal? Dann zeigt sie die offene Runde selbst. */
export const useLeisteDa = () => useSyncExternalStore(hoeren, () => stufeJetzt() !== "zu");

/** Ist das Fenster breit genug für die Seitenleiste? */
export function useSeitenleiste() {
  const [breit, setBreit] = useState(() => window.matchMedia(BREIT).matches);
  useEffect(() => {
    const m = window.matchMedia(BREIT), f = () => setBreit(m.matches);
    f();
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);
  return breit;
}

function zeigen() {
  const wurzel = document.documentElement, jetzt = stand();
  wurzel.dataset.leiste = stufeJetzt();
  wurzel.toggleAttribute("data-lugt", jetzt === "lugt");
  if (jetzt !== "zu") wurzel.toggleAttribute("data-zeichenleiste", jetzt === "schmal");
}

/** Die Leiste hängt im Dokument: Ab jetzt macht die Seite ihr Platz. → abmelden */
export function leisteAnmelden(inRunde) {
  Object.assign(lage, { da: true, inRunde, rundeStufe: "zu", lugt: false });
  zeigen();
  return () => { lage.da = false; for (const was of ["leiste", "lugt", "zeichenleiste"]) delete document.documentElement.dataset[was]; };
}

/* ------------------------------- Klappen ------------------------------- */

const AM_RAND = ".seitenleiste, .leistenknopf, .zwei-links";

/**
 * Was beim Klappen rückt, mit der Stelle, an der es gerade steht. Was mittig
 * sitzt, zählt ab seiner Mitte: Es kann dabei breiter werden. Die Fläche der
 * Leiste zählt für sich, von der Leiste aus: Die Zeichen darauf bleiben stehen.
 */
function stellen(nurLeiste) {
  const map = new Map();
  const lesen = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width) map.set(el, el.matches(AM_RAND) ? r.left : r.left + r.width / 2);
  };
  for (const el of document.getElementById("wurzel").children) {
    if (nurLeiste && !el.matches(AM_RAND)) continue;
    if (el.matches("main")) for (const k of el.children) { if (k.matches(".zwei")) [...k.children].forEach(lesen); else lesen(k); }
    else if (el.matches(AM_RAND) || !/fixed|absolute/.test(getComputedStyle(el).position)) lesen(el);
  }
  const nav = document.querySelector(".seitenleiste"), grund = nav?.querySelector(".sl-grund");
  if (grund) map.set(grund, grund.getBoundingClientRect().left - nav.getBoundingClientRect().left);
  return map;
}

let laeufe = [];
function klappen(nurLeiste) {
  const alt = bewegt() ? stellen(nurLeiste) : null;
  if (nurLeiste) laeufe = laeufe.filter((l) => !l.effect?.target?.matches(".seitenleiste, .leistenknopf, .sl-grund") || l.cancel());
  else { for (const l of laeufe) l.cancel(); laeufe = []; }
  zeigen();
  if (!alt) return;
  for (const [el, ort] of stellen(nurLeiste)) {
    const weit = alt.has(el) ? alt.get(el) - ort : 0;
    if (Math.abs(weit) < 0.5) continue;
    /* Weg ist die Leiste auch für Tastatur und Vorleseprogramm, im Hinausgleiten aber noch zu sehen. */
    const sichtbar = el.matches(".seitenleiste") ? { visibility: "visible" } : {};
    laeufe.push(el.animate([{ translate: weit + "px", ...sichtbar }, { translate: "0px", ...sichtbar }], KLAPPEN));
  }
}

function aendern(neu) {
  const vorher = stand(), platz = stufeJetzt();
  Object.assign(lage, neu);
  if (lage.da && stand() !== vorher) klappen(stufeJetzt() === platz);
  melden();
}

/** Auf eine bestimmte Stufe. In einer Runde gilt es nur für sie. */
export function leisteStellen(stufe) {
  if (lage.inRunde) { aendern({ rundeStufe: stufe, lugt: false }); return; }
  aendern({ stufe, lugt: false });
  try { localStorage.setItem(SCHLUESSEL, stufe); } catch { /* voll oder gesperrt: gilt bis zum Neuladen */ }
}
/** Der Knopf und Strg+B: breit und schmal im Wechsel, von „weg“ breit. In einer Runde holen sie die Leiste und bringen sie wieder ganz weg. */
export const leisteUmklappen = () => leisteStellen(stufeJetzt() !== "auf" ? "auf" : lage.inRunde ? "zu" : "schmal");
/** Ein Klick auf den Rand: eine Stufe weiter, nach „weg“ wieder breit. */
export const leisteWeiter = () => leisteStellen(STUFEN[(STUFEN.indexOf(stufeJetzt()) + 1) % STUFEN.length]);
/** Die Maus ist am linken Fensterrand oder hat die Leiste wieder verlassen. In einer Runde bleibt sie fort. */
export function leisteLugt(lugt) { if (lage.lugt !== lugt && (!lugt || (stufeJetzt() === "zu" && !lage.inRunde))) aendern({ lugt }); }
/** Eine Runde beginnt oder endet. */
export function leisteInRunde(inRunde) { if (lage.inRunde !== inRunde) aendern({ inRunde, rundeStufe: "zu", lugt: false }); }
/** Die Hinweise des ersten Starts zeigen auf ihre Einträge. */
export function leisteAufklappen() { if (stufeJetzt() !== "auf") leisteStellen("auf"); }
