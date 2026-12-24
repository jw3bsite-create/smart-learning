/*
 * Fragen zur App (core/hilfe.js): eine Liste zum Suchen, jede Antwort auf
 * ihrer eigenen Seite (`#/hilfe/<frage>`). Dorthin führt auch jedes kleine „?“.
 */

import React, { useState } from "react";
import { FRAGEN, GRUPPEN } from "../core/hilfe.js";
import { Zeile } from "./basis.jsx";
import Seite from "./Seite.jsx";
import { gehe, zurueck } from "./wege.js";

const klein = (t) => String(t || "").toLowerCase();

function Antwort({ frage }) {
  return (
    <Seite titel="Fragen zur App" gross={false} className="hilfe-frage" zurueck={() => zurueck("/hilfe")}>
      <h2 className="unten-16">{frage.frage}</h2>
      <div className="hilfe-antwort unten-32">{frage.antwort.map((a, i) => <p key={i}>{a}</p>)}</div>
      <Zeile name="Alle Fragen" onClick={() => gehe("/hilfe")} />
    </Seite>
  );
}

export default function Hilfe({ frage = null }) {
  const [suche, setSuche] = useState("");
  const eine = frage && FRAGEN.find((f) => f.id === frage);
  if (eine) return <Antwort frage={eine} />;
  const worte = klein(suche).split(/\s+/).filter(Boolean);
  const treffer = FRAGEN.filter((f) => { const alles = klein(f.frage + " " + f.antwort.join(" ")); return worte.every((w) => alles.includes(w)); });
  return (
    <Seite titel="Fragen zur App" gross={false} zurueck={() => zurueck("/einstellungen")}>
      <input className="feld" type="search" placeholder="Suchen" aria-label="In den Fragen suchen" value={suche} onChange={(e) => setSuche(e.target.value)} />
      {GRUPPEN.map((g) => [g, treffer.filter((f) => f.gruppe === g.id)]).filter(([, eigene]) => eigene.length).map(([g, eigene]) => (
        <section key={g.id} className="teil">
          <h3>{g.name}</h3>
          {eigene.map((f) => <Zeile key={f.id} name={f.frage} onClick={() => gehe("/hilfe/" + f.id)} />)}
        </section>))}
      {!treffer.length && <p className="neben oben-24">Dazu gibt es noch keine Antwort. Versuch ein anderes Wort.</p>}
    </Seite>
  );
}
