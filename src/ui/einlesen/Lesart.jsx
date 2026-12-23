/* Wie eine Liste gelesen wird, wenn Anchor danebenrät. */

import React, { useState } from "react";
import { LESARTEN } from "../../core/einlesen.js";
import { ZEILEN_TRENNER } from "../../core/importer.js";
import { Dialog, HakenZeile, Knopf } from "../basis.jsx";

export default function Lesart({ wahl, setzen }) {
  const [offen, setOffen] = useState(false);
  const { lesart = null, eigen = "", zeile = "zeile", zeileEigen = "" } = wahl;
  const nimm = (neu) => setzen({ ...wahl, ...neu });
  return (
    <>
      <button type="button" className="textknopf unten-8" onClick={() => setOffen(true)}>Anders lesen</button>
      {offen && (
        <Dialog titel="Anders lesen" aufSchliessen={() => setOffen(false)} fuss={<Knopf art="voll" onClick={() => setOffen(false)}>Fertig</Knopf>}>
          <h3>Zwischen Frage und Antwort</h3>
          <div className="blatt-zeilen">{LESARTEN.map((l) => <HakenZeile key={String(l.wert)} name={l.name} an={lesart === l.wert} tun={() => nimm({ lesart: l.wert })} />)}</div>
          {lesart === "eigen" && <input className="feld klein unten-16" value={eigen} placeholder="Zum Beispiel |" aria-label="Zeichen zwischen Frage und Antwort" onChange={(e) => nimm({ eigen: e.target.value })} />}
          {lesart !== "abwechselnd" && (
            <>
              <h3 className="oben-16">Zwischen den Karten</h3>
              <div className="blatt-zeilen">{ZEILEN_TRENNER.map(([k, name]) => <HakenZeile key={k} name={name} an={zeile === k} tun={() => nimm({ zeile: k })} />)}</div>
              {zeile === "eigen" && <input className="feld klein unten-16" value={zeileEigen} placeholder="Zum Beispiel ;" aria-label="Zeichen zwischen den Karten" onChange={(e) => nimm({ zeileEigen: e.target.value })} />}
            </>)}
        </Dialog>)}
    </>
  );
}
