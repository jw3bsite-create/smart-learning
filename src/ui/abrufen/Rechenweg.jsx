/* Rechenwege: Schritt für Schritt abgefragt, danach der ganze Weg. */

import React, { useMemo, useState } from "react";
import { schrittBilanz } from "../../core/model.js";
import { notizSetzen, notizFuer } from "../../core/schrittnotiz.js";
import Formel from "../Formel.jsx";
import { ANTWORTFELD } from "../bedienung.js";
import { Symbol, useMerker } from "../basis.jsx";

const Zeichen = ({ gut }) => <Symbol name={gut ? "haken" : "kreuz"} groesse={20} className={gut ? "farbe" : "warnt"} aria-label={gut ? "richtig" : "falsch"} />;

/** Beim Schreiben: Was schon steht, bleibt sichtbar, denn ein Weg baut auf sich auf. */
export function WegBisher({ r }) {
  const { lauf, teile } = r;
  const schritt = teile.schritte[lauf.schrittNr];
  return (
    <div className="abruf-weg">
      {teile.schritte.slice(0, lauf.schrittErgebnisse.length).map((s, i) => (
        <div key={i} className="weg-schritt"><Zeichen gut={lauf.schrittErgebnisse[i]} />
          <span className="weg-antwort"><Formel text={s.antwort} /></span></div>
      ))}
      {lauf.phase === "tippen" && <p className="weg-jetzt"><Formel text={schritt?.frage || "Wie geht es weiter?"} /></p>}
    </div>
  );
}

export function WegLoesung({ r }) {
  const { lauf, teile, aufgabe, genau, probe } = r;
  const { erstesFalsch } = schrittBilanz(lauf.schrittErgebnisse);
  /* Die Notiz zum falschen Schritt (core/schrittnotiz.js): nur im Gerät, die
     vom letzten Mal steht erst nach der neuen Antwort da. */
  const [notizen, setNotizen] = useMerker("schrittNotizen", {});
  const erschienen = useMemo(() => r.uhr.current.beginn || Date.now(), [r.wo]);
  const alt = notizFuer(notizen, aufgabe.schluessel, erschienen);
  /* Die jetzige steht im Feld, auch wenn die Runde inzwischen groß oder klein weitergeht. */
  const jetzige = alt ? "" : notizen[aufgabe.schluessel]?.text || "";
  const [entwurf, setEntwurf] = useState(null);          // null: nichts Ungespeichertes
  return (
    <>
      <p className="weg-urteil">{genau ? "Der ganze Weg stimmt." : "Ab Schritt " + ((erstesFalsch ?? 0) + 1) + " stimmt es nicht mehr."}</p>
      {teile.schritte.map((s, i) => (
        <div key={i} className="weg-schritt">
          <Zeichen gut={lauf.schrittErgebnisse[i]} />
          <div className="weg-text">
            {s.frage && <span className="neben"><Formel text={s.frage} /></span>}
            <span className="weg-antwort"><Formel text={s.antwort} /></span>
            {i === erstesFalsch && !probe && (
              <input className="feld klein" {...ANTWORTFELD} value={entwurf ?? jetzige} onChange={(e) => setEntwurf(e.target.value)}
                aria-label="Was habe ich falsch gedacht? Freiwillig" placeholder="Was habe ich falsch gedacht?"
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); e.currentTarget.blur(); } }}
                onBlur={() => {
                  if (entwurf?.trim() || (entwurf !== null && jetzige)) setNotizen((alle) => notizSetzen(alle, aufgabe.schluessel, { schritt: i, text: entwurf }));
                  setEntwurf(null);
                }} />
            )}
          </div>
        </div>
      ))}
      {alt && <p className="abruf-zusatz"><span className="neben">Letztes Mal notiert, Schritt {alt.schritt + 1}: </span>{alt.text}</p>}
    </>
  );
}
