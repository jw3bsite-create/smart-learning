/*
 * Was auf- oder zuklappt, verschiebt alles darunter. Die Höhe selbst zu
 * bewegen hieße, die Seite in jedem Bild neu zu setzen; in einem Stapel mit
 * hundert Karten hakt das. Darum klappt es sofort um, und was dadurch an
 * einen anderen Platz kommt, gleitet von seinem alten dorthin (Regel 247).
 */

import { useLayoutEffect, useRef } from "react";
import { bewegt } from "./uebergang.js";

export const GLEITEN = { duration: 340, easing: "cubic-bezier(0.3, 0, 0.1, 1)" };

/** Die Kinder von `el` und alles, was auf der Seite darunter folgt, soweit es im Bild steht. */
function stellen(el) {
  const map = new Map(), hoch = window.innerHeight;
  /* Teile mit `data-gleitet` sind nur ein Rahmen: Darin gleitet jede Zeile für sich. */
  const lesen = (k) => {
    if (k.dataset.gleitet !== undefined) { for (let z = k.firstElementChild; z; z = z.nextElementSibling) if (!lesen(z)) return false; return true; }
    const { top, height } = k.getBoundingClientRect();
    if (height && top < hoch * 1.6 && top + height > -hoch) map.set(k, top);
    return top < hoch * 1.6;
  };
  for (let k = el.firstElementChild; k; k = k.nextElementSibling) if (!lesen(k)) return map;
  for (let e = el; e && !e.matches(".mitte, .zwei-rechts, .dialog, main, body"); e = e.parentElement)
    for (let k = e.nextElementSibling; k; k = k.nextElementSibling) if (!lesen(k)) return map;
  return map;
}

/**
 * Hängt an `ref` (dem Behälter). Ändert sich `anlass`, gleitet alles, was
 * dadurch rückt. Gemessen wird beim Zeichnen, bevor sich etwas verschiebt.
 */
export function useGleiten(ref, anlass) {
  const zuletzt = useRef(anlass), vorher = useRef(null);
  if (zuletzt.current !== anlass) {
    zuletzt.current = anlass;
    vorher.current = ref.current && bewegt() ? stellen(ref.current) : null;
  }
  useLayoutEffect(() => {
    const alt = vorher.current;
    vorher.current = null;
    if (!alt || !ref.current) return;
    for (const [k, top] of stellen(ref.current)) {
      const d = (alt.has(k) ? alt.get(k) : top) - top;
      if (Math.abs(d) > 0.5) k.animate([{ transform: `translateY(${d}px)` }, { transform: "none" }], GLEITEN);
    }
  }, [anlass]);
}
