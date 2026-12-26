/*
 * Eine Karte zur Probe: einschätzen, aufdecken, bewerten, mit den Knöpfen des
 * echten Abrufens. Sie ist nur Zeichnung: kein Stapel, keine Antwort, kein
 * Lernstand. Danach sinkt sie in die Schicht, in der sie wirklich läge.
 */

import React, { useContext, useMemo, useRef } from "react";
import { PROBEKARTE, probeNachfrage, probeSatz } from "../../core/erststart.js";
import { NOTEN, NOTEN_NAMEN, neuerZustand } from "../../core/fsrs.js";
import { vorschau } from "../../core/lernstand.js";
import { terminKurz } from "../../core/rundenende.js";
import { STUFEN } from "../../core/rueckblick.js";
import Antworten from "../Antworten.jsx";
import Einschaetzung, { STUFEN as GEFUEHL } from "../Einschaetzung.jsx";
import { AntwortText, Passend } from "../Frage.jsx";
import { AnkerForm } from "../Lote.jsx";
import { KLEINSTE, useWandern } from "../abrufen/wandern.js";
import { Knopf, SymbolKnopf, ZurueckKnopf, useTastatur } from "../basis.jsx";
import { useBreit, useTippSchutz } from "../bedienung.js";
import Tiefen from "../rueckblick/Tiefen.jsx";
import Rahmen, { Dran } from "./Rahmen.jsx";

const WERTE = [NOTEN.NOCHMAL, NOTEN.SCHWER, NOTEN.GUT, NOTEN.LEICHT];

/** Was unter den Noten steht, wie bei einer echten neuen Karte gerechnet. */
function wannJeNote() {
  const jetzt = Date.now();
  const termine = vorschau({ basis: neuerZustand("probe", "td", null, null, jetzt),
    review: { id: "probe", cardId: "probe", richtung: "td", zeit: jetzt, flag: "normal" } });
  return Object.fromEntries(WERTE.map((n) => [n, terminKurz(jetzt + termine[n], jetzt)]));
}

const Erklaerung = ({ titel, text }) => <div className="erst-blase" role="note"><strong>{titel}</strong><p>{text}</p></div>;

function Gesunken({ probe, zurueck, aufSchliessen, fertig }) {
  const los = () => fertig();
  return (
    <Rahmen schritt="gesunken" zurueck={zurueck} aufSchliessen={aufSchliessen} weiter={los} fuss={<Knopf art="voll breit" onClick={los}>Zur Startseite</Knopf>}>
      <div className="erst-wasser">
        <Tiefen stufen={STUFEN.map((name) => ({ name }))} />
        <div className="erst-lot" aria-hidden="true"><span><i />
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round"><g transform="translate(12 1.7)"><AnkerForm w={1.8} /></g></svg></span></div>
      </div>
      <h1>Deine erste Karte ist unterwegs.</h1>
      <p>{probeSatz(probe)}</p>
      <p className="neben">Je öfter du sie weißt, desto tiefer sinkt sie. Das siehst du später unter Fortschritt.</p>
    </Rahmen>
  );
}

export default function Probe({ stand, setzen, zurueck, aufSchliessen, fertig }) {
  const probe = stand.probe || {}, auf = Boolean(probe.konfidenz), breit = useBreit(), dran = useContext(Dran);
  const mitte = useRef(null), wann = useMemo(wannJeNote, []);
  const schutz = useTippSchutz("probe:" + auf);
  const { aufdecken, klein, stil } = useWandern(mitte, { wo: "probe", auf, gross: breit ? 46 : 40, fest: breit });
  const sagen = (konfidenz) => aufdecken(() => setzen({ probe: { konfidenz } }));
  const bewerten = (note) => setzen({ probe: { ...probe, note } });
  useTastatur({
    Escape: zurueck,
    ...Object.fromEntries((auf ? WERTE : GEFUEHL.map(([w]) => w)).map((w, i) => [String(i + 1), { wenn: (e) => !e.repeat, fn: () => (auf ? bewerten : sagen)(w) }])),
  }, dran && !probe.note);
  if (probe.note) return <Gesunken probe={probe} zurueck={zurueck} aufSchliessen={aufSchliessen} fertig={fertig} />;
  const kleiner = !breit && auf;
  return (
    <div className={"abrufen erst-probe" + (auf ? " auf" : "")}>
      <header className="erst-kopf">
        <ZurueckKnopf onClick={zurueck} />
        <span className="dehnen">Zum Ausprobieren</span>
        {aufSchliessen ? <SymbolKnopf symbol="kreuz" titel="Einführung schließen" onClick={aufSchliessen} />
          : <button type="button" className="textknopf" onClick={() => fertig()}>Überspringen</button>}
      </header>
      <main ref={mitte} className="abruf-mitte">
        <Passend className="abruf-frage" style={kleiner ? stil : undefined} gross={breit ? 46 : kleiner ? klein : 40} klein={kleiner ? KLEINSTE : 22}>
          <div className="frage">{PROBEKARTE.frage}</div>
        </Passend>
        {auf && (
          <Passend className="abruf-loesung" gross={breit ? 40 : 34} klein={20}>
            <AntwortText text={PROBEKARTE.antwort} />
            <p className="abruf-zusatz neben">{PROBEKARTE.zusatz}</p>
          </Passend>)}
      </main>
      <footer className="abruf-unten">
        {auf ? <Erklaerung titel={probeNachfrage(probe.konfidenz)} text="Bewerte ehrlich, wie gut du es wusstest. Danach richtet sich, wann die Karte wiederkommt." />
          : <Erklaerung titel="Erst einschätzen, dann aufdecken" text="Überleg kurz im Kopf. Mit der Zeit siehst du, wann du deinem Gefühl trauen kannst." />}
        <div className="abruf-zeile"><span>{auf ? "Wie gut wusstest du es?" : "Wie sicher bist du?"}</span></div>
        {auf ? (
          <Antworten key="noten" label="Wie gut wusstest du es?" klasse="bewertung" schutz={schutz} waehlen={bewerten}
            wahl={WERTE.map((n) => ({ wert: n, inhalt: <><span className="bewertung-name">{NOTEN_NAMEN[n]}{breit && <kbd aria-hidden="true">{n}</kbd>}</span><span className="bewertung-wann">{wann[n]}</span></> }))} />
        ) : <Einschaetzung waehlen={sagen} schluessel="probe" />}
      </footer>
    </div>
  );
}
