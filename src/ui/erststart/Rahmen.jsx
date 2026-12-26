/*
 * Der Rahmen jedes Schritts: oben Zurück und der Balken, unten der eine große
 * Knopf. Am PC hängen links die Linien, rechts steht der Schritt. Mit jedem
 * Schritt sinkt der Anker ein Stück.
 */

import React, { useLayoutEffect, useRef } from "react";
import { GEZAEHLT } from "../../core/erststart.js";
import { lotLaenge } from "../../core/lote.js";
import { Lote, AnkerForm } from "../Lote.jsx";
import { bewegt } from "../uebergang.js";
import { SymbolKnopf, ZurueckKnopf, useTastatur } from "../basis.jsx";

/* So hängen die Linien eines Stapels nach ein paar Wochen: Tage bis zum Termin. */
const LINIEN = [2, 9, -1, 21, 5, 40, 0, 14, 3, 60, 7, 28, 1, 12, 34, 4, 18, 6, 48, 10].map((tage) => ({ laenge: lotLaenge(tage), tage }));
const TIEFE = { willkommen: 46, konto: 46, abi: 56, faecher: 66, karten: 76, probe: 84 };

/* Jeder Schritt ist eine eigene Seite, der Anker also jedes Mal ein neuer. Er beginnt darum dort,
   wo der vorige eben noch hing, auch mitten in der Bewegung. */
let zuletzt = null;
const SINKT = { duration: 900, easing: "cubic-bezier(0.2, 0, 0.1, 1)" };

export function Linien({ schritt }) {
  const anker = useRef(null);
  useLayoutEffect(() => {
    const el = anker.current;
    if (zuletzt && performance.now() - zuletzt.zeit < 500 && bewegt()) el.animate([{ transform: zuletzt.ort }, {}], SINKT);
    return () => { zuletzt = { ort: getComputedStyle(el).transform, zeit: performance.now() }; };
  }, []);
  return (
    <div className="erst-linien" aria-hidden="true">
      <Lote lote={LINIEN} />
      <span ref={anker} className="erst-anker" style={{ "--tief": (TIEFE[schritt] || 46) - 100 + "%" }}><i />
        <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round"><g transform="translate(12 1.7)"><AnkerForm w={1.6} /></g></svg></span>
    </div>
  );
}

export default function Rahmen({ schritt, zurueck, aufSchliessen, weiter = null, fuss, klasse = "", children }) {
  const nr = GEZAEHLT.indexOf(schritt);
  useTastatur({ ...(zurueck ? { Escape: zurueck } : {}), ...(weiter ? { Enter: { auchBeimTippen: true, wenn: (e) => !e.repeat && e.target?.tagName !== "INPUT", fn: weiter } } : {}) });
  return (
    <div className={"erststart " + schritt + (klasse ? " " + klasse : "")}>
      <Linien schritt={schritt} />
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
    </div>
  );
}
