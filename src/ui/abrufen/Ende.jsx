/*
 * Das Ende einer Runde: Die Ansicht taucht an den Linien der Karten hinab bis
 * zur festesten (Tauchgang.jsx). Darunter stehen die Lerntage, ein Satz und wie
 * es weitergeht. War der Tag schon vor der Runde geschafft, fehlen Lerntage und
 * „Genug für heute.“, und der große Knopf führt weiter (Regel 288).
 */

import React, { useMemo, useRef, useState } from "react";
import { launeAmEnde } from "../../core/laune.js";
import { rundenLinien } from "../../core/rundenende.js";
import { endeDerKarte } from "../../core/klausuren.js";
import { mengenFuer } from "../../core/rundenwahl.js";
import { weitereRunde } from "../../core/straehne.js";
import { useDaten } from "../../core/store.jsx";
import { tauchText } from "../../core/tauchgang.js";
import Lerntage from "../Lerntage.jsx";
import Logbuch from "../Logbuch.jsx";
import { Mengen } from "../RundenBlatt.jsx";
import KarteBearbeiten from "../KarteBearbeiten.jsx";
import { Knopf, SymbolKnopf, useTastatur } from "../basis.jsx";
import DieseRunde from "./DieseRunde.jsx";
import Meldung from "./Meldung.jsx";
import Tauchgang from "./Tauchgang.jsx";
import WeiterMit from "./WeiterMit.jsx";

/** Erst danach gelten Tasten: Die letzte Bewertung kam oft selbst per Taste. */
const TASTEN_AB_MS = 700;

export default function Ende({ r, aufSchliessen }) {
  const { zustaende, reviews, verlaufDa, einstellungen, fachVon } = useDaten();
  const { lauf, ausblick } = r;
  const linien = useMemo(() => {
    const je = new Map(lauf.aufgaben.map((a) => [a.schluessel, a]));
    return rundenLinien(lauf.ergebnisse, zustaende, Date.now(), (s) => endeDerKarte(je.get(s)?.karte, fachVon(je.get(s)?.fachId)));
  }, [lauf.ergebnisse, zustaende]);
  const [angekommen, setAngekommen] = useState(false);
  const seit = useRef(Date.now());

  const mindest = Number(einstellungen.mindesttagAbrufe) || undefined;
  /* Solange ältere Antworten noch laden, feiert er nicht: Den Rekord kennt erst der ganze Verlauf. */
  const fisch = useMemo(() => {
    const l = launeAmEnde({ reviews, mindest });
    return { licht: l.licht, miene: verlaufDa ? l.miene : "froh" };
  }, [reviews, verlaufDa, mindest]);

  const weitere = useMemo(() => !r.probe && weitereRunde(reviews, lauf.ergebnisse.map((e) => e.zeit), { mindest }), [r.probe, reviews, lauf.ergebnisse, mindest]);

  const [logbuch, setLogbuch] = useState(false);
  const [wahl, setWahl] = useState(false);
  const [fenster, setFenster] = useState(false);
  const [bearbeitet, setBearbeitet] = useState(null);
  const mengen = ausblick.offen ? mengenFuer(ausblick.offen) : [];
  const kannWeiter = !lauf.cram && !r.probe && (ausblick.offen > 0 || ausblick.neu > 0 || ausblick.vorziehen > 0);
  const weiter = () => (mengen.length === 1 ? r.nochEineRunde(mengen[0].id) : setWahl(true));
  const weiterGross = weitere && kannWeiter;
  const amEnde = (e) => !e.repeat && Date.now() - seit.current > TASTEN_AB_MS;
  useTastatur({
    Enter: { wenn: (e) => amEnde(e) && !wahl && !e.target?.closest?.("button"), fn: weiterGross ? weiter : aufSchliessen },
    Escape: { wenn: amEnde, fn: () => (wahl ? setWahl(false) : aufSchliessen()) },
    z: r.rueckgaengig, Z: r.rueckgaengig,
    ...Object.fromEntries(mengen.map((m, i) => [String(i + 1), { wenn: (e) => amEnde(e) && wahl, fn: () => r.nochEineRunde(m.id) }])),
  });

  const uebung = r.uebungsRunde || lauf.ergebnisse.every((e) => e.flag !== "normal");
  const { titel, satz } = tauchText(linien, { offen: ausblick.offen, morgen: ausblick.morgen, uebung, probe: Boolean(r.probe), weitere });
  return (
    <>
      <Tauchgang className={"abruf-ende" + (angekommen ? " gesunken" : "")} linien={linien} {...fisch} aufAnkunft={() => setAngekommen(true)}
        oben={<SymbolKnopf symbol="mehr" titel="Diese Runde ansehen" onClick={() => setFenster(true)} />}>
        <div className="fall-meldung"><Meldung r={r} umbauen={setBearbeitet} /></div>
        <main className="abruf-ende-text">
          {!weitere && <button type="button" className="ende-lerntage" aria-haspopup="dialog" onClick={() => setLogbuch(true)}><Lerntage darf={angekommen} /></button>}
          {titel && <h1>{titel}</h1>}
          <p>{wahl ? (ausblick.offen ? "Wie viele Karten noch?" : "Alles Fällige ist geschafft. Womit weiter?") : satz}</p>
        </main>
        <footer className="abruf-unten">
          {wahl ? (
            <>
              {ausblick.offen ? <Mengen offen={ausblick.offen} waehlen={r.nochEineRunde} /> : <WeiterMit r={r} />}
              <button type="button" className="abruf-leise" onClick={() => setWahl(false)}>Doch nicht</button>
            </>
          ) : (
            <>
              <Knopf art="voll breit" onClick={weiterGross ? weiter : aufSchliessen}>{weiterGross ? "Noch eine Runde" : "Fertig"}</Knopf>
              {kannWeiter && <button type="button" className="abruf-leise" onClick={weiterGross ? aufSchliessen : weiter}>{weiterGross ? "Aufhören" : "Noch eine Runde"}</button>}
            </>
          )}
        </footer>
      </Tauchgang>
      {logbuch && <Logbuch ohneWeg aufSchliessen={() => setLogbuch(false)} />}
      {fenster && <DieseRunde r={r} aufSchliessen={() => setFenster(false)} bearbeiten={(k) => { setFenster(false); setBearbeitet(k); }} />}
      {bearbeitet && <KarteBearbeiten karte={bearbeitet} aufSchliessen={() => setBearbeitet(null)} aufGespeichert={r.karteErneuert} />}
    </>
  );
}
