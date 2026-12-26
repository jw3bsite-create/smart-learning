/*
 * Einschätzung am PC: Der erste Satz sagt, ob du deinem Gefühl trauen kannst
 * und wo es dich täuscht. Darunter je Fach ein Balken, das schwächste oben.
 */

import React from "react";
import { GEFUEHL_AB, gefuehlJeFach, gefuehlSatz } from "../../core/rueckblick.js";
import { fachStil } from "../../core/aussehen.js";
import { gehe } from "../wege.js";
import { FachPunkt } from "../basis.jsx";
import Seite from "../Seite.jsx";
import { Behalten, Entwicklung, Gezaehlt, JeEinschaetzung, Teil, prozent } from "./Gefuehl.jsx";

function Fach({ fach, sicher, falsch, treffer, blass }) {
  return (
    <button type="button" className={"gefuehl-fach" + (blass ? " blass" : "")} style={fachStil(fach.farbe)} onClick={() => gehe("/fach/" + fach.id)}>
      <span className="gefuehl-name"><FachPunkt farbe={fach.farbe} />{fach.name}</span>
      <span className="gefuehl-balken" aria-hidden="true"><i style={{ flexGrow: sicher - falsch }} />{falsch > 0 && <i className="falsch" style={{ flexGrow: falsch }} />}</span>
      <b>{prozent(treffer)}</b>
      <span className="neben">{falsch} von {sicher} falsch</span>
    </button>
  );
}

export default function EinschaetzungAmPC({ e, faecher, setWahl }) {
  const { genug, wenig, taeuscht } = gefuehlJeFach(e, faecher);
  const [vor, name, nach] = gefuehlSatz(e, taeuscht);
  return (
    <Seite titel="Einschätzung" zurueck="/mehr" gross className="rueckblick rueck-pc">
      <p className="rueck-satz">{vor}{name && <b>{name}</b>}{nach}</p>
      {e.treffer !== null && <p className="neben">Wenn du „sicher“ sagst, stimmt es in {prozent(e.treffer)} der Fälle.</p>}
      <Teil e={e} setWahl={setWahl} />
      {genug.length + wenig.length > 0 && (
        <section>
          <h2>Sicher gesagt, und dann?</h2>
          {genug.map((k) => <Fach key={k.fach.id} {...k} />)}
          {wenig.length > 0 && <p className="neben gefuehl-wenig">Weniger als {GEFUEHL_AB} sichere Antworten, noch zu wenige für ein Urteil</p>}
          {wenig.map((k) => <Fach key={k.fach.id} {...k} blass />)}
        </section>)}
      <div className="rueck-paar gleichauf">
        <section><h2>Je Einschätzung</h2><JeEinschaetzung e={e} textOben /></section>
        <Behalten />
        <Entwicklung e={e} />
      </div>
      <Gezaehlt e={e} />
    </Seite>
  );
}
