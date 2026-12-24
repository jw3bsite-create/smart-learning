/* Die zwei Zielbalken oben auf der Startseite; ein Tipp öffnet die Punkte. */

import React, { useMemo } from "react";
import { useDaten } from "../../core/store.jsx";
import { ABI_MAX, PUNKTE_MAX, abiStand, faecherIm, halbjahrSchnitt, halbjahrZiel, laufendesHalbjahr, punkteText } from "../../core/noten.js";
import { abiRest } from "../../core/abitur.js";
import { useAbitur } from "../abitur.js";
import { gehe } from "../wege.js";
import Balken from "../Balken.jsx";

export default function Ziele() {
  const { einstellungen, notenfaecher } = useDaten();
  const ziele = einstellungen.ziele || {};
  const h = laufendesHalbjahr(notenfaecher, einstellungen.aktuellesHalbjahr);
  const abi = useMemo(() => abiStand(notenfaecher, ziele.abi ?? null, h.id), [notenfaecher, ziele.abi, h.id]);
  const faecher = faecherIm(notenfaecher, h.id);
  const schnitt = halbjahrSchnitt(faecher);
  const hjZiel = halbjahrZiel(notenfaecher, h.id, ziele).wert;
  const rest = abiRest(useAbitur());
  if (abi.schnitt === null && abi.ziel === null && schnitt === null && hjZiel === null) {
    return rest && <button type="button" className="start-ziele" onClick={() => gehe("/einstellungen/abitur")}><span className="start-ziel"><span className="neben">Abi</span><b>{rest}</b></span></button>;
  }
  const wert = Math.round(abi.hochgerechnet ?? abi.erreicht);
  return (
    <button type="button" className="start-ziele" onClick={() => gehe("/punkte")}>
      <span className="nur-vorlesen">Zu deinen Punkten. </span>
      <span>
        <span className="start-ziel"><span><span className="neben">Abi</span>{rest && <b className="ziel-rest">{rest}</b>}</span>
          <span><b>{wert}</b>{abi.ziel !== null && <span className="neben">, Ziel {abi.ziel}</span>}</span></span>
        <Balken max={ABI_MAX} erreicht={abi.erreicht} verschenkt={abi.verschenkt} hochgerechnet={abi.hochgerechnet} ziel={abi.ziel} />
      </span>
      <span>
        <span className="start-ziel"><span className="neben">Halbjahr</span>
          <span><b>{schnitt === null ? "–" : punkteText(schnitt)}</b>{hjZiel !== null && <span className="neben">, Ziel {punkteText(hjZiel)}</span>}</span></span>
        <Balken max={PUNKTE_MAX} erreicht={schnitt ?? 0} ziel={hjZiel} />
      </span>
    </button>
  );
}
