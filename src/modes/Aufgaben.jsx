/*
 * Aufgaben (M9, core/aufgabe.js): Prüfungssimulation mit Operator,
 * Zeitvorgabe und Erwartungshorizont.
 *
 * Ablauf: Aufgabe wählen → Operator und Material lesen, die Uhr läuft, auf
 * Papier bearbeiten → „Fertig“ → Erwartungshorizont abhaken → Ergebnis mit
 * Datum und Punktzahl speichern (`sessions`, modus "aufgabe"). Keine Wirkung
 * auf den Plan.
 */

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useModus, ModusRahmen } from "./gemeinsam.jsx";
import { istAufgabe, erwartungshorizont, punkteVon, minutenVon, uhrText } from "../core/aufgabe.js";
import { ohneKernpunkte } from "../core/kernpunkte.js";
import { datumKurz } from "../core/util.js";
import { gehe } from "../ui/wege.js";
import { Knopf, Leer, Symbol } from "../ui/basis.jsx";
import Formel from "../ui/Formel.jsx";

function Uhr({ beginn, minuten }) {
  const [jetzt, setJetzt] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setJetzt(Date.now()), 500); return () => clearInterval(t); }, []);
  const vergangen = (jetzt - beginn) / 1000;
  const rest = minuten ? minuten * 60 - vergangen : null;
  return (
    <div className={"aufgabe-uhr mono" + (rest !== null && rest < 0 ? " ueber" : "")}>
      {rest === null ? uhrText(vergangen) : uhrText(rest)}
      <span className="klein matt">{rest === null ? " vergangen" : rest < 0 ? " überzogen" : " übrig"}</span>
    </div>
  );
}

export default function Aufgaben({ setId, aufSchliessen }) {
  const { karten, sitzungMerken, sitzungen } = useModus(setId);
  const aufgaben = useMemo(() => karten.filter(istAufgabe), [karten]);
  const [karte, setKarte] = useState(null);
  const [phase, setPhase] = useState("wahl");      // wahl | bearbeiten | abgleich | fertig
  const beginn = useRef(0);
  const [dauer, setDauer] = useState(0);
  const [haken, setHaken] = useState([]);
  const [ergebnis, setErgebnis] = useState(null);

  const versuche = (id) => (sitzungen || []).filter((s) => s.modus === "aufgabe" && s.cardId === id)
    .sort((a, b) => b.zeit - a.zeit);
  const horizont = useMemo(() => (karte ? erwartungshorizont(karte.definition) : []), [karte]);
  const stand = punkteVon(horizont, haken);

  if (!aufgaben.length) {
    return (
      <ModusRahmen titel="Aufgaben" symbol="papier" aufSchliessen={aufSchliessen}>
        <Leer titel="Keine Aufgaben in diesem Stapel"
          text="Im Editor eine Karte auf die Art Aufgabe (Prüfung) stellen: vorn Material und Aufgabenstellung, hinten der Erwartungshorizont mit • je Punkt." />
      </ModusRahmen>
    );
  }

  const starten = (k) => { setKarte(k); setHaken([]); setErgebnis(null); beginn.current = Date.now(); setPhase("bearbeiten"); };
  const fertig = () => { setDauer(Math.round((Date.now() - beginn.current) / 1000)); setPhase("abgleich"); };
  const speichern = async () => {
    const r = punkteVon(horizont, haken);
    await sitzungMerken({ setId, modus: "aufgabe", cardId: karte.id, punkte: r.erreicht, maxPunkte: r.moeglich,
      gesamt: horizont.length, richtig: haken.length, dauerSek: dauer, minuten: minutenVon(karte) });
    setErgebnis(r);
    setPhase("fertig");
  };

  return (
    <ModusRahmen titel="Aufgaben" symbol="papier" aufSchliessen={aufSchliessen}
      rechts={phase === "bearbeiten" ? <Uhr beginn={beginn.current} minuten={minutenVon(karte)} /> : null}>

      {phase === "wahl" && (
        <div className="liste">
          {aufgaben.map((k) => {
            const v = versuche(k.id)[0];
            return (
              <button key={k.id} type="button" className="listenzeile" onClick={() => starten(k)}>
                <Symbol name="papier" groesse={16} />
                <span className="dehnen">
                  <strong>{k.operator || "Aufgabe"}</strong>
                  <span className="klein matt eine-zeile" style={{ display: "block" }}>{(k.term || "").slice(0, 90)}</span>
                </span>
                <span className="klein matt">
                  {minutenVon(k) ? minutenVon(k) + " Min." : ""}
                  {v ? " · zuletzt " + v.punkte + "/" + v.maxPunkte : ""}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {karte && phase !== "wahl" && (
        <div className="frage-block aufgabe-blatt">
          {karte.operator && <div className="aufgabe-operator">{karte.operator}</div>}
          <div style={{ whiteSpace: "pre-wrap", textAlign: "left" }}><Formel text={karte.term} /></div>
        </div>
      )}

      {phase === "bearbeiten" && (
        <>
          <p className="klein matt oben-12 erklaerung">
            Bearbeite die Aufgabe auf Papier, wie in der Prüfung. Der Erwartungshorizont kommt erst danach.
          </p>
          <div className="reihe oben-16">
            <div className="dehnen" />
            <Knopf art="voll" onClick={fertig}>Fertig, Erwartungshorizont zeigen</Knopf>
          </div>
        </>
      )}

      {phase === "abgleich" && (
        <>
          {ohneKernpunkte(karte.definition) && (
            <div className="klein matt oben-12" style={{ whiteSpace: "pre-wrap" }}><Formel text={ohneKernpunkte(karte.definition)} /></div>
          )}
          <p className="klein matt oben-12 unten-8">Was davon steht auf deinem Papier? Abhaken.</p>
          <div className="kernpunkte">
            {horizont.map((h, i) => (
              <label key={i} className={"kernpunkt" + (haken.includes(i) ? " an" : "")}>
                <input type="checkbox" checked={haken.includes(i)}
                  onChange={() => setHaken((alt) => (alt.includes(i) ? alt.filter((x) => x !== i) : [...alt, i]))} />
                <span className="dehnen"><Formel text={h.text} /></span>
                <span className="klein matt mono">{h.punkte} P</span>
              </label>
            ))}
          </div>
          <div className="reihe oben-16">
            <span className="dehnen klein matt">{stand.erreicht} von {stand.moeglich} Punkten · {uhrText(dauer)} gebraucht</span>
            <Knopf art="voll" onClick={speichern}>Ergebnis speichern</Knopf>
          </div>
        </>
      )}

      {phase === "fertig" && ergebnis && (
        <div style={{ textAlign: "center" }} className="oben-16">
          <div style={{ fontFamily: "var(--schrift-karten)", fontSize: "var(--s-zahl)" }}>
            {ergebnis.erreicht}<span className="matt" style={{ fontSize: "var(--s-6)" }}> / {ergebnis.moeglich}</span>
          </div>
          <p className="matt">Punkte nach dem Erwartungshorizont. Gespeichert, ohne Wirkung auf den Plan.</p>
          {versuche(karte.id).length > 1 && (
            <div className="liste oben-16" style={{ textAlign: "left" }}>
              {versuche(karte.id).slice(1, 6).map((s) => (
                <div key={s.id} className="listenzeile" style={{ cursor: "default" }}>
                  <Symbol name="uhr" groesse={14} />
                  <span className="dehnen">{datumKurz(s.zeit)}</span>
                  <span className="mono klein">{s.punkte} / {s.maxPunkte}</span>
                </div>
              ))}
            </div>
          )}
          <div className="reihe oben-24" style={{ justifyContent: "center", flexWrap: "wrap" }}>
            <Knopf art="voll" onClick={() => { setKarte(null); setPhase("wahl"); }}>Andere Aufgabe</Knopf>
            <Knopf onClick={() => gehe("/stapel/" + setId)}>Zum Stapel</Knopf>
          </div>
        </div>
      )}
    </ModusRahmen>
  );
}
