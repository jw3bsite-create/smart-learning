/* Oben in der Runde: verlassen, wie weit, und alles Übrige hinter drei Punkten. */

import React, { useMemo, useState } from "react";
import { balkenStuecke } from "../../core/abruflauf.js";
import { frageText } from "../../core/aufgabenteile.js";
import { richtungName } from "../../core/model.js";
import { sprich } from "../../core/speech.js";
import { seitenFuerRichtung } from "../../core/ton.js";
import { useDaten } from "../../core/store.jsx";
import { gehe } from "../wege.js";
import Tonaufnahme from "../Tonaufnahme.jsx";
import { useBreit } from "../bedienung.js";
import { Dialog, Menue, MenuePunkt, SymbolKnopf, useTastatur } from "../basis.jsx";
import { Mengen } from "../RundenBlatt.jsx";
import DieseRunde from "./DieseRunde.jsx";

/* Muss zu den Tasten in modes/Abrufen.jsx passen. */
const KUERZEL = [
  [["1", "2", "3"], "Sicher, Unsicher, Keine Ahnung"],
  [["1", "2", "3", "4"], "Nach der Lösung: Nochmal, Schwer, Gut, Leicht"],
  [["Buchstabe"], "Lostippen öffnet das Feld"],
  [["↵"], "Schreiben beenden, danach die hervorgehobene Bewertung"],
  [["Leertaste"], "Lösung zeigen, wenn die Karte noch einmal kommt"],
  [["Z"], "Letzte Bewertung zurücknehmen"],
  [["E"], "Karte bearbeiten, sobald die Lösung da ist"],
  [["S"], "Karte markieren"],
  [["Esc"], "Runde verlassen, sie bleibt offen"],
];

/* Umfang, keine Auswahl (Regel 7): Welche Karten dazukommen, sagt der Plan. */
function Umfang({ r, gesamt, aufSchliessen }) {
  const [{ schon, alle, setzen }] = useState(r.umfang);
  return (
    <Dialog titel="Wie viele Karten?" aufSchliessen={aufSchliessen}>
      {schon > 0 && <p className="neben unten-16">{schon === 1 ? "Eine hast du schon, sie zählt mit." : schon + " hast du schon, sie zählen mit."}</p>}
      <Mengen offen={alle} schon={schon} ist={gesamt} waehlen={(id) => { setzen(id); aufSchliessen(); }} />
    </Dialog>
  );
}

export default function Kopf({ r, aufSchliessen, bearbeiten }) {
  const { einstellungen, fachVon } = useDaten();
  const { lauf, aufgabe, teile } = r;
  const auf = lauf.phase === "aufgedeckt";
  const balken = useMemo(() => balkenStuecke(lauf), [lauf.ergebnisse, lauf.aufgaben, lauf.stelle]);
  const breit = useBreit();
  const [fenster, setFenster] = useState(null);        // "umfang" | "runde" | "tasten" | "ton"
  useTastatur({ "?": () => setFenster("tasten") });
  const vorlesen = (text, seite) => sprich(text, seite === "dt" ? aufgabe.stapel?.defLang : aufgabe.stapel?.termLang, einstellungen.sprechTempo);
  /* Woher die Karte kommt, erst nach der Lösung: Vorher verriete es oft schon das Verfahren. */
  const herkunft = [fachVon(aufgabe.fachId)?.name, aufgabe.stapel?.title].filter(Boolean).join(", ");
  return (
    <header className="abruf-kopf">
      <SymbolKnopf symbol="kreuz" groesse={26} titel="Runde verlassen" onClick={aufSchliessen} />
      <div className="abruf-balken" role="progressbar" aria-label="Was schon sitzt" aria-valuemin={0} aria-valuemax={100}
        aria-valuenow={Math.round(100 * balken.stuecke.reduce((a, b) => a + b, 0) / balken.stuecke.length)}>
        {balken.stuecke.map((anteil, i) => <span key={i}><i style={{ transform: `scaleX(${anteil})` }} /></span>)}
      </div>
      <button type="button" className="abruf-noch" aria-label={"Noch " + balken.noch + ", Umfang ändern"} onClick={() => setFenster("umfang")}>noch {balken.noch}</button>
      <Menue titel={auf ? herkunft : "Diese Karte"} knopf={<SymbolKnopf symbol="mehr" titel="Mehr zu dieser Karte" />}>
        {auf && <p className="neben abruf-richtung">{richtungName(aufgabe.richtung, aufgabe.stapel)}</p>}
        <MenuePunkt symbol="laut" onClick={() => vorlesen(frageText(teile), aufgabe.richtung)}>Frage vorlesen</MenuePunkt>
        {auf && <MenuePunkt symbol="laut" onClick={() => vorlesen(teile.loesung, aufgabe.richtung === "dt" ? "td" : "dt")}>Lösung vorlesen</MenuePunkt>}
        {auf && !r.probe && <MenuePunkt symbol="mikro" onClick={() => setFenster("ton")}>Selbst sprechen</MenuePunkt>}
        <MenuePunkt symbol="stern" onClick={r.markieren}>{r.markiert ? "Markierung entfernen" : "Markieren"}</MenuePunkt>
        {auf && !r.probe && <MenuePunkt symbol="stift" onClick={bearbeiten}>Karte bearbeiten</MenuePunkt>}
        {!auf && !r.probe && <MenuePunkt symbol="haken" onClick={r.ausnehmen}>Kommt nicht dran</MenuePunkt>}
        {lauf.ergebnisse.length > 0 && <MenuePunkt symbol="zurueckSetzen" onClick={() => setFenster("runde")}>Bewertungen dieser Runde</MenuePunkt>}
        {breit && <MenuePunkt symbol="tastatur" onClick={() => setFenster("tasten")}>Tasten</MenuePunkt>}
        <MenuePunkt symbol="zahnrad" onClick={() => gehe("/einstellungen/lernen")}>Einstellungen</MenuePunkt>
      </Menue>
      {fenster === "umfang" && <Umfang r={r} gesamt={balken.gesamt} aufSchliessen={() => setFenster(null)} />}
      {fenster === "runde" && <DieseRunde r={r} aufSchliessen={() => setFenster(null)} />}
      {fenster === "ton" && (
        <Dialog titel="Selbst sprechen" aufSchliessen={() => setFenster(null)}>
          <p className="neben unten-16">Lies die Lösung laut vor. Deine eigene Stimme bleibt besser haften.</p>
          <Tonaufnahme cardId={aufgabe.karte.id} seite={seitenFuerRichtung(aufgabe.richtung).loesung} />
        </Dialog>
      )}
      {fenster === "tasten" && (
        <Dialog titel="Tasten" aufSchliessen={() => setFenster(null)}>
          <dl className="tasten-liste">
            {KUERZEL.map(([tasten, was]) => (
              <div key={was}><dt>{tasten.map((t) => <kbd key={t}>{t}</kbd>)}</dt><dd>{was}</dd></div>
            ))}
          </dl>
          <p className="neben">Beim Schreiben wählen Alt und die Ziffer.</p>
        </Dialog>
      )}
    </header>
  );
}
