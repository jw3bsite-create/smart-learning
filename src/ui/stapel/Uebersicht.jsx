/*
 * „Stapel“: oben, was heute dran ist, als Karten in der Farbe ihres Fachs,
 * darunter alle Stapel, nach Fach gegliedert oder sortiert.
 */

import React, { useEffect, useMemo, useState } from "react";
import { sucheOeffnen } from "./Suche.jsx";
import { useDaten } from "../../core/store.jsx";
import { filterFuer, stapelGruppen, unterordner, NACH_FACH } from "../../core/stapelliste.js";
import { dranText } from "../../core/warteschlange.js";
import { loteVon } from "../../core/lote.js";
import { fachStil } from "../../core/aussehen.js";
import { gehe, erstellenOeffnen } from "../wege.js";
import { aufgehen } from "../aufgehen.js";
import { bestaetigen } from "../Rueckfragen.jsx";
import { Knopf, Pillen, SymbolKnopf, Zeile } from "../basis.jsx";
import { Lote } from "../Lote.jsx";
import Seite from "../Seite.jsx";
import BeispielRest from "../BeispielRest.jsx";
import StapelListe, { OrdnerZeile, SortierKnopf, useStapelliste } from "./Liste.jsx";
import { useStapelAktionen } from "./Aktionen.jsx";

const AUFRAEUMEN = {
  ohneFach: "Ohne Fach kommt ein Stapel im Abrufen nicht dran. Halt ihn gedrückt, um ihn zu verschieben.",
  nieGelernt: "Aus diesen Stapeln hast du noch nie gelernt.",
};
/* Der Filter bleibt, solange die App offen ist: Zurück aus einem Stapel soll
   man dieselbe Liste finden. */
let letzterFilter = "alle";

function HeuteKarte({ stapel, fach, ...dran }) {
  const { kartenVon, zustaende } = useDaten();
  const karten = kartenVon(stapel.id);
  const lote = useMemo(() => loteVon(karten, zustaende, stapel), [karten, zustaende, stapel]);
  const weg = "/stapel/" + stapel.id;
  return (
    <button type="button" className="heute-karte fach" data-auf={weg} style={fachStil(fach.farbe)}
      onClick={(e) => aufgehen(e.currentTarget, weg)}>
      <span className="heute-lote"><Lote lote={lote} rand={15} hoechstens={26} /></span>
      <span className="heute-text"><strong>{stapel.title || "Ohne Titel"}</strong><span>{dranText(dran)}</span></span>
    </button>
  );
}

/** Noch kein Stapel da. */
export function Leer() {
  const { neuLaden } = useDaten();
  const [laeuft, setLaeuft] = useState(false);
  const probieren = async () => {
    setLaeuft(true);
    try { await (await import("../../core/beispiel.js")).beispieldatenAnlegen(); await neuLaden(); } finally { setLaeuft(false); }
  };
  return (
    <div className="leerer-zustand">
      <p className="neben">Hier liegen deine Karten, in Stapeln nach Themen. Schreib sie selbst oder hol sie aus einer Datei, einem Foto oder Quizlet.</p>
      <Knopf art="voll breit" onClick={erstellenOeffnen}>Ersten Stapel anlegen</Knopf>
      <Knopf art="breit" disabled={laeuft} onClick={probieren}>{laeuft ? "Wird angelegt …" : "Mit Beispielen ausprobieren"}</Knopf>
    </div>
  );
}

/** `mitFilter`: so beginnt die Liste, etwa bei den Stapeln ohne Fach. */
export default function Uebersicht({ mitFilter = null }) {
  const { stapel, ordner, faecher, stapelLoeschen } = useDaten();
  const { heute, angaben, sortierung, setSortierung } = useStapelliste();
  const [gewaehlt, setGewaehlt] = useState(mitFilter || letzterFilter);
  const filterWahl = useMemo(() => filterFuer({ stapel, faecher, angaben }), [stapel, faecher, angaben]);
  const filter = filterWahl.some((f) => f.id === gewaehlt) ? gewaehlt : "alle";
  useEffect(() => { letzterFilter = filter; }, [filter]);
  const gruppen = useMemo(() => stapelGruppen({ stapel, faecher, angaben, sortierung, filter }), [stapel, faecher, angaben, sortierung, filter]);
  const ablagen = useMemo(() => unterordner({ ordner, stapel, faecher }), [ordner, stapel, faecher]);
  const [aufHalten, blatt] = useStapelAktionen();
  const gezeigt = gruppen.flatMap((g) => g.stapel);

  const alleWeg = async () => {
    if (!(await bestaetigen({ titel: gezeigt.length + " Stapel in den Papierkorb?", ja: "In den Papierkorb", gefahr: true,
      text: "Alle hier gezeigten Stapel liegen dann sechzig Tage im Papierkorb und lassen sich zurückholen." }))) return;
    for (const s of gezeigt) await stapelLoeschen(s.id);
  };

  return (
    <Seite titel="Stapel" className="stapel-uebersicht" rechts={<>
      <SymbolKnopf symbol="lupe" titel="Suchen" groesse={26} onClick={sucheOeffnen} />
      <SymbolKnopf symbol="plus" titel="Erstellen" groesse={26} onClick={erstellenOeffnen} />
    </>}>
      {!stapel.some((s) => !s.deleted) ? <Leer /> : (
        <>
          {heute.length > 0 && (
            <section>
              <h3 className="heute-kopf">Heute dran</h3>
              <div className="heute-reihe randlos">{heute.slice(0, 20).map((x) => <HeuteKarte key={x.stapel.id} {...x} />)}</div>
            </section>)}
          <div className="stapel-alle">
            <h2>Alle</h2>
            <SortierKnopf sortierung={sortierung} setSortierung={setSortierung} />
          </div>
          {filterWahl.length > 2 && (
            <Pillen art="marken" label="Welche Stapel" wahl={filterWahl.map((f) => ({ wert: f.id, name: f.name }))} wert={filter} setzen={setGewaehlt} />)}
          {AUFRAEUMEN[filter] && <p className="neben stapel-hinweis">{AUFRAEUMEN[filter]}</p>}
          <StapelListe gruppen={gruppen} angaben={angaben} sortierung={sortierung} aufHalten={aufHalten} />
          {AUFRAEUMEN[filter] && gezeigt.length > 1 && <Knopf art="breit gefahr" className="oben-24" onClick={alleWeg}>Alle {gezeigt.length} in den Papierkorb</Knopf>}
          {filter === "alle" && ablagen.length > 0 && (
            <section className="stapel-gruppe">
              <h3 className={"stapel-gruppe-kopf" + (sortierung === NACH_FACH ? "" : " oben-24")}>Ordner</h3>
              {ablagen.map((a) => <OrdnerZeile key={a.ordner.id} ordner={a.ordner} zahl={a.stapel} aufTipp={() => gehe("/ordner/" + a.ordner.id)} />)}
            </section>)}
          {filter === "alle" && stapel.filter((s) => !s.deleted).length > 1 && (
            <Zeile className="oben-24" name="Ähnliche Stapel" unter="Doppeltes finden und vergleichen" pfeil onClick={() => gehe("/aehnlich")} />)}
          <BeispielRest />
        </>)}
      {blatt}
    </Seite>
  );
}
