/*
 * Eine Prüfung auf Zeit: ohne Sprachmodell, ohne Karten, ohne Nachschlagen.
 *
 * Alles andere in dieser App misst, wie gut man mit Hilfe zurechtkommt; hier
 * zeigt sich, was ohne sie bleibt. Ausgewertet wird erst nach der Abgabe, und
 * ohne Note: Geprüft wird nur, ob vorkommt, was man selbst hinterlegt hat.
 */

import React, { useEffect, useRef, useState } from "react";
import * as ki from "../core/ki.js";
import { abgabe, endeVon, kriterienVon, phaseVon, restText } from "../core/pruefung.js";
import { useDaten } from "../core/store.jsx";
import { datumKurz } from "../core/util.js";
import { Knopf, MenuePunkt, Pillen, titelKlasse } from "../ui/basis.jsx";
import { bestaetigen } from "../ui/Rueckfragen.jsx";
import { useSprachmodell } from "../ui/sprachmodell.js";
import Uebung, { NichtsZuUeben } from "../ui/ueben/Rahmen.jsx";
import WachsFeld from "../ui/WachsFeld.jsx";

const NAME = "Prüfung";
const SICHERN_ALLE_MS = 5000;
const KNAPP_MS = 10 * 60000;
const STAENDE = [{ wert: "ja", name: "Da" }, { wert: "unklar", name: "Unklar" }, { wert: "nein", name: "Fehlt" }];

export default function Pruefung({ pruefungId, aufSchliessen }) {
  const { pruefungen, pruefungAendern, pruefungLoeschen, fachVon } = useDaten();
  const p = pruefungen.find((x) => x.id === pruefungId);
  if (!p) {
    return <NichtsZuUeben uebung={NAME} titel="Diese Prüfung gibt es nicht mehr." text="Vielleicht hast du sie auf einem anderen Gerät gelöscht." knopf="Zurück" tun={aufSchliessen} aufSchliessen={aufSchliessen} />;
  }
  const phase = phaseVon(p);
  const aendern = (was) => pruefungAendern(p.id, was);
  const loeschen = async () => {
    if (!(await bestaetigen({ titel: "Prüfung löschen?", text: p.text ? "Auch dein Text verschwindet." : "Aufgabe und Kriterien verschwinden.", ja: "Löschen", gefahr: true }))) return;
    await pruefungLoeschen(p.id);
    aufSchliessen();
  };
  const rest = { p, aendern, aufSchliessen, fach: fachVon(p.subjectId), menue: <MenuePunkt symbol="muell" gefahr onClick={loeschen}>Löschen</MenuePunkt> };
  return phase === "davor" ? <Davor {...rest} /> : phase === "laeuft" ? <Schreiben {...rest} /> : <Danach {...rest} />;
}

const Titel = ({ p }) => <h1 className={titelKlasse(p.titel) ? "lang" : undefined}>{p.titel}</h1>;

function Davor({ p, aendern, aufSchliessen, fach, menue }) {
  return (
    <Uebung titel={NAME} aufSchliessen={aufSchliessen} art="blatt" menue={menue}>
      <main className="ueben-seite">
        <Titel p={p} />
        {fach && <p className="ueben-worum">{fach.name}</p>}
        <p className="neben">Kein Sprachmodell, keine Karten, kein Nachschlagen. {p.minuten ? "Ab dem Beginn läuft die Uhr " + p.minuten + " Minuten." : "Ohne Zeitgrenze."}{p.hilfsmittelfrei && " Auch keine Hilfsmittel."}</p>
        {p.aufgabe && <p className="aufgabe-text oben-24">{p.aufgabe}</p>}
        {!p.kriterien.length && <p className="neben oben-24">Du hast nicht hinterlegt, was darin stehen soll. Nachher lässt sich also nichts abgleichen.</p>}
      </main>
      <footer className="ueben-unten"><Knopf art="voll breit" onClick={() => aendern({ begonnen: Date.now() })}>Beginnen</Knopf></footer>
    </Uebung>
  );
}

function Uhr({ bis, aufAblauf }) {
  const [jetzt, setJetzt] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setJetzt(Date.now()), 1000); return () => clearInterval(t); }, []);
  const rest = bis - jetzt;
  const um = rest <= 0;
  useEffect(() => { if (um) aufAblauf(); }, [um]);
  return <span className={"aufgabe-uhr" + (rest < KNAPP_MS ? " ueber" : "")} role="timer">{restText(rest)}</span>;
}

function Schreiben({ p, aendern, menue }) {
  const [text, setText] = useState(p.text || "");
  const stand = useRef(null);
  stand.current = { text, gesichert: p.text || "", aendern };
  const abgegeben = useRef(false);

  /* Alle paar Sekunden und beim Weggehen sichern, auch mitten im Schreiben:
     Ein Absturz darf keine neunzig Minuten kosten. */
  const sichern = useRef(() => {
    const s = stand.current;
    if (!abgegeben.current && s.text !== s.gesichert) s.aendern({ text: s.text });
  }).current;
  useEffect(() => { const t = setInterval(sichern, SICHERN_ALLE_MS); return () => clearInterval(t); }, []);
  useEffect(() => {
    const verdeckt = () => { if (document.visibilityState === "hidden") sichern(); };
    window.addEventListener("pagehide", sichern);
    document.addEventListener("visibilitychange", verdeckt);
    return () => { window.removeEventListener("pagehide", sichern); document.removeEventListener("visibilitychange", verdeckt); sichern(); };
  }, []);

  const abgeben = () => {
    if (abgegeben.current) return;
    abgegeben.current = true;
    aendern(abgabe(p, stand.current.text, Date.now()));
    window.scrollTo({ top: 0 });
  };
  const fragen = async () => {
    if (await bestaetigen({ titel: "Abgeben?", text: "Danach lässt sich am Text nichts mehr ändern.", ja: "Abgeben", nein: "Weiterschreiben" })) abgeben();
  };
  const bis = endeVon(p);
  return (
    <Uebung titel={NAME} aufSchliessen={fragen} art="blatt" menue={menue} rechts={bis ? <Uhr bis={bis} aufAblauf={abgeben} /> : null}>
      <main className="ueben-seite">
        <Titel p={p} />
        {p.aufgabe && <details className="eigener-text" open><summary>Aufgabe</summary><p>{p.aufgabe}</p></details>}
        <WachsFeld value={text} onChange={(e) => setText(e.target.value)} autoFocus aria-label="Deine Antwort" placeholder="Deine Antwort" />
      </main>
      <footer className="ueben-unten"><Knopf art="voll breit" onClick={fragen}>Abgeben</Knopf></footer>
    </Uebung>
  );
}

function Danach({ p, aendern, aufSchliessen, fach, menue }) {
  const mitKi = useSprachmodell();
  const [laeuft, setLaeuft] = useState(false);
  const [fehler, setFehler] = useState("");
  const da = useRef(true);
  useEffect(() => () => { da.current = false; }, []);
  const kriterien = kriterienVon(p);
  const ja = kriterien.filter((k) => k.stand === "ja").length;
  const minuten = Math.round((p.gebrauchteZeit || 0) / 60000);

  const abgleichen = async () => {
    setLaeuft(true); setFehler("");
    try {
      const ergebnis = await ki.frageJson({ prompt: "kriterien", zweck: "Kriterien einer Prüfung", temperatur: 0.1, hoechstensZeichen: 2500,
        nutzerText: "Kriterien:\n" + p.kriterien.map((k, i) => (i + 1) + ". " + k).join("\n") + "\n\nText des Nutzers:\n" + p.text });
      await aendern({ ergebnis: Array.isArray(ergebnis) ? ergebnis : [] });
    } catch (e) {
      if (da.current) setFehler(String(e?.message || e));
    }
    if (da.current) setLaeuft(false);
  };

  return (
    <Uebung titel={NAME} aufSchliessen={aufSchliessen} art="blatt" menue={menue}>
      <main className="ueben-seite">
        <Titel p={p} />
        <p className="neben">{[fach?.name, datumKurz(p.abgegeben), minuten ? minuten + " Minuten" : ""].filter(Boolean).join(", ")}</p>
        {kriterien.length > 0 && (
          <section className="oben-32">
            <h2>{ja} von {kriterien.length} stehen da</h2>
            <p className="neben unten-12">Eine Note gibt es hier nicht. Du entscheidest je Punkt, ob er im Text steht.</p>
            {kriterien.map((k, i) => (
              <div key={i} className="kriterium">
                <p>{k.text}</p>
                {k.stelle && <p className="neben">Gefunden bei <q>{k.stelle}</q></p>}
                <Pillen label={k.text} wahl={STAENDE} wert={k.stand} setzen={(stand) => aendern({ selbstpruefung: { ...p.selbstpruefung, [i]: stand } })} />
              </div>
            ))}
            {mitKi && !p.ergebnis && <Knopf art="breit" className="oben-24" disabled={laeuft} onClick={abgleichen}>{laeuft ? "Wird gelesen …" : "Vom Sprachmodell suchen lassen"}</Knopf>}
            {fehler && <p className="fehlt" role="alert">{fehler}</p>}
          </section>
        )}
        <details className="eigener-text oben-32" open={!kriterien.length}><summary>Dein Text</summary><p>{p.text || "Du hast nichts geschrieben."}</p></details>
      </main>
      <footer className="ueben-unten"><Knopf art="voll breit" onClick={aufSchliessen}>Fertig</Knopf></footer>
    </Uebung>
  );
}
