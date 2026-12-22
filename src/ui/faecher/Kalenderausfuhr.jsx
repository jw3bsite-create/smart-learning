/*
 * Termine in den Kalender des Telefons: eine Datei, kein Konto. Auf dem
 * iPhone ist das der einzige Weg, der ohne Rechte und ohne Server auskommt,
 * und der Kalender erinnert auch, wenn Anchor geschlossen ist.
 */

import React, { useState } from "react";
import { useDaten } from "../../core/store.jsx";
import { termineDatei, dateiname } from "../../core/kalender.js";
import { herunterladen } from "../../core/datei.js";
import { tageBis, tageText, kommendeKlausuren } from "../../core/klausuren.js";
import { Dialog, FachPunkt, Knopf } from "../basis.jsx";

const STUNDEN = Array.from({ length: 24 }, (_, i) => i);

export default function Kalenderausfuhr({ aufSchliessen }) {
  const { faecher } = useDaten();
  const [erinnern, setErinnern] = useState(true);
  const [stunde, setStunde] = useState(18);
  const [fertig, setFertig] = useState(false);
  const termine = faecher.map((f) => ({ fach: f, klausur: kommendeKlausuren(f)[0] })).filter((x) => x.klausur)
    .sort((a, b) => a.klausur.datum - b.klausur.datum);
  const schreiben = () => {
    herunterladen(dateiname(), termineDatei(faecher, { erinnerung: erinnern ? { stunde, minute: 0 } : null }), "text/calendar");
    setFertig(true);
  };
  return (
    <Dialog titel="In den Kalender" aufSchliessen={aufSchliessen}
      fuss={fertig ? <Knopf art="voll" onClick={aufSchliessen}>Fertig</Knopf>
        : <Knopf art="voll" disabled={!termine.length && !erinnern} onClick={schreiben}>Datei für den Kalender</Knopf>}>
      {fertig ? <p className="neben unten-16">Öffne die Datei und tippe auf „Hinzufügen“. Liest du sie später noch einmal ein, werden dieselben Termine aktualisiert.</p> : (
        <>
          <p className="neben unten-8">{termine.length ? "Der Kalender erinnert dich eine Woche und einen Tag vorher." : "Noch ist keine Klausur eingetragen. Das geht im Fach, ganz unten."}</p>
          {termine.map(({ fach, klausur }) => (
            <div key={fach.id} className="listenzeile"><FachPunkt farbe={fach.farbe} /><span className="dehnen">{fach.name}</span><span className="zeile-wert">{tageText(tageBis(klausur))}</span></div>))}
          <label className="schalter"><input type="checkbox" checked={erinnern} onChange={(e) => setErinnern(e.target.checked)} />
            <span>Jeden Tag ans Lernen erinnern</span></label>
          {erinnern && (
            <label className="beschriftet">Um<select className="feld" value={stunde} onChange={(e) => setStunde(Number(e.target.value))}>
              {STUNDEN.map((h) => <option key={h} value={h}>{h} Uhr</option>)}</select></label>)}
        </>)}
    </Dialog>
  );
}
