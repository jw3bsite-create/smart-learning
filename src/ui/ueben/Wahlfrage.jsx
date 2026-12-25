/* Eine Frage mit Antworten zum Wählen, oder „Stimmt das?“. Nur in Übungen (Regel 6). */

import React from "react";
import { useTippSchutz } from "../bedienung.js";
import { Knopf, useTastatur } from "../basis.jsx";
import Uebung from "./Rahmen.jsx";
import { Auswahl, Frage, Hinweis, KartenPunkte, Loesung } from "./Teile.jsx";

/**
 * `wahl`: [{ id, text, bild, richtig }], `gewaehlt` die Kennung oder null,
 * `gezeigt` nach der Antwort. `behauptung`: { text, bild } für „Stimmt das?“.
 */
export default function Wahlfrage({ rahmen, wo, karte, seiten, sprachen, lage, behauptung = null, wahl, gewaehlt, gezeigt, waehlen, weissNicht, weiter }) {
  const schutz = useTippSchutz(wo + (gezeigt ? "auf" : ""));
  const gewusst = gezeigt && wahl.some((m) => m.richtig && m.id === gewaehlt);
  const taste = (i) => () => { if (!gezeigt && wahl[i]) waehlen(wahl[i]); };
  useTastatur({ 1: taste(0), 2: taste(1), 3: taste(2), 4: taste(3), Enter: { fn: (e) => { if (gezeigt && !e.repeat) weiter(); }, wenn: () => gezeigt } });
  const wenn = (fn) => (e) => { if (schutz.gilt(e)) fn(); };
  return (
    <Uebung {...rahmen} art={behauptung ? "auf" : ""} menue={<>{rahmen.menue}<KartenPunkte karte={karte} seiten={seiten} sprachen={sprachen} auf={gezeigt} /></>}>
      <main key={wo} className="abruf-mitte">
        <Frage seiten={seiten} lage={lage} auf={Boolean(behauptung)} />
        {behauptung && <Loesung text={behauptung.text} art={behauptung.art} frage={seiten.frage} bild={behauptung.bild} />}
        <div className="abruf-rand">{!gezeigt && <Hinweis text={karte.hint} wo={wo} />}</div>
      </main>
      <footer className="abruf-unten">
        <Auswahl wahl={wahl} gewaehlt={gewaehlt} gezeigt={gezeigt} waehlen={(m) => waehlen(m)} />
        <div className="ueben-danach">
          {gezeigt ? <Knopf art="voll breit" onClick={wenn(weiter)}>Weiter</Knopf>
            : <button type="button" className="abruf-leise" onClick={wenn(weissNicht)}>Weiß ich nicht</button>}
        </div>
        <p className="nur-vorlesen" role="status">{gezeigt ? (gewusst ? "Richtig" : "Leider nicht") : ""}</p>
      </footer>
    </Uebung>
  );
}
