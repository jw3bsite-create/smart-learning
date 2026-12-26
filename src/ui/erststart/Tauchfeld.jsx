/*
 * Das Wasser hinter dem Willkommen am Telefon (Maße: core/abtauchen.js). In Ruhe
 * schwingen Schnur und Anker kaum merklich, das Fischlein treibt; beides macht
 * das Stilblatt. Die Fahrt hinunter führt blaetter.js.
 */

import React from "react";
import { TAUCHLINIEN, TAUCHWASSER } from "../../core/abtauchen.js";
import { TIERE } from "../../core/ankerfeld.js";
import { WASSER } from "../../core/tauchgang.js";
import { AnkerForm } from "../Lote.jsx";

const FARBEN = { "--linie-wasser": WASSER.linie, "--anker-wasser": WASSER.anker };
const FISCHLEIN = TIERE[0];

export default React.memo(function Tauchfeld() {
  return (
    <div className="tauchfeld" aria-hidden="true" style={FARBEN}>
      <div className="tf-welt">
        <i className="tf-wasser" style={{ background: TAUCHWASSER }} />
        <i className="tf-licht" />
        {TAUCHLINIEN.map((l) => <i key={l.x} className={"af-linie" + (l.fern ? " fern" : "")} style={{ left: l.x + "%", height: l.laenge * 100 + "%" }} />)}
        <svg className="tf-fisch" viewBox={FISCHLEIN.feld} width="34" fill={FISCHLEIN.farbe} dangerouslySetInnerHTML={{ __html: FISCHLEIN.bild }} />
        <i className="tf-nebel" />
      </div>
      <div className="tf-lot"><div className="tf-pendel"><i />
        <svg className="af-anker" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round"><g transform="translate(12 1.7)"><AnkerForm w={1.6} faden={0.6} /></g></svg></div></div>
      <i className="tf-oben" />
    </div>
  );
});
