/* „Wie sicher bist du?“ — drei Antworten in einer Pille, vor jeder Lösung. */

import React from "react";
import { KONFIDENZ } from "../core/fsrs.js";
import { useTippSchutz, useBreit } from "./bedienung.js";

export const STUFEN = [[KONFIDENZ.SICHER, "Sicher"], [KONFIDENZ.UNSICHER, "Unsicher"], [KONFIDENZ.KEINE_AHNUNG, "Keine Ahnung"]];

export default function Einschaetzung({ waehlen, schluessel = "" }) {
  const schutz = useTippSchutz("einschaetzung:" + schluessel);
  const breit = useBreit();
  return (
    <div className="antwortpille einschaetzung" role="group" aria-label="Wie sicher bist du?">
      {STUFEN.map(([wert, name], i) => (
        <button key={wert} type="button" onClick={(e) => schutz.gilt(e) && waehlen(wert)}>
          {name}{breit && <kbd aria-hidden="true">{i + 1}</kbd>}
        </button>
      ))}
    </div>
  );
}
