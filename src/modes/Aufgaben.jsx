/*
 * Aufgaben (M9, core/aufgabe.js): eine Prüfungsaufgabe mit Operator und Zeit.
 *
 * Aufgabe wählen, auf Papier bearbeiten, danach den Erwartungshorizont
 * abhaken. Punkte und Dauer stehen in `sessions` (modus "aufgabe"), ohne
 * Wirkung auf den Plan.
 */

import React, { useEffect, useMemo, useRef, useState } from "react";
import { erwartungshorizont, istAufgabe, minutenVon, punkteVon, uhrText } from "../core/aufgabe.js";
import { ohneKernpunkte } from "../core/kernpunkte.js";
import { istRelevant } from "../core/model.js";
import Abhaken from "../ui/abrufen/Abhaken.jsx";
import { Bild, Knopf } from "../ui/basis.jsx";
import Formel from "../ui/Formel.jsx";
import UebenEnde from "../ui/ueben/Ende.jsx";
import Fruehere from "../ui/ueben/Fruehere.jsx";
import Uebung, { NichtsZuUeben } from "../ui/ueben/Rahmen.jsx";
import { useModus } from "./gemeinsam.js";

const NAME = "Aufgaben";

/** Mit Zeitvorgabe läuft sie rückwärts, danach zählt sie rot weiter. */
function Uhr({ beginn, minuten }) {
  const [jetzt, setJetzt] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setJetzt(Date.now()), 500); return () => clearInterval(t); }, []);
  const vergangen = (jetzt - beginn) / 1000;
  const rest = minuten ? minuten * 60 - vergangen : vergangen;
  return <span className={"aufgabe-uhr" + (rest < 0 ? " ueber" : "")} role="timer">{rest < 0 ? "über " : ""}{uhrText(Math.abs(rest))}</span>;
}

export default function Aufgaben({ setId, aufSchliessen }) {
  const { derStapel, karten, sitzungMerken, sitzungen } = useModus(setId);
  const aufgaben = useMemo(() => karten.filter((k) => istAufgabe(k) && istRelevant(k)), [karten]);
  const [karte, setKarte] = useState(null);
  const [phase, setPhase] = useState("wahl");      // wahl | bearbeiten | abgleich | fertig
  const [haken, setHaken] = useState([]);
  const [dauer, setDauer] = useState(0);
  const beginn = useRef(0);

  const versuche = (id) => (sitzungen || []).filter((s) => s.modus === "aufgabe" && s.cardId === id).sort((a, b) => b.zeit - a.zeit);
  const horizont = useMemo(() => (karte ? erwartungshorizont(karte.definition) : []), [karte]);
  const stand = punkteVon(horizont, haken);

  if (!aufgaben.length) {
    return <NichtsZuUeben uebung={NAME} setId={setId} titel="Noch keine Aufgaben." knopf="Karten bearbeiten" aufSchliessen={aufSchliessen}
      text="Eine Karte wird zur Prüfungsaufgabe, wenn du beim Bearbeiten ihre Art auf „Aufgabe“ stellst: vorn die Aufgabe, hinten der Erwartungshorizont." />;
  }

  const zeigen = (p) => { setPhase(p); window.scrollTo({ top: 0 }); };
  const starten = (k) => { setKarte(k); setHaken([]); beginn.current = Date.now(); zeigen("bearbeiten"); };
  const abgeben = () => { setDauer(Math.round((Date.now() - beginn.current) / 1000)); zeigen("abgleich"); };
  const speichern = () => {
    sitzungMerken({ setId, modus: "aufgabe", cardId: karte.id, punkte: stand.erreicht, maxPunkte: stand.moeglich,
      gesamt: horizont.length, richtig: haken.length, dauerSek: dauer, minuten: minutenVon(karte) });
    zeigen("fertig");
  };

  if (phase === "wahl") {
    return (
      <Uebung titel={NAME} aufSchliessen={aufSchliessen} art="blatt">
        <main className="ueben-start">
          <h1 className="seite-titel">{NAME}</h1>
          <p className="ueben-worum">{derStapel.title}</p>
          <p className="neben ueben-text">Bearbeite sie auf Papier, wie in der Prüfung. Danach hakst du ab, was drinsteht.</p>
          {aufgaben.map((k) => {
            const letzter = versuche(k.id)[0];
            return (
              <button key={k.id} type="button" className="listenzeile" onClick={() => starten(k)}>
                <span className="dehnen">
                  <span className="zeile-name">{k.operator || "Aufgabe"}</span>
                  <span className="zeile-unter eine-zeile">{(k.term || "").slice(0, 120)}</span>
                </span>
                <span className="zeile-wert">{letzter ? letzter.punkte + " von " + letzter.maxPunkte : minutenVon(k) ? minutenVon(k) + " Min." : ""}</span>
              </button>
            );
          })}
        </main>
      </Uebung>
    );
  }

  if (phase === "fertig") {
    return (
      <UebenEnde uebung={NAME} titel={stand.erreicht + " von " + stand.moeglich + "."} satz={"Punkte nach dem Erwartungshorizont, in " + (dauer < 60 ? "weniger als einer Minute" : dauer < 90 ? "einer Minute" : Math.round(dauer / 60) + " Minuten") + "."} aufSchliessen={aufSchliessen}
        karten={horizont.map((h, i) => ({ id: String(i), stand: haken.includes(i) ? "gut" : "falsch" }))}
        zweit={aufgaben.length > 1 ? { name: "Andere Aufgabe", tun: () => { setKarte(null); zeigen("wahl"); } } : { name: "Noch einmal", tun: () => starten(karte) }}>
        {versuche(karte.id).length > 1 && <Fruehere versuche={versuche(karte.id).slice(1, 6).map((s) => ({ id: s.id, zeit: s.zeit, wert: s.punkte + " von " + s.maxPunkte }))} />}
      </UebenEnde>
    );
  }

  const arbeit = phase === "bearbeiten";
  const vorweg = ohneKernpunkte(karte.definition, "aufgabe");
  return (
    <Uebung titel={NAME} aufSchliessen={aufSchliessen} art="blatt" rechts={arbeit && <Uhr beginn={beginn.current} minuten={minutenVon(karte)} />}>
      <main className="ueben-seite">
        <h1>{karte.operator || "Aufgabe"}</h1>
        <div className="aufgabe-text">
          <Formel text={karte.term} />
          {karte.termImage && <Bild kennung={karte.termImage} aufgedeckt={!arbeit} vergroessern />}
        </div>
        {!arbeit && (
          <section className="oben-32">
            <h2>Was steht auf deinem Papier?</h2>
            {vorweg && <p className="neben absaetze"><Formel text={vorweg} /></p>}
            <Abhaken name="Was steht auf deinem Papier?" punkte={horizont.map((h, id) => ({ id, text: h.text, wert: h.punkte + " P" }))}
              an={(i) => haken.includes(i)} um={(i) => setHaken((alt) => (alt.includes(i) ? alt.filter((x) => x !== i) : [...alt, i]))} />
          </section>
        )}
      </main>
      <footer className="ueben-unten">
        <Knopf art="voll breit" onClick={arbeit ? abgeben : speichern}>{arbeit ? "Fertig, vergleichen" : stand.erreicht + " von " + stand.moeglich + " Punkten"}</Knopf>
      </footer>
    </Uebung>
  );
}
