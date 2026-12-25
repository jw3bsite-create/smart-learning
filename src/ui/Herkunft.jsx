/* Woher die Karte kommt, klein über der Frage (core/ueberfrage.js): Farbpunkt des Fachs und Stapelname, in einer Zeile. */

import React from "react";
import { fachStil } from "../core/aussehen.js";
import { herkunft } from "../core/ueberfrage.js";

export default function Herkunft({ fach, stapel, loesung }) {
  const h = herkunft({ fach: fach?.name, stapel: stapel?.title, loesung });
  if (!h) return null;
  return (
    <span className="neben herkunft" title={[h.fach, h.stapel].filter(Boolean).join(", ")}>
      {h.fach && fach.farbe && <i className="fach fach-punkt" style={fachStil(fach.farbe)} aria-hidden="true" />}
      <span className="eine-zeile">{h.stapel || h.fach}</span>
    </span>
  );
}
