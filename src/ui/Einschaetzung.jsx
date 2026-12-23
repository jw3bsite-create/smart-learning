/* „Wie sicher bist du?“ — drei Antworten in einer Pille, vor jeder Lösung. */

import React from "react";
import { KONFIDENZ } from "../core/fsrs.js";
import { useTippSchutz, useBreit } from "./bedienung.js";
import Antworten from "./Antworten.jsx";

export const STUFEN = [[KONFIDENZ.SICHER, "Sicher"], [KONFIDENZ.UNSICHER, "Unsicher"], [KONFIDENZ.KEINE_AHNUNG, "Keine Ahnung"]];

export default function Einschaetzung({ waehlen, schluessel = "" }) {
  const schutz = useTippSchutz("einschaetzung:" + schluessel);
  const breit = useBreit();
  return (
    <Antworten label="Wie sicher bist du?" klasse="einschaetzung" schutz={schutz} waehlen={waehlen}
      wahl={STUFEN.map(([wert, name], i) => ({ wert, inhalt: <span>{name}{breit && <kbd aria-hidden="true">{i + 1}</kbd>}</span> }))} />
  );
}
