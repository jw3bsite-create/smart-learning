/*
 * Beim Aufdecken wandert die Frage nach oben und wird klein, mit denselben
 * Umbrüchen: Schrift und Breite schrumpfen gemeinsam. Ebenso gleitet sie von
 * der Startseite an ihren Platz im großen Abrufen (`anfang`). `schon`: Sie ist
 * längst gewandert und behält nur ihre Größe und ihre Umbrüche.
 */

import { useLayoutEffect, useRef } from "react";
import { bewegt } from "../uebergang.js";
import { textStelle } from "../Frage.jsx";

/* So klein wird die Frage beim Aufdecken, nie unter lesbare 17 Punkte. */
const KLEINER = 0.56;
export const KLEINSTE = 17;

export function useWandern(mitte, { wo, auf, gross = 40, fest = false, anfang = null, schon = false }) {
  const vorher = useRef(null);
  if (vorher.current === null) vorher.current = { wo, stelle: anfang };
  const aufdecken = (fn) => { vorher.current = { wo, stelle: textStelle(mitte.current) }; fn(); };
  const von = vorher.current.wo === wo ? vorher.current.stelle : null;
  const klein = !fest && von ? Math.max(KLEINSTE, von.schrift * KLEINER) : gross * KLEINER;

  const gewandert = useRef(schon ? wo + auf : null);
  useLayoutEffect(() => {
    if (!von || gewandert.current === wo + auf) return;
    gewandert.current = wo + auf;
    const nach = textStelle(mitte.current), text = mitte.current?.querySelector(".passend-text");
    if (!nach?.schrift || !von.schrift || !bewegt() || !text.animate) return;
    const platz = text.parentNode;
    platz.classList.add("wandert");
    text.animate([{ transform: `translate(${von.x - nach.x}px, ${von.y - nach.y}px) scale(${von.schrift / nach.schrift})`, opacity: 1 }, {}],
      { duration: 240, easing: "cubic-bezier(.3,0,.1,1)" }).finished.catch(() => {}).finally(() => platz.classList.remove("wandert"));
  }, [wo, auf]);

  /** Breite der kleinen Frage, damit sie genauso umbricht wie die große. */
  const stil = von && !fest ? { "--frage-breite": Math.ceil((von.breite * klein) / von.schrift + 1) + "px" } : undefined;
  return { aufdecken, klein, stil, von };
}
