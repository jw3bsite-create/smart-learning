/*
 * Eine Stelle, über die man mit dem Finger fährt (Linienfeld.jsx). Sie steht
 * nicht im Zustand der Seite: Sonst zeichnete jede Fingerbewegung die ganze
 * Seite neu. Wer sie liest, tut das in `AnStelle`, und nur dieses Stück
 * zeichnet sich neu (Regel 257).
 */

import { useState, useSyncExternalStore } from "react";

export function neueStelle(anfang = null) {
  let wert = anfang;
  const hoerer = new Set();
  return {
    wert: () => wert,
    setzen: (neu) => { if (neu === wert) return; wert = neu; hoerer.forEach((h) => h()); },
    hoeren: (h) => { hoerer.add(h); return () => { hoerer.delete(h); }; },
  };
}

export const useStelle = (anfang = null) => useState(() => neueStelle(anfang))[0];

/** Zeichnet seinen Inhalt neu, sobald die Stelle wandert: `{(wert) => …}`. */
export const AnStelle = ({ stelle, children }) => children(useSyncExternalStore(stelle.hoeren, stelle.wert));
