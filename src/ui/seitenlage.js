/*
 * Ob die Seitenleiste am PC offen steht, und wie sie auf- und zuklappt.
 *
 * Gemerkt wird je Gerät (`kk:seitenleisteZu`). In einer Runde ist sie von
 * selbst zu; wer sie dort aufklappt, ändert nur diese Runde (Regel 310).
 *
 * Der Platz daneben wird beim Klappen ein einziges Mal neu gesetzt. Was
 * dadurch rückt, gleitet von dort, wo es gerade zu sehen war, an seinen
 * neuen Ort, und zwar mit `translate`, das der Browser ohne neues Setzen
 * bewegt. Gemessen wird mitten in einer laufenden Bewegung genauso, darum
 * endet auch ein schneller Doppelklick richtig.
 *
 * Die Stilblätter hängen an `data-leiste` am Wurzelelement: „auf“, „zu“ oder
 * gar nicht, dann gibt es keine Seitenleiste (schmales Fenster, erster Start).
 */

import { useEffect, useState, useSyncExternalStore } from "react";
import { bewegt } from "./uebergang.js";

/** Ab hier steht links die Seitenleiste, darunter die Leiste unten. Im Stilblatt steht dieselbe Grenze. */
const BREIT = "(min-width: 1100px)";
const SCHLUESSEL = "kk:seitenleisteZu";
const KLAPPEN = { duration: 320, easing: "cubic-bezier(0.3, 0.9, 0.3, 1)" };

const gemerkt = () => { try { return localStorage.getItem(SCHLUESSEL) === "true"; } catch { return false; } };
const lage = { da: false, zu: gemerkt(), inRunde: false, rundeAuf: false };
const offen = () => (lage.inRunde ? lage.rundeAuf : !lage.zu);
const hoerer = new Set();
const hoeren = (fn) => { hoerer.add(fn); return () => hoerer.delete(fn); };
const melden = () => hoerer.forEach((fn) => fn());
export const useLeisteOffen = () => useSyncExternalStore(hoeren, offen);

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

const zeigen = () => { document.documentElement.dataset.leiste = offen() ? "auf" : "zu"; };

/** Die Leiste hängt im Dokument: Ab jetzt macht die Seite ihr Platz. → abmelden */
export function leisteAnmelden(inRunde) {
  Object.assign(lage, { da: true, inRunde, rundeAuf: false });
  zeigen();
  return () => { lage.da = false; delete document.documentElement.dataset.leiste; };
}

/* ------------------------------- Klappen ------------------------------- */

const AM_RAND = ".seitenleiste, .leistenknopf, .zwei-links";

/** Was beim Klappen rückt, mit der Stelle, an der es gerade steht. Was mittig sitzt, zählt ab seiner Mitte: Es kann dabei breiter werden. */
function stellen() {
  const map = new Map();
  const lesen = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width) map.set(el, el.matches(AM_RAND) ? r.left : r.left + r.width / 2);
  };
  for (const el of document.getElementById("wurzel").children) {
    if (el.matches("main")) for (const k of el.children) { if (k.matches(".zwei")) [...k.children].forEach(lesen); else lesen(k); }
    else if (el.matches(AM_RAND) || !/fixed|absolute/.test(getComputedStyle(el).position)) lesen(el);
  }
  return map;
}

let laeufe = [];
function klappen() {
  const alt = bewegt() ? stellen() : null;
  for (const l of laeufe) l.cancel();
  laeufe = [];
  zeigen();
  if (!alt) return;
  for (const [el, ort] of stellen()) {
    const weit = alt.has(el) ? alt.get(el) - ort : 0;
    if (Math.abs(weit) < 0.5) continue;
    /* Zu ist die Leiste auch für Tastatur und Vorleseprogramm weg, im Hinausgleiten aber noch zu sehen. */
    const sichtbar = el.matches(".seitenleiste") ? { visibility: "visible" } : {};
    laeufe.push(el.animate([{ translate: weit + "px", ...sichtbar }, { translate: "0px", ...sichtbar }], KLAPPEN));
  }
}

function aendern(neu) {
  const vorher = offen();
  Object.assign(lage, neu);
  if (lage.da && offen() !== vorher) klappen();
  melden();
}

/** Der Knopf und Strg+B. In einer Runde gilt es nur für sie. */
export function leisteUmklappen() {
  if (lage.inRunde) { aendern({ rundeAuf: !lage.rundeAuf }); return; }
  aendern({ zu: !lage.zu });
  try { localStorage.setItem(SCHLUESSEL, String(lage.zu)); } catch { /* voll oder gesperrt: gilt bis zum Neuladen */ }
}
/** Eine Runde beginnt oder endet. */
export function leisteInRunde(inRunde) { if (lage.inRunde !== inRunde) aendern({ inRunde, rundeAuf: false }); }
/** Die Hinweise des ersten Starts zeigen auf ihre Einträge. */
export function leisteAufklappen() { if (!offen()) leisteUmklappen(); }
