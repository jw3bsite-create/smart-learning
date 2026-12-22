/*
 * Nichts mehr fällig: weiter mit neuen Karten oder mit vorgezogenen? Welche,
 * nimmt der Plan (baueWeitere). Vorgezogenes ist Übung und lässt die Termine.
 */

import React from "react";
import { Knopf } from "../basis.jsx";

export default function WeiterMit({ r }) {
  const { neu, vorziehen } = r.ausblick;
  const zahl = (n) => Math.min(10, n);
  return (
    <div className="weiter-mit">
      {neu > 0 && <Knopf art="voll breit" onClick={() => r.weiterMit("neu")}>{neu === 1 ? "Eine neue Karte" : zahl(neu) + " neue Karten"}</Knopf>}
      {vorziehen > 0 && (
        <Knopf art={neu > 0 ? "breit" : "voll breit"} onClick={() => r.weiterMit("vorziehen")}>
          {vorziehen === 1 ? "Eine Karte vorab üben" : zahl(vorziehen) + " Karten vorab üben"}</Knopf>
      )}
    </div>
  );
}
