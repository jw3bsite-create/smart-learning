/* Alle Erklärungen; geschrieben wird in modes/Feynman.jsx. */

import React, { useState } from "react";
import { lageText } from "../core/erklaeren.js";
import { useDaten } from "../core/store.jsx";
import { datumKurz } from "../core/util.js";
import { Dialog, Knopf, Leer, SymbolKnopf, Zeile } from "./basis.jsx";
import Fachwahl from "./Fachwahl.jsx";
import Seite from "./Seite.jsx";
import { gehe, zurueck } from "./wege.js";

/** `vorgabe`: ein Stapel, von dem aus es losgeht. */
export default function Erklaerungen({ vorgabe = null }) {
  const { erklaerungen, fachVon } = useDaten();
  const [neu, setNeu] = useState(Boolean(vorgabe));
  const liste = [...erklaerungen].sort((a, b) => b.updatedAt - a.updatedAt);
  const weg = () => zurueck(vorgabe ? "/stapel/" + vorgabe.id : "/mehr");
  return (
    <Seite titel="Erklären" zurueck={weg} rechts={<SymbolKnopf symbol="plus" titel="Neues Thema" onClick={() => setNeu(true)} />}>
      {liste.length === 0 ? (
        <Leer titel="Erklär es jemandem" text="Schreib ein Thema in eigenen Worten auf, ohne nachzusehen. Wo du stockst, fehlt noch etwas.">
          <Knopf art="voll breit" onClick={() => setNeu(true)}>Neues Thema</Knopf>
        </Leer>
      ) : liste.map((x) => (
        <Zeile key={x.id} name={x.thema} unter={[fachVon(x.subjectId)?.name, datumKurz(x.updatedAt)].filter(Boolean).join(", ")} wert={lageText(x)} onClick={() => gehe("/erklaeren/" + x.id)} />
      ))}
      {neu && <NeuesThema vorgabe={vorgabe} aufSchliessen={() => (vorgabe ? weg() : setNeu(false))} />}
    </Seite>
  );
}

function NeuesThema({ vorgabe, aufSchliessen }) {
  const { erklaerungAnlegen } = useDaten();
  const [thema, setThema] = useState(vorgabe?.title || "");
  const [fach, setFach] = useState(vorgabe?.subjectId || null);
  const anfangen = async (e) => {
    e.preventDefault();
    if (!thema.trim()) return;
    const x = await erklaerungAnlegen({ thema: thema.trim(), subjectId: fach, setId: vorgabe?.id || null });
    if (x?.id) gehe("/erklaeren/" + x.id);
  };
  return (
    <Dialog titel="Was erklärst du?" aufSchliessen={aufSchliessen}>
      <form onSubmit={anfangen}>
        <input className="feld" autoFocus value={thema} onChange={(e) => setThema(e.target.value)} aria-label="Thema" placeholder="Zum Beispiel die Kettenregel" />
        <div className="unten-16 oben-8"><Fachwahl wert={fach} setzen={setFach} /></div>
        <Knopf art="voll breit" type="submit" disabled={!thema.trim()}>Anfangen</Knopf>
      </form>
    </Dialog>
  );
}
