/* Die zwei Zielbalken oben auf der Startseite; ein Tipp öffnet die Punkte. */

import React, { useMemo } from "react";
import { useDaten } from "../../core/store.jsx";
import { ABI_MAX, PUNKTE_MAX, abiStand, faecherIm, halbjahrSchnitt, halbjahrZiel, punkteText } from "../../core/noten.js";
import { gehe } from "../wege.js";
import { useNotenfaecher } from "../Probe.jsx";
import { laufendesHalbjahr } from "../Ziele.jsx";
import Balken from "../Balken.jsx";

export default function Ziele() {
  const { einstellungen } = useDaten();
  const notenfaecher = useNotenfaecher();
  const ziele = einstellungen.ziele || {};
  const h = laufendesHalbjahr(notenfaecher, einstellungen.aktuellesHalbjahr);
  const abi = useMemo(() => abiStand(notenfaecher, ziele.abi ?? null, h.id), [notenfaecher, ziele.abi, h.id]);
  const faecher = faecherIm(notenfaecher, h.id);
  const schnitt = halbjahrSchnitt(faecher);
  const hjZiel = halbjahrZiel(notenfaecher, h.id, ziele).wert;
  if (abi.schnitt === null && abi.ziel === null && schnitt === null && hjZiel === null) return null;
  const wert = Math.round(abi.hochgerechnet ?? abi.erreicht);
  return (
    <button type="button" className="start-ziele" onClick={() => gehe("/punkte")}>
      <span className="nur-vorlesen">Zu deinen Punkten. </span>
      <span>
        <span className="start-ziel"><span className="neben">Abi</span>
          <span><b>{wert}</b>{abi.ziel !== null && <span className="neben"> von {abi.ziel}</span>}</span></span>
        <Balken max={ABI_MAX} erreicht={abi.erreicht} verschenkt={abi.verschenkt} hochgerechnet={abi.hochgerechnet} ziel={abi.ziel} />
      </span>
      <span>
        <span className="start-ziel"><span className="neben">Halbjahr</span>
          <span><b>{schnitt === null ? "–" : punkteText(schnitt)}</b>{hjZiel !== null && <span className="neben"> von {punkteText(hjZiel)}</span>}</span></span>
        <Balken max={PUNKTE_MAX} erreicht={schnitt ?? 0} ziel={hjZiel} />
      </span>
    </button>
  );
}
