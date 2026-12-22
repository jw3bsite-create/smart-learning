/*
 * „Fächer“ am PC: links die Fächer als Karten, rechts das offene Fach, ein
 * Ordner darin oder, solange nichts gewählt ist, was in den nächsten Wochen
 * kommt.
 */

import React, { useState } from "react";
import { useDaten } from "../../core/store.jsx";
import { rechtsText } from "../../core/faecherseite.js";
import { fachStil } from "../../core/aussehen.js";
import { gehe, erstellenOeffnen } from "../wege.js";
import { SymbolKnopf } from "../basis.jsx";
import { useFaecherStand } from "./stand.js";
import { FachAmPC } from "./Fach.jsx";
import FachOrdner from "./Ordner.jsx";
import Faecher, { ErsteFaecher } from "./Brieftasche.jsx";
import { Ausblick } from "./WasKommt.jsx";
import Kalenderausfuhr from "./Kalenderausfuhr.jsx";

export default function FaecherAmPC({ fachId = null, ordnerId = null }) {
  const { faecher } = useDaten();
  const { angaben, punkte, mitKarten, ohneKarten } = useFaecherStand();
  const [kalender, setKalender] = useState(false);
  if (!faecher.length) return <div className="mitte"><h1 className="seite-titel">Fächer</h1><ErsteFaecher /></div>;
  const offen = angaben.find((a) => a.fach.id === fachId);
  if (fachId && !offen) return <Faecher fachId={fachId} />;
  const liste = (mitKarten.length ? mitKarten : angaben).concat(ohneKarten.filter((a) => a === offen));
  return (
    <div className="zwei">
      <aside className="zwei-links" aria-label="Alle Fächer">
        <div className="zwei-kopf">
          <h1>Fächer</h1>
          <SymbolKnopf symbol="kalender" titel="Was kommt" groesse={24} aria-pressed={!offen} onClick={() => gehe("/faecher")} />
          <SymbolKnopf symbol="plus" titel="Erstellen" groesse={26} onClick={erstellenOeffnen} />
        </div>
        <div className="zwei-liste faecher-karten">
          {liste.map((a) => (
            <button key={a.fach.id} type="button" className={"fach-streifen fach" + (a === offen ? " hier" : "")} style={fachStil(a.fach.farbe)} data-fach={a.fach.id}
              aria-current={a === offen ? "page" : undefined} onClick={() => gehe("/fach/" + a.fach.id)}>
              <span>{a.fach.name}</span><span>{rechtsText(a)}</span>
            </button>))}
        </div>
      </aside>
      {offen && ordnerId ? <div className="zwei-rechts"><FachOrdner key={ordnerId} fachId={fachId} ordnerId={ordnerId} /></div>
        : offen ? <FachAmPC key={fachId} angabe={offen} punkte={punkte.get(fachId)} /> : (
          <div className="zwei-rechts was-kommt">
            <h2>Was kommt</h2>
            <Ausblick amPC ohneKarten={ohneKarten.map((a) => a.fach)} aufKalender={() => setKalender(true)} aufWeg={gehe} />
          </div>)}
      {kalender && <Kalenderausfuhr aufSchliessen={() => setKalender(false)} />}
    </div>
  );
}
