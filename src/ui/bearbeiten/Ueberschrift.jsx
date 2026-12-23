/*
 * Eine Zwischenüberschrift im Editor (core/abschnitte.js). Entfernt wird nur
 * sie, die Karten gehen in den Abschnitt davor. Zum Ziehen hat sie einen Griff:
 * Das Feld nimmt fast die ganze Zeile ein.
 */

import React, { useEffect, useState } from "react";
import { Menue, MenuePunkt, Symbol, SymbolKnopf } from "../basis.jsx";

export default function Ueberschrift({ abschnitt, griff, umbenennen, rueck, karteHier, entfernen }) {
  const [titel, setTitel] = useState(abschnitt.titel || "");
  useEffect(() => { setTitel(abschnitt.titel || ""); }, [abschnitt.titel]);
  return (
    <div className="bk-ueberschrift">
      <input value={titel} placeholder="Überschrift" aria-label="Überschrift"
        onChange={(e) => { setTitel(e.target.value); umbenennen(e.target.value); }} />
      <span {...griff} className="symbolknopf bk-griff" title="Ziehen, um die Überschrift zu verschieben"><Symbol name="griff" groesse={22} /></span>
      <Menue titel={titel || "Überschrift"} knopf={<SymbolKnopf symbol="mehr" titel="Mehr zur Überschrift" />}>
        <MenuePunkt symbol="plus" onClick={karteHier}>Karte hier anlegen</MenuePunkt>
        <MenuePunkt symbol="hoch" onClick={() => rueck(-1)}>Abschnitt nach oben</MenuePunkt>
        <MenuePunkt symbol="runter" onClick={() => rueck(1)}>Abschnitt nach unten</MenuePunkt>
        <MenuePunkt symbol="muell" gefahr onClick={entfernen}>Überschrift entfernen</MenuePunkt>
      </Menue>
    </div>
  );
}
