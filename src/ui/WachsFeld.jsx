/*
 * Ein Textfeld, das mit seinem Inhalt wächst, wie bei Quizlet (Wunsch des
 * Nutzers, 29.11.2026): Jede neue Zeile macht es höher, nichts verschwindet
 * hinter einem Rollbalken. Die kleinste Höhe bleibt, wie sie war
 * (`style.minHeight` bzw. das Stilblatt).
 *
 * Wo der Browser es selbst kann (`field-sizing: content`, Edge und Chrome),
 * macht es das Stilblatt. Sonst — ältere iPhones — wird gemessen: alle Felder
 * eines Zeichnens gemeinsam, erst lesen, dann schreiben, sonst rechnete der
 * Browser bei zweihundert Karten vierhundertmal die ganze Seite neu.
 */

import React, { forwardRef, useCallback, useEffect, useLayoutEffect, useRef } from "react";

const selbst = () => typeof CSS !== "undefined" && Boolean(CSS.supports?.("field-sizing", "content"));

const wartend = new Set();

function messen() {
  const felder = [...wartend].filter((f) => f.isConnected && f.offsetParent !== null);
  wartend.clear();
  /* Die Umgebung hält beim Messen ihre Höhe: Sonst schrumpft die Seite für
     einen Augenblick und springt beim Tippen weit unten nach oben. */
  const halt = felder.map((f) => [f.parentElement, f.parentElement.style.minHeight, f.parentElement.offsetHeight]);
  for (const [eltern, , hoehe] of halt) eltern.style.minHeight = hoehe + "px";
  for (const f of felder) f.style.height = "auto";
  const hoehen = felder.map((f) => f.scrollHeight + f.offsetHeight - f.clientHeight);
  felder.forEach((f, i) => { f.style.height = hoehen[i] + "px"; });
  for (const [eltern, vorher] of halt) eltern.style.minHeight = vorher;
}

function anpassen(feld) {
  if (!wartend.size) queueMicrotask(messen);     // noch vor dem nächsten Bild
  wartend.add(feld);
}

const WachsFeld = forwardRef(function WachsFeld({ className = "feld", value, ...rest }, verweis) {
  const feld = useRef(null);
  const setze = useCallback((el) => {
    feld.current = el;
    if (typeof verweis === "function") verweis(el);
    else if (verweis) verweis.current = el;
  }, [verweis]);

  useLayoutEffect(() => { if (feld.current && !selbst()) anpassen(feld.current); }, [value]);

  /* Wird das Feld schmaler (Drehen, Fenstergröße), braucht der Text mehr
     Zeilen. Nur auf die Breite achten — die Höhe setzen wir selbst. */
  useEffect(() => {
    const el = feld.current;
    if (!el || selbst() || !window.ResizeObserver) return undefined;
    let breite = el.offsetWidth;
    const auge = new ResizeObserver(() => {
      if (el.offsetWidth === breite) return;
      breite = el.offsetWidth;
      anpassen(el);
    });
    auge.observe(el);
    return () => auge.disconnect();
  }, []);

  return <textarea ref={setze} className={className + " wachsfeld"} value={value} {...rest} />;
});

export default WachsFeld;
