/*
 * Lernzeit unter „Fortschritt“: eine Linie je Tag, Woche oder Monat. Mit dem
 * Finger darüber gezogen, steht oben, was in der Zeit war. Darunter, wie sie
 * sich auf die Fächer verteilt.
 */

import React, { useMemo, useState } from "react";
import { useDaten } from "../../core/store.jsx";
import { GELOESCHT, dauerText, jahresBeginn, jeFach, monatsBeginn, wochenBeginn } from "../../core/lernzeit.js";
import { EINHEITEN, jahrText, raumText, raumZeilen, rueckblick } from "../../core/rueckblick.js";
import { fachStil } from "../../core/aussehen.js";
import { gehe } from "../wege.js";
import { useBreit } from "../bedienung.js";
import { AnStelle, useStelle } from "../stelle.js";
import { Dialog, HilfeLink, Pillen, Zeile, useMerker } from "../basis.jsx";
import Linienfeld from "../Linienfeld.jsx";

const ZEITRAEUME = [
  { wert: "woche", name: "Woche", von: wochenBeginn }, { wert: "monat", name: "Monat", von: monatsBeginn },
  { wert: "jahr", name: "Jahr", von: jahresBeginn }, { wert: "gesamt", name: "Alles", von: () => -Infinity },
];

export function Lernzeit({ bloecke }) {
  const { reviews } = useDaten();
  const [einheit, setEinheit] = useMerker("lernzeitEinheit", "tag");
  const stelle = useStelle();
  const [tabelle, setTabelle] = useState(false);
  const amPC = useBreit();
  const raeume = useMemo(() => rueckblick(bloecke, reviews, einheit), [bloecke, reviews, einheit]);
  const letzter = raeume[raeume.length - 1];
  const raum = (id) => raeume.find((r) => r.id === id) || letzter;
  return (
    <section>
      <h2 className="nur-vorlesen">Lernzeit</h2>
      <Pillen label="Eine Linie steht für" wahl={EINHEITEN} wert={einheit} setzen={(e) => { stelle.setzen(null); setEinheit(e); }} />
      <div className="rueck-stand">
        <AnStelle stelle={stelle}>{(id) => {
          const der = raum(id), [abrufe, geschrieben] = raumZeilen(der);
          return <><p className="rueck-zahl">{dauerText(der.lernen)}</p><p>{der.lang}</p><p>{abrufe}</p><p>{geschrieben}</p></>;
        }}</AnStelle>
      </div>
      <Linienfeld key={einheit} name="Lernzeit durchgehen" lote={raeume} stelle={stelle} ersatz={letzter.id} beimZeigen={amPC}
        text={(id) => { const der = raum(id); return der.lang + ": " + dauerText(der.lernen) + ", " + raumText(der); }} />
      <p className="rueck-achse" aria-hidden="true"><span>{raeume[0].kurz}</span><span>{letzter.kurz}</span></p>
      <p className="neben oben-16">{jahrText(bloecke)} <HilfeLink frage="lernzeit" titel="Was als Lernzeit zählt" /></p>
      <Zeile className="oben-8" name="Als Tabelle" pfeil onClick={() => setTabelle(true)} />
      {tabelle && (
        <Dialog titel="Lernzeit" aufSchliessen={() => setTabelle(false)}>
          {[...raeume].reverse().map((r) => <Zeile key={r.id} name={r.lang} unter={raumText(r)} wert={dauerText(r.lernen)} />)}
        </Dialog>)}
    </section>
  );
}

export function ZeitJeFach({ bloecke }) {
  const { fachVon } = useDaten();
  const [raum, setRaum] = useMerker("lernzeitFach", "monat");
  const zeilen = useMemo(() => jeFach(bloecke || [], (ZEITRAEUME.find((z) => z.wert === raum) || ZEITRAEUME[1]).von(Date.now()), Infinity, fachVon), [bloecke, raum, fachVon]);
  const hoechst = Math.max(1, ...zeilen.map((z) => z.lernen));
  return (
    <section>
      <h2>Zeit je Fach</h2>
      <Pillen label="Zeitraum" wahl={ZEITRAEUME} wert={raum} setzen={setRaum} />
      {!zeilen.length && <p className="neben">In diesem Zeitraum noch nichts.</p>}
      {zeilen.map((z) => {
        const fach = z.subjectId && z.subjectId !== GELOESCHT ? fachVon(z.subjectId) : null;
        const inhalt = (
          <>
            <div><strong>{fach?.name || (!z.subjectId ? "Ohne Fach" : z.anzahl > 1 ? z.anzahl + " gelöschte Fächer" : "Gelöschtes Fach")}</strong><span>{dauerText(z.lernen)}</span></div>
            {z.erstellen > 0 && <span className="neben">{dauerText(z.erstellen)} an Karten geschrieben</span>}
            <i style={{ width: Math.max(1, (100 * z.lernen) / hoechst) + "%" }} />
          </>);
        return fach
          ? <button key={z.subjectId} type="button" className="zeit-fach fach" style={fachStil(fach.farbe)} onClick={() => gehe("/fach/" + fach.id)}>{inhalt}</button>
          : <div key={z.subjectId || "ohne"} className="zeit-fach">{inhalt}</div>;
      })}
    </section>
  );
}
