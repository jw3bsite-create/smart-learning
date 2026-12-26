/*
 * Eine Sektion im Editor, im Kern „Abschnitt“ (core/abschnitte.js). Entfernt wird nur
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
      <input value={titel} placeholder="Sektion" aria-label="Sektion"
        onChange={(e) => { setTitel(e.target.value); umbenennen(e.target.value); }} />
      <span {...griff} className="symbolknopf bk-griff" title="Ziehen, um die Sektion zu verschieben"><Symbol name="griff" groesse={22} /></span>
      <Menue titel={titel || "Sektion"} knopf={<SymbolKnopf symbol="mehr" titel="Mehr zur Sektion" />}>
        <MenuePunkt symbol="plus" onClick={karteHier}>Karte hier anlegen</MenuePunkt>
        <MenuePunkt symbol="hoch" onClick={() => rueck(-1)}>Sektion nach oben</MenuePunkt>
        <MenuePunkt symbol="runter" onClick={() => rueck(1)}>Sektion nach unten</MenuePunkt>
        <MenuePunkt symbol="muell" gefahr onClick={entfernen}>Sektion entfernen</MenuePunkt>
      </Menue>
    </div>
  );
}
