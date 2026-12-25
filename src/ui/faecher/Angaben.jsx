import React from "react";
import { infoText } from "../../core/faecherseite.js";
import { punkteText, PUNKTE_MAX } from "../../core/noten.js";
import Balken from "../Balken.jsx";

/** Die Zeilen, die beim Herausziehen und im offenen Fach zu sehen sind. */
export default function Angaben({ angabe, punkte, ohneText = false }) {
  return (
    <>
      {!ohneText && <span className="fk-info-zeile">{infoText(angabe)}</span>}
      {punkte.punkte !== null && (
        <span className="fk-stand">
          <span><span>Punkte</span><strong>{punkteText(punkte.punkte)}{punkte.ziel !== null ? ", Ziel " + punkteText(punkte.ziel) : ""}</strong></span>
          <Balken max={PUNKTE_MAX} erreicht={punkte.punkte} ziel={punkte.ziel} />
        </span>)}
      {angabe.sitzt !== null && (
        <span className="fk-stand">
          <span><span>Karten, die sitzen</span><strong>{Math.round(angabe.sitzt * 100)} %</strong></span>
          <Balken max={1} erreicht={angabe.sitzt} />
        </span>)}
    </>
  );
}
