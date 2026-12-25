/*
 * Eine kurze Meldung unten, meist mit „Rückgängig“. Sie verschwindet von
 * selbst; eine neue löst die alte ab.
 *
 *   const [melden, meldung] = useKurzmeldung();
 *   melden("Karte gelöscht", { zurueck: () => wiederherstellen("karte", id) });
 */

import React, { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";

const STEHT_MS = 8000;

/**
 * Ein Wert, der nach acht Sekunden wieder verschwindet. Es gilt die Uhr: Im Hintergrund steht der
 * Zeitgeber am iPhone still, und Stunden später nähme ein Tipp sonst noch etwas zurück.
 */
export function useStehtKurz() {
  const [jetzt, setJetzt] = useState(null);
  const zeigen = useCallback((was) => {
    const bis = Date.now() + STEHT_MS;
    setJetzt(was && { was: was.zurueck ? { ...was, zurueck: () => (Date.now() < bis ? was.zurueck() : setJetzt(null)) } : was, bis });
  }, []);
  useEffect(() => {
    if (!jetzt) return undefined;
    let t;
    const sehen = () => {
      clearTimeout(t);
      const rest = jetzt.bis - Date.now();
      if (rest <= 0) setJetzt(null); else t = setTimeout(sehen, Math.min(rest, STEHT_MS));
    };
    sehen();
    document.addEventListener("visibilitychange", sehen);
    return () => { clearTimeout(t); document.removeEventListener("visibilitychange", sehen); };
  }, [jetzt]);
  return [jetzt?.was || null, zeigen];
}

export function useKurzmeldung() {
  const [jetzt, setJetzt] = useStehtKurz();
  const melden = useCallback((text, { zurueck = null, knopf = "Rückgängig" } = {}) => setJetzt({ text, zurueck, knopf }), [setJetzt]);
  const meldung = jetzt && createPortal(
    <div className="meldung" role="status">
      <span className="dehnen">{jetzt.text}</span>
      {jetzt.zurueck && <button type="button" className="textknopf" onClick={() => { setJetzt(null); jetzt.zurueck(); }}>{jetzt.knopf}</button>}
    </div>, document.body);
  return [melden, meldung];
}

/* Für Meldungen, die ihre Seite überdauern: Die Wurzel steht einmal in der App. */
let ueberall = () => {};
export const meldeUeberall = (...was) => ueberall(...was);
export function KurzmeldungWurzel() {
  const [melden, meldung] = useKurzmeldung();
  useEffect(() => { ueberall = melden; }, [melden]);
  return meldung;
}
