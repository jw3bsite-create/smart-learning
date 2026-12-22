/*
 * Das offene Fach unter seiner Karte: abrufen, Punkte, Prüfung, die Stapel
 * mit ihren Ordnern und die Klausuren. Was die Karte selbst zeigt, steht in
 * Brieftasche.jsx.
 */

import React, { useMemo } from "react";
import { useDaten } from "../../core/store.jsx";
import { abrufKnopf, naechsterSatz } from "../../core/stapelseite.js";
import { ordnerImFach, stapelImFach, fachordnerZweig } from "../../core/fachordner.js";
import { rundenOrt } from "../../core/runde.js";
import { chemieFach } from "../../core/reaktionen.js";
import { rundeLaden } from "../runde.js";
import { groesseFuerRunde } from "../rundenwahl.js";
import { gehe, erstellenOeffnen } from "../wege.js";
import { Knopf, SymbolKnopf } from "../basis.jsx";
import { OrdnerZeile } from "../stapel/Liste.jsx";
import StapelZeile from "../stapel/StapelZeile.jsx";
import { useStapelAktionen } from "../stapel/Aktionen.jsx";
import ReaktionDesTages from "../Reaktion.jsx";
import Klausuren from "./Klausuren.jsx";

const nachTitel = (a, b) => (a.title || "").localeCompare(b.title || "", "de");

/** Der große Knopf für ein Fach oder einen Ordner darin. */
export function AbrufKnopf({ ort, heute, naechste }) {
  const { basis, weg } = rundenOrt(ort);
  const offen = Boolean(rundeLaden(basis));
  const { text, menge } = abrufKnopf(heute);
  return (
    <>
      <Knopf art="voll breit" onClick={() => { if (!offen && menge) groesseFuerRunde(menge); gehe(weg); }}>{offen ? "Runde fortsetzen" : text}</Knopf>
      {!heute && !offen && <p className="neben stapel-satz">{naechsterSatz(naechste)}</p>}
    </>
  );
}

/** Die Ordner und Stapel einer Ebene: oben im Fach oder in einem Ordner darin. */
export function Material({ fach, ordnerId = null }) {
  const { stapel, ordner, kartenVon, zustaende } = useDaten();
  const [aufHalten, blatt] = useStapelAktionen();
  const ordnerHier = useMemo(() => ordnerImFach(ordner, fach.id, ordnerId), [ordner, fach.id, ordnerId]);
  const drin = useMemo(() => stapelImFach(stapel, ordner, fach.id, ordnerId).sort(nachTitel), [stapel, ordner, fach.id, ordnerId]);
  const zahl = (o) => {
    const zweig = fachordnerZweig(ordner, o.id);
    return stapel.filter((s) => !s.deleted && s.subjectId === fach.id && zweig.has(s.folderId)).length;
  };
  return (
    <>
      {ordnerHier.map((o) => <OrdnerZeile key={o.id} ordner={o} zahl={zahl(o)} aufTipp={() => gehe("/fach/" + fach.id + "/ordner/" + o.id)} />)}
      {drin.map((s) => <StapelZeile key={s.id} stapel={s} karten={kartenVon(s.id)} zustaende={zustaende} fach={fach} aufHalten={aufHalten} />)}
      {blatt}
    </>
  );
}

export default function FachInhalt({ angabe, notenfachId = null }) {
  const { fach } = angabe;
  return (
    <div className="fach-inhalt">
      <div className="stapel-knoepfe">
        {angabe.zahl > 0
          ? <AbrufKnopf ort={{ fachId: fach.id }} heute={angabe.heute} naechste={angabe.naechste} />
          : <Knopf art="voll breit" onClick={erstellenOeffnen}>{angabe.stapel ? "Karten hinzufügen" : "Ersten Stapel anlegen"}</Knopf>}
        <div className="knopf-paar">
          <Knopf art="gross" onClick={() => gehe("/punkte" + (notenfachId ? "/fach/" + notenfachId : ""))}>Punkte eintragen</Knopf>
          <Knopf art="gross" onClick={() => gehe("/pruefung/neu/fach/" + fach.id)}>Prüfung üben</Knopf>
        </div>
      </div>
      <div className="karten-kopf"><h2>Stapel</h2><SymbolKnopf symbol="plus" titel="Neuer Stapel oder Ordner" groesse={26} onClick={erstellenOeffnen} /></div>
      <div className="fach-material">
        <Material fach={fach} />
        {!angabe.stapel && <p className="neben">Hier stehen die Stapel zu {fach.name}. Leg einen an, oder hol vorhandene über die drei Punkte oben hierher.</p>}
      </div>
      <Klausuren fach={fach} />
      {chemieFach([fach]) && <section className="oben-48"><h2 className="unten-16">Gleichung des Tages</h2><ReaktionDesTages /></section>}
    </div>
  );
}
