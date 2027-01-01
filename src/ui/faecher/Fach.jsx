/*
 * Das offene Fach unter seiner Karte: abrufen, Punkte, Prüfung, die Stapel
 * mit ihren Ordnern und die Klausuren. Was die Karte selbst zeigt, steht in
 * Brieftasche.jsx.
 */

import React, { Suspense, useMemo } from "react";
import { spaeter } from "../spaeter.js";
import { useDaten } from "../../core/store.jsx";
import { abrufKnopf, knopfSatz } from "../../core/stapelseite.js";
import { fachordnerListe, stapelImFach } from "../../core/fachordner.js";
import { rundenOrt, rundeBegonnen } from "../../core/runde.js";
import { chemieFach } from "../../core/ordnen.js";
import { rundeLaden, useRundeHier } from "../runde.js";
import { groesseFuerRunde } from "../rundenwahl.js";
import { gehe, erstellenOeffnen } from "../wege.js";
import { useZweiSpalten } from "../bedienung.js";
import { Knopf, SymbolKnopf } from "../basis.jsx";
import { OrdnerZeile } from "../stapel/Liste.jsx";
import StapelZeile from "../stapel/StapelZeile.jsx";
import { useStapelAktionen } from "../stapel/Aktionen.jsx";
import { loteVon } from "../../core/lote.js";
import { infoText } from "../../core/faecherseite.js";
import { fachStil } from "../../core/aussehen.js";
import { Lote } from "../Lote.jsx";
import FachMenue from "./FachMenue.jsx";
import Angaben from "./Angaben.jsx";
import Klausuren from "./Klausuren.jsx";
import { usePunkteEintragen } from "./stand.js";

const ReaktionDesTages = spaeter(() => import("../Reaktion.jsx"));

const nachTitel = (a, b) => (a.title || "").localeCompare(b.title || "", "de");

/** Der große Knopf für ein Fach oder einen Ordner darin. */
export function AbrufKnopf({ ort, angabe, amPC = false }) {
  const { basis, weg } = rundenOrt(ort);
  const offen = rundeBegonnen(rundeLaden(basis));
  useRundeHier(offen ? basis : null);
  const { text, menge } = abrufKnopf(angabe.heute), satz = amPC || offen ? "" : knopfSatz(angabe);
  return (
    <>
      <Knopf art={amPC ? "voll" : "voll breit"} onClick={() => { if (!offen && menge) groesseFuerRunde(menge); gehe(weg); }}>{offen ? "Runde fortsetzen" : text}</Knopf>
      {satz && <p className="neben stapel-satz">{satz}</p>}
    </>
  );
}

/** Die Ordner und Stapel einer Ebene: oben im Fach oder in einem Ordner darin. */
export function Material({ fach, ordnerId = null }) {
  const { stapel, ordner, kartenVon, zustaende } = useDaten();
  const amPC = useZweiSpalten();
  const [aufHalten, blatt] = useStapelAktionen();
  const ordnerHier = useMemo(() => fachordnerListe(stapel, ordner, fach.id, ordnerId), [stapel, ordner, fach.id, ordnerId]);
  const drin = useMemo(() => stapelImFach(stapel, ordner, fach.id, ordnerId).sort(nachTitel), [stapel, ordner, fach.id, ordnerId]);
  return (
    <>
      {ordnerHier.map((a) => <OrdnerZeile key={a.ordner.id} ordner={a.ordner} zahl={a.stapel} aufTipp={() => gehe("/fach/" + fach.id + "/ordner/" + a.ordner.id)} />)}
      {drin.map((s) => <StapelZeile key={s.id} stapel={s} karten={kartenVon(s.id)} zustaende={zustaende} fach={fach} aufHalten={aufHalten} amPC={amPC} />)}
      {blatt}
    </>
  );
}

function StapelTeil({ angabe }) {
  const { fach } = angabe;
  return (
    <section>
      <div className="karten-kopf"><h2>Stapel</h2><SymbolKnopf symbol="plus" titel="Neuer Stapel oder Ordner" groesse={26} onClick={erstellenOeffnen} /></div>
      <div className="fach-material">
        <Material fach={fach} />
        {!angabe.stapel && <p className="neben">Hier stehen die Stapel zu {fach.name}. Leg einen an, oder hol vorhandene über die drei Punkte oben hierher.</p>}
      </div>
    </section>
  );
}
const Gleichung = ({ fach }) => chemieFach([fach]) && <section className="oben-48"><Suspense fallback={null}><ReaktionDesTages /></Suspense></section>;

/** Das offene Fach am PC, rechts neben den Fächern (AmPC.jsx). */
export function FachAmPC({ angabe, punkte }) {
  const eintragen = usePunkteEintragen(angabe.fach, punkte.notenfachId);
  const { stapel, stapelVon, karten, zustaende } = useDaten();
  const { fach } = angabe;
  const lote = useMemo(() => {
    const drin = new Set(stapel.filter((s) => s.subjectId === fach.id && !s.deleted).map((s) => s.id));
    return loteVon(karten.filter((k) => drin.has(k.setId)), zustaende, stapelVon);
  }, [fach.id, stapel, stapelVon, karten, zustaende]);
  const satz = angabe.zahl > 0 ? knopfSatz(angabe) : "";
  return (
    <div className="zwei-rechts fach stapel-seite" style={fachStil(fach.farbe)}>
      <div className="stapel-fest frei">
        <header className="stapel-kopf">
          <div className="stapel-kopf-zeile">
            <div className="dehnen"><h1 className={fach.name.length > 24 ? "lang" : undefined}>{fach.name}</h1><p className="stapel-ort">{infoText(angabe)}</p></div>
            <div className="stapel-kopf-knoepfe">
              {angabe.zahl > 0 && <Knopf className="farbig" onClick={() => gehe("/pruefung/neu/fach/" + fach.id)}>Prüfung üben</Knopf>}
              {angabe.zahl > 0
                ? <AbrufKnopf amPC ort={{ fachId: fach.id }} angabe={angabe} />
                : <Knopf art="voll" onClick={erstellenOeffnen}>{angabe.stapel ? "Karten hinzufügen" : "Ersten Stapel anlegen"}</Knopf>}
              <FachMenue key={fach.id} angabe={angabe} />
            </div>
          </div>
          {lote.length > 0 && <span className="fach-lote"><Lote key={fach.id} lote={lote} rand={40} hoechstens={90} merken={"fach:" + fach.id} /></span>}
          {satz && <div className="stapel-saetze"><p className="stapel-satz">{satz}</p></div>}
          <div className="fach-staende">
            <Angaben angabe={angabe} punkte={punkte} ohneText />
          </div>
        </header>
      </div>
      <div className="fach-spalten">
        <StapelTeil angabe={angabe} />
        <div>
          <Klausuren fach={fach} />
          <button type="button" className="listenzeile oben-24" onClick={eintragen}><span className="dehnen">Punkte eintragen</span></button>
        </div>
      </div>
      <Gleichung fach={fach} />
    </div>
  );
}

export default function FachInhalt({ angabe, notenfachId = null }) {
  const { fach } = angabe;
  const eintragen = usePunkteEintragen(fach, notenfachId);
  return (
    <div className="fach-inhalt">
      <div className="stapel-knoepfe">
        {angabe.zahl > 0
          ? <AbrufKnopf ort={{ fachId: fach.id }} angabe={angabe} />
          : <Knopf art="voll breit" onClick={erstellenOeffnen}>{angabe.stapel ? "Karten hinzufügen" : "Ersten Stapel anlegen"}</Knopf>}
        <div className="knopf-paar">
          <Knopf art="gross" onClick={eintragen}>Punkte eintragen</Knopf>
          <Knopf art="gross" onClick={() => gehe("/pruefung/neu/fach/" + fach.id)}>Prüfung üben</Knopf>
        </div>
      </div>
      <StapelTeil angabe={angabe} />
      <Klausuren fach={fach} />
      <Gleichung fach={fach} />
    </div>
  );
}
