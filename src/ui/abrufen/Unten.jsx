/*
 * Die Antworten unten: Feld, „Wie sicher bist du?“, dann die Bewertung. Immer
 * am selben Platz, damit der Daumen nicht suchen muss. `aufStart`: unter der
 * Frage der Startseite, ohne „Kommt nicht dran“ und „Warum lag ich falsch?“.
 *
 * Jede Karte hat ihre eigenen Knöpfe (`key={wo}`): Zieht die Runde nach, während
 * ein Finger aufliegt, gälte das Loslassen sonst für die nächste Karte (269).
 */

import React, { useEffect, useState } from "react";
import { NOTEN, NOTEN_NAMEN } from "../../core/fsrs.js";
import { hatFormel } from "../../core/formel.js";
import Antworten from "../Antworten.jsx";
import Einschaetzung from "../Einschaetzung.jsx";
import Formel from "../Formel.jsx";
import Zeichenleiste from "../Zeichenleiste.jsx";
import { ANTWORTFELD, useTippSchutz } from "../bedienung.js";
import { Knopf, SymbolKnopf, useMerker } from "../basis.jsx";

const WIE_GUT = "Wie gut wusstest du es?";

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
            {aufStart ? <div className="abruf-zeile"><span>{r.grund || WIE_GUT}</span></div>
              : breit ? <p className="abruf-frage-dazu">{r.grund || WIE_GUT}</p>
                : r.grund && <div className="bewertung-grund"><span className="abruf-meldung">{r.grund}</span></div>}
            <p className="nur-vorlesen" role="status">{r.grund}</p>
            <Bewertung key={wo} r={r} schutz={schutz} breit={breit} />
          </>
        )}
        {!lauf.innehalten && !r.probe && !aufStart && <button key={wo} type="button" className="abruf-leise" onClick={wenn(r.ausnehmen)}>Kommt nicht dran</button>}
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
      {einschaetzung ? <Einschaetzung key={wo} waehlen={waehlen} schluessel={wo + lauf.phase} />
        : rechenweg ? <Knopf key={wo} art="voll breit" disabled={!lauf.eingabe.trim()} onClick={wenn(r.schrittPruefen)}>{letzterSchritt ? "Weg abschließen" : "Nächster Schritt"}</Knopf>
          : <Knopf key={wo} art="voll breit" onClick={wenn(fertig)}>{r.danach && !r.aufgabe.wiederholung ? "Antwort fertig" : "Lösung zeigen"}</Knopf>}
    </footer>
  );
}

/* Nichts ist vorausgewählt, auch nicht nach abgehakten Punkten oder genau richtigem Text: Die Note wählt der Mensch (Regel 1). */
function Bewertung({ r, schutz, breit }) {
  /* Steht irgendwo beides, hält die zweite Zeile überall ihren Platz: Sonst rutschte „Nochmal“ tiefer als die anderen. */
  const zeilen = Math.max(1, ...Object.values(r.wann || {}).map((x) => x.length));
  return (
    <Antworten label={WIE_GUT} klasse="bewertung" schutz={schutz} waehlen={r.bewerten}
      wahl={[NOTEN.NOCHMAL, NOTEN.SCHWER, NOTEN.GUT, NOTEN.LEICHT].map((note) => ({ wert: note, blass: note === NOTEN.LEICHT && r.keinLeicht, inhalt: (
        <>
          <span className="bewertung-name">{NOTEN_NAMEN[note]}{breit && <kbd aria-hidden="true">{note}</kbd>}</span>
          {Array.from({ length: zeilen }, (_, i) => <span key={i} className={i ? "bewertung-dann" : "bewertung-wann"}>{r.wann?.[note][i] || "\u00a0"}</span>)}
        </>) }))} />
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
