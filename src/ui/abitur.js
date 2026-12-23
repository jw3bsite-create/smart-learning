/* Das Abitur (core/abitur.js) lesen und setzen, im Gerät und über ui/stellen.js auf den anderen. */

import { useSyncExternalStore } from "react";
import { abiInForm } from "../core/abitur.js";
import { ABITUR } from "../core/stellen.js";
import { STELLEN_EREIGNIS, stelleMerken, stellenGelesen } from "./stellen.js";

const EREIGNIS = "kk-abitur";

let gelesen = { roh: null, wert: null };
function lesen() {
  let roh = null;
  try { roh = localStorage.getItem(ABITUR); } catch { /* gesperrt */ }
  if (gelesen.roh !== roh) {
    let wert = null;
    try { wert = abiInForm(JSON.parse(roh)); } catch { /* unlesbar */ }
    gelesen = { roh, wert };
  }
  return gelesen.wert;
}
const hoeren = (fn) => {
  window.addEventListener(EREIGNIS, fn);
  window.addEventListener(STELLEN_EREIGNIS, fn);
  return () => { window.removeEventListener(EREIGNIS, fn); window.removeEventListener(STELLEN_EREIGNIS, fn); };
};

/** `{ jahr, tag, zeit }`; null, solange nie gefragt wurde. */
export const useAbitur = () => useSyncExternalStore(hoeren, lesen);

export function abiturSetzen({ jahr = null, tag = null }) {
  const wert = abiInForm({ jahr, tag, zeit: Date.now() });
  try { localStorage.setItem(ABITUR, JSON.stringify(wert)); } catch { /* gesperrt: gilt bis zum Neuladen nicht */ }
  stelleMerken("abitur", wert, wert.zeit);
  window.dispatchEvent(new Event(EREIGNIS));
}

/**
 * Ob beim Start nach dem Jahr zu fragen ist: "warten", bis der Bestand sagt,
 * ob es schon eine Antwort gibt (etwa aus einer Sicherung), dann "fragen"
 * oder null.
 */
export function useAbiFrage() {
  const da = useSyncExternalStore(hoeren, stellenGelesen);
  return useAbitur() ? null : da ? "fragen" : "warten";
}
