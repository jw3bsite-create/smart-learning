/* Was zu fehlenden Fächern schon beantwortet ist (core/halbjahrwechsel.js), im Gerät und über ui/stellen.js auf den anderen. */

import { useSyncExternalStore } from "react";
import { HALBJAHRE } from "../../core/stellen.js";
import { STELLEN_EREIGNIS, stelleMerken } from "../stellen.js";

const EREIGNIS = "kk-halbjahre";

let gelesen = { roh: null, wert: {} };
function lesen() {
  let roh = null;
  try { roh = localStorage.getItem(HALBJAHRE); } catch { /* gesperrt */ }
  if (gelesen.roh !== roh) {
    let wert = null;
    try { wert = JSON.parse(roh); } catch { /* unlesbar */ }
    gelesen = { roh, wert: wert && typeof wert === "object" && !Array.isArray(wert) ? wert : {} };
  }
  return gelesen.wert;
}
const hoeren = (fn) => {
  window.addEventListener(EREIGNIS, fn);
  window.addEventListener(STELLEN_EREIGNIS, fn);
  return () => { window.removeEventListener(EREIGNIS, fn); window.removeEventListener(STELLEN_EREIGNIS, fn); };
};

/** Kennung → Eintrag. */
export const useBeantwortet = () => useSyncExternalStore(hoeren, lesen);

/** Antworten merken, oder mit `ja: false` wieder vergessen. */
export function beantworten(kennungen, ja = true) {
  if (!kennungen.length) return;
  const zeit = Date.now(), neu = { ...lesen() };
  for (const id of kennungen) { if (ja) neu[id] = { zeit }; else delete neu[id]; }
  try { localStorage.setItem(HALBJAHRE, JSON.stringify(neu)); } catch { /* gesperrt: gilt bis zum Neuladen nicht */ }
  for (const id of kennungen) stelleMerken(id, ja ? { zeit } : null, zeit);
  window.dispatchEvent(new Event(EREIGNIS));
}
