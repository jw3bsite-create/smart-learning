/* Die Lösung unter der Frage; Kernpunkte zum Abhaken (core/kernpunkte.js). */

import React from "react";
import { ohneKernpunkte } from "../../core/kernpunkte.js";
import { seitenFuerRichtung } from "../../core/ton.js";
import { useDaten } from "../../core/store.jsx";
import { Bild } from "../basis.jsx";
import Formel from "../Formel.jsx";
import { Passend } from "../Frage.jsx";
import Tonaufnahme from "../Tonaufnahme.jsx";
import { WegLoesung } from "./Rechenweg.jsx";

export default function Loesung({ r, breit }) {
  const { einstellungen } = useDaten();
  const { lauf, aufgabe, teile, punkte } = r;
  if (r.rechenweg) return <div className="abruf-loesung"><WegLoesung r={r} /></div>;
  const text = punkte.length ? ohneKernpunkte(teile.loesung) : teile.loesung;
  return (
    <Passend className={"abruf-loesung" + (punkte.length ? " punkte" : "")} gross={breit ? 32 : punkte.length ? 26 : 30} klein={19}>
      {r.genau ? <p className="abruf-getippt">Genau richtig</p>
        : r.getippt && <p className="abruf-getippt neben">Deine Antwort: <Formel text={r.getippt} /></p>}
      {text && <div className="frage"><Formel text={text} /></div>}
      {punkte.length > 0 && (
        <div className="kernpunkte" role="group" aria-label="Was davon hattest du?">
          {punkte.map((t, i) => (
            <button key={i} type="button" aria-pressed={lauf.haken.includes(i)} onClick={() => r.hakenUm(i)}>
              <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">
                <circle cx="13" cy="13" r="11.8" strokeWidth="1.6" /><path d="M8 13.5l3.5 3.5 6.5-7.5" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span><Formel text={t} /></span>
            </button>
          ))}
        </div>
      )}
      {teile.loesungBild && <Bild kennung={teile.loesungBild} aufgedeckt vergroessern />}
      {teile.zusatz && <p className="abruf-zusatz neben"><Formel text={teile.zusatz} /></p>}
      {aufgabe.karte.hint && <p className="abruf-zusatz neben">Hinweis: <Formel text={aufgabe.karte.hint} /></p>}
      <Tonaufnahme nurWennDa cardId={aufgabe.karte.id} seite={seitenFuerRichtung(aufgabe.richtung).loesung}
        autoAbspielen={einstellungen.eigeneStimmeAutomatisch} />
    </Passend>
  );
}
