/*
 * Eine Karte bearbeiten, ohne die Runde zu verlassen: Beim Lernen fällt am
 * ehesten auf, was an ihr unklar ist.
 *
 * Im Abrufen gibt es den Weg hierher erst nach dem Aufdecken. Vorher zeigte
 * das Blatt die Antwort, und aus dem Abruf würde ein Wiedererkennen.
 */

import React, { useState } from "react";
import { useDaten } from "../core/store.jsx";
import { kartenArt } from "../core/model.js";
import { schritteAlsText, textAlsSchritte } from "../core/schritte.js";
import { echteAenderung, feldTexte, hatFreieAntwort } from "../core/bearbeiten.js";
import { Dialog, Knopf } from "./basis.jsx";
import { karteMitRueckfrageLoeschen } from "./Rueckfragen.jsx";
import FrageFehlt from "./FrageFehlt.jsx";
import WachsFeld from "./WachsFeld.jsx";

function Feld({ name, wert, setzen, ...rest }) {
  return <label className="beschriftet">{name}<WachsFeld rows={1} value={wert} onChange={(e) => setzen(e.target.value)} {...rest} /></label>;
}

export default function KarteBearbeiten({ karte, aufSchliessen, aufGespeichert, aufGeloescht }) {
  const { karteAendern, karteLoeschen } = useDaten();
  const art = kartenArt(karte), wege = art === "mehrschritt", platz = feldTexte(karte);
  const [term, setTerm] = useState(karte.term || "");
  const [definition, setDefinition] = useState(karte.definition || "");
  const [hint, setHint] = useState(karte.hint || "");
  const [pflicht, setPflicht] = useState(karte.pflicht || "");
  const [schritte, setSchritte] = useState(schritteAlsText(karte.schritte));
  const aenderung = echteAenderung({ term: "", definition: "", ...karte },
    { term, hint, pflicht, ...(wege ? { schritte: textAlsSchritte(schritte, karte.schritte) } : { definition }) });

  const speichern = async () => {
    if (aenderung) { await karteAendern(karte.id, aenderung); aufGespeichert?.({ ...karte, ...aenderung }); }
    aufSchliessen();
  };
  const loeschen = async () => {
    /* Erst Bescheid sagen, dann löschen: Die Runde muss beim nächsten Zeichnen
       schon wissen, dass die Karte gelöscht ist, sonst beginnt sie von vorn. */
    const weg = await karteMitRueckfrageLoeschen(karte, async (id) => { aufGeloescht?.(karte); await karteLoeschen(id); });
    if (weg) aufSchliessen();
  };

  return (
    <Dialog titel="Karte bearbeiten" aufSchliessen={aufSchliessen}
      fuss={<><Knopf art="gefahr" onClick={loeschen}>Löschen</Knopf><Knopf art="voll" onClick={speichern}>{aenderung ? "Speichern" : "Fertig"}</Knopf></>}>
      <Feld name={art === "cloze" ? "Text, Lücken in {{doppelten Klammern}}" : "Frage"} wert={term} setzen={setTerm} autoFocus />
      <FrageFehlt karte={{ ...karte, term, definition }} />
      {wege ? <Feld name="Rechenweg, ein Schritt je Zeile" wert={schritte} setzen={setSchritte} placeholder={platz.hinten} />
        : <Feld name={art === "cloze" ? "Zusatz nach dem Aufdecken" : "Antwort"} wert={definition} setzen={setDefinition} />}
      <Feld name="Hinweis, erscheint nur auf Wunsch" wert={hint} setzen={setHint} placeholder="Eine Eselsbrücke, ein Zusammenhang" />
      {hatFreieAntwort(karte) && <Feld name="Pflichtbegriffe, mit Komma getrennt" wert={pflicht} setzen={setPflicht} placeholder="Was eine Antwort nennen muss" />}
      {(karte.termImage || karte.defImage) && <p className="neben unten-16">Bilder änderst du im Stapel unter „Bearbeiten“.</p>}
    </Dialog>
  );
}
