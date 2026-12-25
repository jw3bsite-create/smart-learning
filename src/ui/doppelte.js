/*
 * Doppelte Stapel im Hintergrund suchen (core/aehnlich.js), für den Vorschlag
 * auf der Startseite. Gerechnet wird höchstens einmal je Änderung an Stapeln
 * und Karten, wenn gerade nichts zu tun ist, in Stücken von wenigen
 * Millisekunden. Das Ergebnis merkt sich das Gerät, samt der Marke des
 * Bestands: Ein Neustart ohne Änderung rechnet nichts.
 */

import { useEffect } from "react";
import { aehnlichSuche, bestandsMarke, istDoppelt } from "../core/aehnlich.js";
import { useDaten } from "../core/store.jsx";
import { STELLEN_EREIGNIS, geraetGeaendert } from "./stellen.js";

const SCHLUESSEL = "kk:doppelte";
const RUHE = 4000;         // so lange nach der letzten Änderung (und nach dem Start) wird gewartet
const STUECK_MS = 6;       // länger bleibt der Faden nie besetzt

function lesen() {
  try { return JSON.parse(localStorage.getItem(SCHLUESSEL)) || {}; } catch { return {}; }
}
/** Die gemerkten Funde, [[ältere Kennung, jüngere Kennung]]. */
export const doppelteFunde = () => lesen().funde || [];

/* Wenn gerade nichts zu tun ist; ältere iPhones kennen das nicht, dort mit Pause dazwischen. */
const imLeerlauf = (fn) => {
  if (window.requestIdleCallback) { const nr = window.requestIdleCallback(fn); return () => window.cancelIdleCallback(nr); }
  const uhr = setTimeout(fn, 60);
  return () => clearTimeout(uhr);
};

/** Ein Durchgang der Suche → Funktion zum Abbrechen. */
function suchen(stapel, kartenNachStapel, fertig) {
  const suche = aehnlichSuche(stapel, kartenNachStapel);
  let abbruch = null;
  const weiter = (frist) => {
    const ende = performance.now() + Math.min(STUECK_MS, frist?.timeRemaining?.() || STUECK_MS);
    let schritt;
    do schritt = suche.next(); while (!schritt.done && performance.now() < ende);
    if (schritt.done) fertig(schritt.value); else abbruch = imLeerlauf(weiter);
  };
  abbruch = imLeerlauf(weiter);
  return () => abbruch();
}

/** Läuft mit, solange die App offen ist (ui/hintergrund.js). */
export function useDoppelteSuche() {
  const { stapel, karten, kartenNachStapel, verlaufDa } = useDaten();
  useEffect(() => {
    if (!verlaufDa) return undefined;
    let abbruch = null;
    const uhr = setTimeout(() => {
      const marke = bestandsMarke(stapel, karten);
      if (lesen().marke === marke) return;
      abbruch = suchen(stapel, kartenNachStapel, (paare) => {
        const vorher = JSON.stringify(doppelteFunde());
        const funde = paare.filter(istDoppelt).map((p) => [p.a.id, p.b.id]);
        try { localStorage.setItem(SCHLUESSEL, JSON.stringify({ marke, funde })); } catch { return; }
        if (JSON.stringify(funde) === vorher) return;
        geraetGeaendert();
        window.dispatchEvent(new CustomEvent(STELLEN_EREIGNIS, { detail: ["doppelte"] }));
      });
    }, RUHE);
    return () => { clearTimeout(uhr); abbruch?.(); };
  }, [verlaufDa, stapel, karten, kartenNachStapel]);
}
