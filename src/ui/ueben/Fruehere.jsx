/* Frühere Versuche unter dem Ergebnis, die jüngsten zuerst. */

import React from "react";
import { datumKurz } from "../../core/util.js";

/** `versuche`: [{ id, zeit, wert }] */
export default function Fruehere({ versuche }) {
  if (!versuche.length) return null;
  return (
    <div className="ueben-liste">
      {versuche.map((v) => (
        <div key={v.id} className="listenzeile"><span className="dehnen">{datumKurz(v.zeit)}</span><span className="zeile-wert">{v.wert}</span></div>
      ))}
    </div>
  );
}
