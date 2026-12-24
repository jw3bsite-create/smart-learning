/*
 * Der Rahmen jeder Seite: ein Kopf, der oben klebt, darunter die große
 * Überschrift. Auf Hauptseiten erscheint der Titel im Kopf erst, wenn die
 * Überschrift unter ihm verschwunden ist.
 *
 *   titel      steht im Kopf und groß darüber
 *   zurueck    Weg, zu dem es ohne Verlauf ginge, oder eine Funktion; ohne ist es eine Hauptseite ohne Pfeil
 *   rechts     höchstens zwei Symboltasten
 *   gross      false: nur der Kopf nennt den Titel (Einstellungen)
 */

import React, { useEffect, useRef, useState } from "react";
import { ZurueckKnopf } from "./basis.jsx";
import { zurueck as wegZurueck } from "./wege.js";

/** Ist die Marke unter dem Kopf verschwunden? */
export function useVorbei() {
  const marke = useRef(null);
  const [vorbei, setVorbei] = useState(false);
  useEffect(() => {
    if (!marke.current || typeof IntersectionObserver === "undefined") return undefined;
    const kopf = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--kopf-px")) || 60;
    const auge = new IntersectionObserver(([e]) => setVorbei(!e.isIntersecting && e.boundingClientRect.top < kopf + 8),
      { rootMargin: `-${kopf}px 0px 0px 0px` });
    auge.observe(marke.current);
    return () => auge.disconnect();
  }, []);
  return [marke, vorbei];
}

export function Kopf({ titel, zurueck, rechts, sichtbar = true, className = "" }) {
  return (
    <header className={"kopf" + (className ? " " + className : "")}>
      <span className="kopf-platz">{zurueck && <ZurueckKnopf onClick={typeof zurueck === "string" ? () => wegZurueck(zurueck) : zurueck} />}</span>
      <span className={"kopf-titel" + (zurueck ? "" : " links") + (sichtbar ? "" : " verborgen")} aria-hidden={!sichtbar}>{titel}</span>
      <span className="kopf-platz rechts">{rechts}</span>
    </header>
  );
}

/** Seiten ohne Titel oben (Start): derselbe ruhige Rand unter Uhr und Kerbe, ohne Inhalt. */
export const Rand = () => <div className="kopf nur-rand" aria-hidden="true" />;

export default function Seite({ titel, ueberschrift, zurueck, rechts, gross = true, className = "", children }) {
  const [marke, vorbei] = useVorbei();
  const text = ueberschrift ?? titel;
  return (
    <div className={"mitte " + (gross ? "" : "nur-kopf ") + className}>
      <Kopf titel={titel} zurueck={zurueck} rechts={rechts} sichtbar={!gross || vorbei} />
      {gross ? <h1 ref={marke} className={"seite-titel" + (String(text).length > 24 ? " lang" : "")}>{text}</h1>
        : <h1 className="nur-vorlesen">{titel}</h1>}
      {children}
    </div>
  );
}
