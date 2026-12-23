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

/** Ein Wert, der nach acht Sekunden wieder verschwindet. */
export function useStehtKurz() {
  const [jetzt, setJetzt] = useState(null);
  useEffect(() => {
    if (!jetzt) return undefined;
    const t = setTimeout(() => setJetzt(null), STEHT_MS);
    return () => clearTimeout(t);
  }, [jetzt]);
  return [jetzt, setJetzt];
}

export function useKurzmeldung() {
  const [jetzt, setJetzt] = useStehtKurz();
  const melden = useCallback((text, { zurueck = null, knopf = "Rückgängig" } = {}) => setJetzt({ text, zurueck, knopf }), []);
  const meldung = jetzt && createPortal(
    <div className="meldung" role="status">
      <span className="dehnen">{jetzt.text}</span>
      {jetzt.zurueck && <button type="button" className="textknopf" onClick={() => { setJetzt(null); jetzt.zurueck(); }}>{jetzt.knopf}</button>}
    </div>, document.body);
  return [melden, meldung];
}
