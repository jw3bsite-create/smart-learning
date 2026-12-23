/*
 * Die Antworten unten: Feld, „Wie sicher bist du?“, dann die Bewertung. Immer
 * am selben Platz, damit der Daumen nicht suchen muss. `aufStart`: unter der
 * Frage der Startseite, ohne „Kommt nicht dran“ und „Warum lag ich falsch?“.
 */

import React, { useEffect, useState } from "react";
import { NOTEN, NOTEN_NAMEN } from "../../core/fsrs.js";
import { tageKurz } from "../../core/rundenende.js";
import { hatFormel } from "../../core/formel.js";
import Einschaetzung from "../Einschaetzung.jsx";
import Formel from "../Formel.jsx";
import Zeichenleiste from "../Zeichenleiste.jsx";
import { ANTWORTFELD, useTippSchutz } from "../bedienung.js";
import { Knopf, SymbolKnopf, useMerker } from "../basis.jsx";

const TAG = 86400000;
/** Der nächste Abstand unter jeder Bewertung. */
const abstand = (ms) => {
  if (ms === undefined) return "";
  const tage = Math.round(ms / TAG);
  if (tage < 1) return "gleich";
  if (tage < 100) return tageKurz(tage);
  return tage < 365 ? Math.round(tage / 30.44) + " Monate" : (tage / 365.25).toFixed(1).replace(".", ",").replace(",0", "") + " Jahre";
};

export default function Unten({ r, feld, feldOffen, wahlfrei, tippen, imKopf, waehlen, fertig, breit, aufStart = false }) {
  const { lauf, teile, rechenweg, wo } = r;
  const [zeichen, setZeichen] = useMerker("abrufZeichen", false);
  const schutz = useTippSchutz(lauf.phase + wo + lauf.schrittNr);
  const wenn = (fn) => (e) => { if (schutz.gilt(e)) fn(); };

  if (lauf.phase === "aufgedeckt") {
    return (
      <footer className="abruf-unten">
        {lauf.innehalten ? <Innehalten r={r} aufStart={aufStart} /> : (
          <>
            {aufStart ? <div className="abruf-zeile"><span>Wie gut wusstest du es?</span></div>
              : breit && <p className="abruf-frage-dazu">Wie gut wusstest du es?</p>}
            <Bewertung r={r} wenn={wenn} breit={breit} />
          </>
        )}
        {!lauf.innehalten && !r.probe && !aufStart && <button type="button" className="abruf-leise" onClick={wenn(r.ausnehmen)}>Kommt nicht dran</button>}
      </footer>
    );
  }

  const letzterSchritt = rechenweg && lauf.schrittNr + 1 >= teile.schritte.length;
  const einschaetzung = r.einTippOffen || lauf.phase === "konfidenz";
  return (
    <footer className="abruf-unten">
      {feldOffen && (
        <div className="abruf-feld">
          {hatFormel(lauf.eingabe) && <p className="abruf-vorschau"><Formel text={lauf.eingabe} /></p>}
          <input ref={feld} className="feld" value={lauf.eingabe} onChange={(e) => r.schreiben(e.target.value)} {...ANTWORTFELD}
            aria-label={rechenweg ? "Dieser Schritt" : "Deine Antwort"}
            placeholder={rechenweg ? "Dieser Schritt" : breit && r.einTippOffen ? "Deine Antwort, dann Enter" : "Deine Antwort"} />
          <SymbolKnopf symbol="sigma" titel="Zeichen und Formeln" aria-pressed={zeichen}
            onMouseDown={(e) => e.preventDefault()} onClick={() => setZeichen(!zeichen)} />
        </div>
      )}
      {feldOffen && zeichen && <Zeichenleiste feld={feld} />}
      {lauf.phase === "konfidenz" && r.danach && !rechenweg && r.getippt && <p className="abruf-getippt neben">{r.getippt}</p>}
      <div className="abruf-zeile">
        <span>{einschaetzung ? "Wie sicher bist du?" : rechenweg ? "Schritt " + (lauf.schrittNr + 1) + " von " + teile.schritte.length : ""}</span>
        {lauf.phase === "konfidenz" && r.danach && !rechenweg
          ? <button type="button" className="textknopf" onClick={r.weiterschreiben}>Weiterschreiben</button>
          : lauf.phase === "tippen" && wahlfrei && !rechenweg && (
            <button type="button" className="textknopf" onClick={() => (feldOffen ? imKopf() : tippen())}>{feldOffen ? "Lieber im Kopf" : "Lieber tippen"}</button>)}
      </div>
      {einschaetzung ? <Einschaetzung waehlen={waehlen} schluessel={wo + lauf.phase} />
        : rechenweg ? <Knopf art="voll breit" disabled={!lauf.eingabe.trim()} onClick={wenn(r.schrittPruefen)}>{letzterSchritt ? "Weg abschließen" : "Nächster Schritt"}</Knopf>
          : <Knopf art="voll breit" onClick={wenn(fertig)}>{r.danach && !r.aufgabe.wiederholung ? "Antwort fertig" : "Lösung zeigen"}</Knopf>}
    </footer>
  );
}

function Bewertung({ r, wenn, breit }) {
  const noten = [NOTEN.NOCHMAL, NOTEN.SCHWER, NOTEN.GUT, ...(r.leicht ? [NOTEN.LEICHT] : [])];
  const an = noten.indexOf(r.vorschlag);
  return (
    <div className="antwortpille bewertung" role="group" aria-label="Wie gut wusstest du es?" style={{ "--n": noten.length, "--an": Math.max(0, an) }}>
      <span className={"bewertung-wahl" + (an >= 0 ? " da" : "")} aria-hidden="true" />
      {noten.map((note, i) => (
        <button key={note} type="button" className={i === an ? "an" : undefined} onClick={wenn(() => r.bewerten(note))}>
          <span className="bewertung-name">{NOTEN_NAMEN[note]}{breit && <kbd aria-hidden="true">{note}</kbd>}</span>
          <span className="bewertung-wann">{abstand(r.abstaende?.[note])}</span>
        </button>
      ))}
    </div>
  );
}

/* Sicher, aber falsch: einen Augenblick nur die Lösung (core/abruflauf.js). */
function Innehalten({ r, aufStart }) {
  const { ab } = r.lauf.innehalten;
  const [frei, setFrei] = useState(Date.now() >= ab);
  useEffect(() => {
    const t = setTimeout(() => setFrei(true), Math.max(0, ab - Date.now()) + 20);
    return () => clearTimeout(t);
  }, [ab]);
  const aufgabe = r.aufgabe;
  return (
    <>
      <p className="abruf-innehalten">Du warst dir sicher. Lies die Lösung in Ruhe.</p>
      <Knopf art="voll breit" disabled={!frei} onClick={r.nachInnehalten}>Weiter</Knopf>
      {!r.probe && !aufStart && (
        <button type="button" className="abruf-leise" disabled={!frei} onClick={() => { r.nachInnehalten(); r.warumFalsch(aufgabe); }}>
          Warum lag ich falsch?</button>)}
    </>
  );
}
