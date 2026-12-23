/*
 * Die Zeitblöcke aus der Ablage, einmal gelesen und für alle Seiten dieselben;
 * neu gelesen, sobald sich etwas ändert. null, solange geladen wird.
 *
 * Vorher las jede Seite beim Öffnen selbst: Fortschritt stand erst leer da
 * und wurde dann gefüllt.
 */

import { useSyncExternalStore } from "react";
import { LERNZEIT_EREIGNIS } from "../core/lernzeit.js";
import { useDaten } from "../core/store.jsx";
import { geraetGeaendert } from "./stellen.js";

const quellen = new WeakMap();      // je Bestand eine; der Probelauf hat seinen eigenen

function quelle(lesen) {
  let q = quellen.get(lesen);
  if (q) return q;
  const horcher = new Set();
  let bloecke = null, uhr = null;
  const setzen = (b) => { bloecke = b; geraetGeaendert(); for (const fn of horcher) fn(); };
  const laden = () => lesen().then(setzen).catch(() => { if (!bloecke) setzen([]); });
  laden();
  window.addEventListener(LERNZEIT_EREIGNIS, () => { clearTimeout(uhr); uhr = setTimeout(laden, 60); });
  q = {
    lesen: () => bloecke,
    abonnieren: (fn) => { horcher.add(fn); fn(); return () => horcher.delete(fn); },
  };
  quellen.set(lesen, q);
  return q;
}

export function useLernzeiten() {
  const q = quelle(useDaten().lernzeitLesen);
  return useSyncExternalStore(q.abonnieren, q.lesen);
}
