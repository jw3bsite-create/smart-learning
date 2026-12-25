/*
 * Punkte der Kursstufe: `/punkte` die Übersicht mit Halbjahren und Abi,
 * `/punkte/fach/<id>` ein Fach darin. Beides ist eine Seite, damit die
 * Übersicht beim Zurückkommen noch auf demselben Halbjahr steht.
 *
 * Säulen ziehen probiert nur aus: Es steht in dieser Komponente und sonst
 * nirgends, geschrieben wird allein über „Eintragen“ und die Blätter.
 */

import React, { useEffect, useMemo, useState } from "react";
import { useDaten } from "../../core/store.jsx";
import { faecherIm, laufendesHalbjahr } from "../../core/noten.js";
import { notenFarben } from "../../core/punkteseite.js";
import { FACHFARBEN } from "../Farbwahl.jsx";
import { ersetze } from "../wege.js";
import { useKurzmeldung } from "../Kurzmeldung.jsx";
import Uebersicht from "./Uebersicht.jsx";
import Fach from "./Fach.jsx";

const VORRAT = FACHFARBEN.map(([f]) => f);

export default function Punkte({ fachId = null }) {
  const { notenfaecher, faecher, einstellungen, setzeEinstellung } = useDaten();
  const offen = fachId ? notenfaecher.find((n) => n.id === fachId && !n.deleted) || null : null;
  const laufend = laufendesHalbjahr(notenfaecher, einstellungen.aktuellesHalbjahr).id;
  const [gewaehlt, setGewaehlt] = useState(() => offen?.halbjahr || laufend);
  const farben = useMemo(() => notenFarben(notenfaecher, faecher, VORRAT), [notenfaecher, faecher]);
  /* Hier und nicht in den beiden Ansichten: So übersteht „Zurücknehmen“ einen Blick ins Fach. */
  const [melden, meldung] = useKurzmeldung();
  /* Ein Halbjahr mit Fächern gilt als das laufende, sobald man es wählt: für
     Ziele, Startseite und das nächste Öffnen. Ein leeres sieht man nur an. */
  const waehlen = (h, neu = false) => {
    setGewaehlt(h);
    if (h !== "abi" && (neu || faecherIm(notenfaecher, h).length)) setzeEinstellung("aktuellesHalbjahr", h);
  };
  /* Ein Fach, das es nicht mehr gibt (gelöscht, alter Verweis). */
  const fehlt = Boolean(fachId) && !offen;
  useEffect(() => { if (fehlt) ersetze("/punkte"); }, [fehlt]);
  return (
    <>
      {offen ? <Fach key={offen.id} notenfach={offen} farben={farben} melden={melden} />
        : <Uebersicht halbjahr={gewaehlt} waehlen={waehlen} laufend={laufend} farben={farben} melden={melden} />}
      {meldung}
    </>
  );
}
