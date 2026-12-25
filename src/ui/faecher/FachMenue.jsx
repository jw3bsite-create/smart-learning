/* Die drei Punkte im offenen Fach. */

import React, { useState } from "react";
import { useDaten } from "../../core/store.jsx";
import { gehe, zurueck } from "../wege.js";
import { useOhneListe, useZweiSpalten } from "../bedienung.js";
import { bestaetigen } from "../Rueckfragen.jsx";
import { Menue, MenuePunkt, SymbolKnopf } from "../basis.jsx";
import Zusammenlegen, { ZusammenlegenPunkt } from "./Zusammenlegen.jsx";
import { AbrufenEinstellen, FaecherOrdnen, NameUndFarbe, NurBestimmte, StapelHolen } from "./Dialoge.jsx";

const BLAETTER = { name: NameUndFarbe, abrufen: AbrufenEinstellen, wahl: NurBestimmte, holen: StapelHolen, ordnen: FaecherOrdnen };

export default function FachMenue({ angabe }) {
  const { fach } = angabe;
  const { faecher, fachLoeschen } = useDaten();
  const [blatt, setBlatt] = useState(null);
  const zwei = useZweiSpalten();
  const [ohneListe, listeUm] = useOhneListe();
  const Blatt = BLAETTER[blatt];
  const auf = (b) => () => setBlatt(b);
  const loeschen = async () => {
    if (!(await bestaetigen({ titel: "Fach löschen?", ja: "Fach löschen", gefahr: true,
      text: "Nur das Fach „" + fach.name + "“ verschwindet. Seine Stapel und dein Lernstand bleiben, die Stapel stehen dann ohne Fach da und kommen im Abrufen nicht dran." }))) return;
    zurueck("/faecher");
    await fachLoeschen(fach.id);
  };
  return (
    <>
      <Menue titel={fach.name} knopf={<SymbolKnopf symbol="mehr" titel="Mehr zum Fach" groesse={26} />}>
        {angabe.stapel > 1 && <MenuePunkt symbol="haken" onClick={auf("wahl")}>Nur bestimmte Stapel abrufen</MenuePunkt>}
        {angabe.zahl > 0 && <MenuePunkt symbol="sprechblase" onClick={() => gehe("/fragen/" + fach.id)}>Fragen aus dem Fach</MenuePunkt>}
        {angabe.zahl > 0 && <MenuePunkt symbol="buch" onClick={() => gehe("/fehler/" + fach.id)}>Fehler in diesem Fach</MenuePunkt>}
        {angabe.zahl > 0 && <hr />}
        <MenuePunkt symbol="regler" onClick={auf("abrufen")}>Abrufen einstellen</MenuePunkt>
        <MenuePunkt symbol="stift" onClick={auf("name")}>Name und Farbe</MenuePunkt>
        <MenuePunkt symbol="hinauf" onClick={auf("holen")}>Stapel hierher holen</MenuePunkt>
        {faecher.length > 1 && <MenuePunkt symbol="sortieren" onClick={auf("ordnen")}>Fächer ordnen</MenuePunkt>}
        <ZusammenlegenPunkt onClick={auf("zusammen")} />
        <hr />
        {zwei && <MenuePunkt symbol="vollbild" title="Taste F" onClick={listeUm}>{ohneListe ? "Liste wieder zeigen" : "Liste ausblenden"}</MenuePunkt>}
        <MenuePunkt symbol="muell" gefahr onClick={loeschen}>Fach löschen</MenuePunkt>
      </Menue>
      {blatt === "zusammen" && <Zusammenlegen fachId={fach.id} aufSchliessen={() => setBlatt(null)} />}
      {Blatt && <Blatt fach={fach} aufSchliessen={() => setBlatt(null)} />}
    </>
  );
}
