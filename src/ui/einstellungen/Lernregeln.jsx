/*
 * Einstellungen › Lernen › Lernregeln: die Maßnahmen der beiden Recherchen
 * (core/massnahmen.js), jede mit Schalter und dem Tag, seit dem sie gilt.
 */

import React from "react";
import { useDaten } from "../../core/store.jsx";
import { MASSNAHMEN, aktiv, umschalten } from "../../core/massnahmen.js";
import { datumKurz } from "../../core/util.js";
import { Zeile } from "../basis.jsx";
import { gehe } from "../wege.js";
import { SchalterZeile } from "./teile.jsx";

export default function Lernregeln() {
  const { einstellungen, setzeEinstellungen } = useDaten();
  return (
    <>
      <p className="neben unten-16">So lernt es sich nach der Forschung am besten. Ob eine Regel bei dir wirkt, zeigt die Auswertung.</p>
      <Zeile name="Auswertung" onClick={() => gehe("/auswertung")} />
      {MASSNAHMEN.map((m) => {
        const an = aktiv(einstellungen, m.id), seit = an && einstellungen.massnahmenSeit?.[m.id];
        return <SchalterZeile key={m.id} name={m.titel} unter={m.text + (seit ? " Seit " + datumKurz(seit) + "." : "")} an={an}
          setzen={(ja) => setzeEinstellungen(umschalten(einstellungen, m.id, ja))} />;
      })}
    </>
  );
}
