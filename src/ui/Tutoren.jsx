/* Die Liste der Fachtutoren. In „Mehr“ steht sie nicht (Wunsch des Nutzers), der Weg /tutor besteht. */

import React from "react";
import { TUTOREN } from "../core/tutor.js";
import { Zeile } from "./basis.jsx";
import Seite from "./Seite.jsx";
import { gehe, zurueck } from "./wege.js";

export default function Tutoren() {
  return (
    <Seite titel="Fachtutoren" zurueck={() => zurueck("/mehr")}>
      <p className="neben unten-24">Sie fragen, bis du selbst darauf kommst. Die Lösung bekommst du von keinem, auch nicht auf Bitten.</p>
      {TUTOREN.map((t) => <Zeile key={t.schluessel} name={t.name} unter={t.sperre[0].toUpperCase() + t.sperre.slice(1)} onClick={() => gehe("/tutor/" + t.schluessel)} />)}
    </Seite>
  );
}
