/*
 * Der Rahmen jedes Schritts: oben Zurück und der Balken, unten der eine große
 * Knopf. Das Wasser daneben liegt außen herum (Erststart.jsx) und bleibt über
 * alle Schritte dasselbe.
 */

import React, { createContext, useContext } from "react";
import { GEZAEHLT } from "../../core/erststart.js";
import { SymbolKnopf, ZurueckKnopf, useTastatur } from "../basis.jsx";

/** Ob diese Seite gerade dran ist. Eine, die noch vergeht, hört nicht mehr auf Tasten. */
export const Dran = createContext(true);

export default function Rahmen({ schritt, zurueck, aufSchliessen, weiter = null, fuss, children }) {
  const nr = GEZAEHLT.indexOf(schritt);
  useTastatur({ ...(zurueck ? { Escape: zurueck } : {}), ...(weiter ? { Enter: { auchBeimTippen: true, wenn: (e) => !e.repeat && e.target?.tagName !== "INPUT", fn: weiter } } : {}) }, useContext(Dran));
  return (
    <main className="erst-seite" key={schritt}>
      {(zurueck || aufSchliessen) && (
        <header className="erst-kopf">
          {zurueck && <ZurueckKnopf onClick={zurueck} />}
          {nr >= 0 ? <div className="abruf-balken" role="img" aria-label={"Schritt " + (nr + 1) + " von " + GEZAEHLT.length}>{GEZAEHLT.map((s, i) => <span key={s}><i style={{ transform: `scaleX(${i <= nr ? 1 : 0})` }} /></span>)}</div> : <span className="dehnen" />}
          {aufSchliessen ? <SymbolKnopf symbol="kreuz" titel="Einführung schließen" onClick={aufSchliessen} /> : <span className="erst-gegen" />}
        </header>)}
      <div className="erst-inhalt">{children}</div>
      {fuss && <footer className="erst-fuss">{fuss}</footer>}
    </main>
  );
}
