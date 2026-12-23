/*
 * Eine Säule von 0 bis 15 Punkten. Ziehen, Pfeiltasten: probiert aus und
 * meldet nur (`setzen`). Tippen oder Enter öffnet (`aufTipp`).
 *
 * Senkrecht gezogen wird nur an der Säule selbst; darüber scrollt die Seite
 * wie sonst, und seitlich überall. Bricht der Browser den Zug ab, steht
 * wieder da, was vorher galt.
 */

import React, { useRef } from "react";
import { PUNKTE_MAX, zahlZeigen } from "../../core/noten.js";

const JE_PUNKT = 14, AB_PX = 5;
const grenzen = (x) => Math.max(0, Math.min(PUNKTE_MAX, x));

export default function Saeule({ name, kurz, wert, geist = null, zahl = "", anteil = null, klasse = "", stil = null, setzen = null, aufTipp }) {
  const zug = useRef(null), gezogen = useRef(false);
  const ab = (e) => {
    gezogen.current = false;
    if (!setzen || e.button) return;
    zug.current = { y: e.clientY, alt: wert, jetzt: wert };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* schon losgelassen */ }
  };
  const ziehen = (e) => {
    const z = zug.current;
    if (!z || (!gezogen.current && Math.abs(z.y - e.clientY) <= AB_PX)) return;
    gezogen.current = true;
    const neu = grenzen(Math.round((z.alt ?? 0) + (z.y - e.clientY) / JE_PUNKT));
    if (neu !== z.jetzt) { z.jetzt = neu; setzen(neu); }
  };
  const abbruch = () => {
    const z = zug.current;
    zug.current = null;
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
    <button type="button" className={"saeule " + klasse + ((wert ?? 0) < 2 ? " flach" : "")}
      style={{ ...stil, "--h": h(wert), "--geist": h(Math.max(geist ?? 0, wert ?? 0)), ...(anteil === null ? {} : { flexGrow: Math.max(0.001, anteil) }) }}
      role="slider" aria-label={name} aria-orientation="vertical" aria-valuemin={0} aria-valuemax={PUNKTE_MAX}
      aria-valuenow={Math.round(wert ?? 0)} aria-valuetext={wert === null ? "noch keine Punkte" : zahlZeigen(Math.round(wert * 10) / 10) + " Punkte"} aria-readonly={!setzen}
      onPointerDown={ab} onPointerMove={ziehen} onPointerUp={() => { zug.current = null; }} onPointerCancel={abbruch}
      onKeyDown={taste} onClick={() => { if (!gezogen.current) aufTipp?.(); }}>
      <span className="saeule-rohr">{geist !== null && <i className="saeule-geist" />}<i className="saeule-voll" /></span>
      <span className="saeule-zahl">{zahl}</span>
      <span className="saeule-kurz">{kurz}</span>
      {setzen && <i className="saeule-griff" />}
    </button>
  );
}
