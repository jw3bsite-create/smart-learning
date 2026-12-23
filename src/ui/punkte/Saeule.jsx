/*
 * Eine Säule von 0 bis 15 Punkten. Ziehen, Pfeiltasten: probiert aus und
 * meldet nur (`setzen`). Tippen oder Enter öffnet (`aufTipp`).
 *
 * Die Maus zieht sofort. Der Finger hält die Säule erst kurz ruhig, dann hebt
 * sie sich und folgt ihm; bewegt er sich vorher, scrollt die Seite (Regel 250).
 * Früher zog schon das erste Wischen, und wer nur scrollen wollte, verstellte
 * seine Punkte. Bricht der Browser den Zug ab, steht wieder da, was vorher galt.
 */

import React, { useEffect, useRef, useState } from "react";
import { PUNKTE_MAX, zahlZeigen } from "../../core/noten.js";

const JE_PUNKT = 14, AB_PX = 5;
const HALTEN = 300, ZITTERN = 8;     // ms und Punkte
const grenzen = (x) => Math.max(0, Math.min(PUNKTE_MAX, x));

export default function Saeule({ name, kurz, wert, geist = null, zahl = "", anteil = null, klasse = "", stil = null, setzen = null, aufTipp }) {
  const zug = useRef(null), gezogen = useRef(false);
  const selbst = useRef(null);
  const [gehoben, setGehoben] = useState(false);
  /* Nur die gehobene Säule hält das Scrollen auf. Der Horcher hängt von
     Anfang an da: Einen, der erst beim Halten dazukommt, übergeht das iPhone. */
  useEffect(() => {
    const el = selbst.current;
    const fest = (e) => { if (zug.current?.gehoben && e.cancelable) e.preventDefault(); };
    el.addEventListener("touchmove", fest, { passive: false });
    return () => { el.removeEventListener("touchmove", fest); clearTimeout(zug.current?.uhr); };
  }, []);
  const los = () => { clearTimeout(zug.current?.uhr); zug.current = null; setGehoben(false); };
  const ab = (e) => {
    gezogen.current = false;
    if (!setzen || e.button) return;
    const z = zug.current = { x: e.clientX, y: e.clientY, alt: wert, jetzt: wert, gehoben: false };
    if (e.pointerType === "mouse") {
      z.gehoben = true;
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* schon losgelassen */ }
      return;
    }
    z.uhr = setTimeout(() => { z.gehoben = true; gezogen.current = true; setGehoben(true); navigator.vibrate?.(8); }, HALTEN);
  };
  const ziehen = (e) => {
    const z = zug.current;
    if (z && !z.gehoben && Math.hypot(e.clientX - z.x, e.clientY - z.y) > ZITTERN) los();
    if (!z?.gehoben || (!gezogen.current && Math.abs(z.y - e.clientY) <= AB_PX)) return;
    gezogen.current = true;
    const neu = grenzen(Math.round((z.alt ?? 0) + (z.y - e.clientY) / JE_PUNKT));
    if (neu !== z.jetzt) { z.jetzt = neu; setzen(neu); }
  };
  const abbruch = () => {
    const z = zug.current;
    los();
    if (z && gezogen.current && z.alt !== z.jetzt) setzen(z.alt);
  };
  const taste = (e) => {
    const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 3, PageDown: -3 }[e.key];
    if (!d || !setzen) return;
    e.preventDefault();
    setzen(grenzen(Math.round(wert ?? 0) + d));
  };
  const h = (x) => Math.max(4, (x || 0) * JE_PUNKT) + "px";
  return (
    <button ref={selbst} type="button" className={"saeule " + klasse + ((wert ?? 0) < 2 ? " flach" : "") + (gehoben ? " gehoben" : "")}
      style={{ ...stil, "--h": h(wert), "--geist": h(Math.max(geist ?? 0, wert ?? 0)), ...(anteil === null ? {} : { flexGrow: Math.max(0.001, anteil) }) }}
      role="slider" aria-label={name} aria-orientation="vertical" aria-valuemin={0} aria-valuemax={PUNKTE_MAX}
      aria-valuenow={Math.round(wert ?? 0)} aria-valuetext={wert === null ? "noch keine Punkte" : zahlZeigen(Math.round(wert * 10) / 10) + " Punkte"} aria-readonly={!setzen}
      onPointerDown={ab} onPointerMove={ziehen} onPointerUp={los} onPointerCancel={abbruch} onContextMenu={(e) => e.preventDefault()}
      onKeyDown={taste} onClick={() => { if (!gezogen.current) aufTipp?.(); }}>
      <span className="saeule-rohr">{geist !== null && <i className="saeule-geist" />}<i className="saeule-voll" /></span>
      <span className="saeule-zahl">{zahl}</span>
      <span className="saeule-kurz">{kurz}</span>
    </button>
  );
}
