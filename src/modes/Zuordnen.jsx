/*
 * Zuordnen: Paare finden, auf Zeit.
 *
 * Sechs Paare liegen gemischt auf dem Tisch. Ein Fehlgriff kostet eine
 * Sekunde. Die beste Zeit je Stapel bleibt im Browser stehen; seit dem
 * 01.12.2026 läuft die Uhr oben rechts mit Millisekunden, die Bestzeit
 * daneben.
 */

import React, { useEffect, useRef, useState } from "react";
import { mische, ziehe, zeitGenau } from "../core/util.js";
import { gehe } from "../ui/wege.js";
import { Knopf, Symbol, Bild, Leer, useMerker } from "../ui/basis.jsx";
import { useModus, useBrauchbar, ModusRahmen, LeerKnoepfe } from "./gemeinsam.jsx";
import Formel from "../ui/Formel.jsx";

const PAARE = 6;

export default function Zuordnen({ setId, aufSchliessen }) {
  const { derStapel, karten, sitzungMerken, antwortVerbuchen } = useModus(setId);
  const [nurMarkierte, setNurMarkierte] = useState(false);
  const [plaettchen, setPlaettchen] = useState(null);
  const [gewaehlt, setGewaehlt] = useState(null);
  const [daneben, setDaneben] = useState(null);
  const [erledigt, setErledigt] = useState([]);
  const [start, setStart] = useState(0);
  const [strafe, setStrafe] = useState(0);
  const [jetzt, setJetzt] = useState(0);
  const [zeit, setZeit] = useState(null);
  const [bestzeit, setBestzeit] = useMerker("bestzeit:" + setId, null);
  const uhr = useRef(null);

  const brauchbare = useBrauchbar(karten, nurMarkierte);

  useEffect(() => {
    if (!start || zeit !== null) return;
    /* Jedes Bild neu: Die Millisekunden sollen laufen, nicht springen. */
    const schritt = () => { setJetzt(Date.now()); uhr.current = requestAnimationFrame(schritt); };
    uhr.current = requestAnimationFrame(schritt);
    return () => cancelAnimationFrame(uhr.current);
  }, [start, zeit]);

  const beginnen = () => {
    const gewaehlteKarten = ziehe(brauchbare, PAARE);
    const stuecke = [];
    for (const k of gewaehlteKarten) {
      stuecke.push({ id: k.id + ":a", paar: k.id, text: k.term, bild: k.termImage, karte: k });
      stuecke.push({ id: k.id + ":b", paar: k.id, text: k.definition, bild: k.defImage, karte: k });
    }
    setPlaettchen(mische(stuecke));
    setErledigt([]); setGewaehlt(null); setDaneben(null);
    setStrafe(0); setZeit(null); setStart(Date.now()); setJetzt(Date.now());
  };

  const anklicken = (stueck) => {
    if (zeit !== null || erledigt.includes(stueck.paar)) return;
    if (!gewaehlt) { setGewaehlt(stueck); return; }
    if (gewaehlt.id === stueck.id) { setGewaehlt(null); return; }

    if (gewaehlt.paar === stueck.paar) {
      const neueErledigt = [...erledigt, stueck.paar];
      setErledigt(neueErledigt);
      setGewaehlt(null);
      antwortVerbuchen(stueck.karte, "td", 2);
      if (neueErledigt.length * 2 >= plaettchen.length) {
        const gebraucht = Date.now() - start + strafe;
        setZeit(gebraucht);
        cancelAnimationFrame(uhr.current);
        if (bestzeit === null || gebraucht < bestzeit) setBestzeit(gebraucht);
        sitzungMerken({ setId, modus: "zuordnen", gesamt: PAARE, richtig: PAARE, dauer: gebraucht });
      }
    } else {
      setDaneben([gewaehlt.id, stueck.id]);
      setStrafe((s) => s + 1000);
      setTimeout(() => { setDaneben(null); setGewaehlt(null); }, 320);
    }
  };

  if (brauchbare.length < 4) {
    return (
      <ModusRahmen titel="Zuordnen" symbol="raster" aufSchliessen={aufSchliessen}>
        <Leer titel="Zu wenige Karten" text="Für dieses Spiel braucht es mindestens vier Karten.">
          <LeerKnoepfe setId={setId} nurMarkierte={nurMarkierte} aufAlle={() => setNurMarkierte(false)} />
        </Leer>
      </ModusRahmen>
    );
  }

  if (!plaettchen) {
    return (
      <ModusRahmen titel="Zuordnen" symbol="raster" aufSchliessen={aufSchliessen}>
        <h1>{derStapel.title}</h1>
        <p className="matt">
          Sechs Paare, gemischt. Tippe zusammengehörende Plättchen an, jeder
          Fehlgriff kostet eine Sekunde.
        </p>
        {bestzeit !== null && (
          <p className="marke gruen oben-4">
            <Symbol name="uhr" groesse={14} /> Bestzeit {zeitGenau(bestzeit)}
          </p>
        )}
        <label className="schalter oben-16">
          <input type="checkbox" checked={nurMarkierte}
            onChange={(e) => setNurMarkierte(e.target.checked)} />
          <span>Nur markierte Karten</span>
        </label>
        <Knopf art="voll gross" symbol="raster" style={{ marginTop: "var(--a-5)" }} onClick={beginnen}>
          Los
        </Knopf>
      </ModusRahmen>
    );
  }

  const laufend = zeit !== null ? zeit : (jetzt - start + strafe);

  return (
    <ModusRahmen titel="Zuordnen" symbol="raster" aufSchliessen={aufSchliessen}
      rechts={<>
        {strafe > 0 && <span className="marke rot">+{Math.round(strafe / 1000)} s</span>}
        {bestzeit !== null && (
          <span className="klein matt mono" title="Bestzeit in diesem Stapel">Best {zeitGenau(bestzeit)}</span>
        )}
        <span className="mono zuordnen-uhr">{zeitGenau(laufend)}</span>
      </>}>

      {zeit !== null ? (
        <div style={{ textAlign: "center", paddingTop: "var(--a-5)" }}>
          <Symbol name="uhr" groesse={38} />
          <h1 className="oben-12 mono">{zeitGenau(zeit)}</h1>
          <p className="matt">
            {bestzeit !== null && zeit <= bestzeit ? "Neue Bestzeit!" : `Bestzeit: ${zeitGenau(bestzeit)}`}
            {strafe > 0 && ` · ${Math.round(strafe / 1000)} Sekunden Strafe`}
          </p>
          <div className="reihe" style={{ justifyContent: "center", marginTop: "var(--a-5)", flexWrap: "wrap" }}>
            <Knopf art="voll gross" symbol="zurueckSetzen" onClick={beginnen}>Noch einmal</Knopf>
            <Knopf art="gross" onClick={() => gehe("/stapel/" + setId)}>Zum Stapel</Knopf>
          </div>
        </div>
      ) : (
        <div className="zuordnen-gitter">
          {plaettchen.map((p) => {
            let klasse = "plaettchen";
            if (erledigt.includes(p.paar)) klasse += " weg";
            else if (daneben?.includes(p.id)) klasse += " daneben";
            else if (gewaehlt?.id === p.id) klasse += " gewaehlt";
            return (
              <div key={p.id} className={klasse} onClick={() => anklicken(p)}>
                <div>
                  {p.bild && <Bild kennung={p.bild} klasse="" stil={{ maxHeight: 64, borderRadius: 6 }} />}
                  <div><Formel text={p.text} /></div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </ModusRahmen>
  );
}
