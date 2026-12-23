/*
 * Der Zielbalken: hell, was erreicht ist, rot darunter hervor, was verschenkt
 * ist, blass weiter, was hochgerechnet dazukommt, und ein weißer Strich am
 * Ziel. Jede Schicht beginnt links und liegt auf der vorigen.
 */

import React from "react";

const anteil = (wert, max) => Math.max(0, Math.min(100, (100 * (wert || 0)) / max)) + "%";

export default function Balken({ max, erreicht = 0, verschenkt = 0, hochgerechnet = null, ziel = null, className = "" }) {
  return (
    <span className={"zielbalken " + className} aria-hidden="true">
      <span className="zb-bahn">
        {hochgerechnet !== null && hochgerechnet > erreicht && <span className="blass-voll" style={{ "--bis": anteil(hochgerechnet, max) }} />}
        {verschenkt > 0 && <span className="verschenkt" style={{ "--bis": `calc(${anteil(erreicht + verschenkt, max)} + 1px)` }} />}
        {erreicht > 0 && <span style={{ "--bis": anteil(erreicht, max) }} />}
      </span>
      {ziel !== null && ziel !== undefined && <span className="ziel" style={{ left: anteil(ziel, max) }} />}
    </span>
  );
}
