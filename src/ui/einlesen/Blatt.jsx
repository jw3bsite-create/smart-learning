/*
 * Das Blatt, auf dem jedes Einlesen endet: erst die Quelle (`children`), dann
 * die Durchsicht der gelesenen Karten (`gelesen`). Kein Erkenner liest
 * fehlerfrei, darum wird nichts angelegt, was man nicht gesehen hat.
 *
 * `gelesen` ist null oder die Liste der Paare; eine neue Liste verwirft, was
 * an der alten geändert wurde.
 */

import React, { memo, useCallback, useRef, useState } from "react";
import { abHierVersetzen, alleTauschen, anVorigeHaengen, halbleer, seitenTauschen } from "../../core/durchsicht.js";
import { mitInhalt } from "../../core/einlesen.js";
import { anzahl } from "../../core/util.js";
import { Dialog, Knopf, Menue, MenuePunkt, SymbolKnopf } from "../basis.jsx";
import WachsFeld from "../WachsFeld.jsx";

const Paar = memo(function Paar({ paar, i, tun }) {
  const setze = (feld) => (e) => { const text = e.target.value; tun((alle) => alle.map((p, j) => (j === i ? { ...p, [feld]: text } : p))); };
  return (
    <li className={"paar" + (halbleer(paar) ? " fehlt" : "")}>
      <span className="paar-nummer">{i + 1}</span>
      <div className="paar-seiten">
        <WachsFeld className="paar-feld" rows={1} value={paar.term} placeholder="Frage fehlt" aria-label={"Frage " + (i + 1)} onChange={setze("term")} />
        <WachsFeld className="paar-feld" rows={1} value={paar.definition} placeholder="Antwort fehlt" aria-label={"Antwort " + (i + 1)} onChange={setze("definition")} />
      </div>
      <Menue titel={"Karte " + (i + 1)} knopf={<SymbolKnopf symbol="mehr" titel={"Karte " + (i + 1) + " richten"} />}>
        <MenuePunkt symbol="tauschen" onClick={() => tun((alle) => seitenTauschen(alle, i))}>Seiten tauschen</MenuePunkt>
        {i > 0 && <MenuePunkt symbol="hoch" onClick={() => tun((alle) => anVorigeHaengen(alle, i))}>An die Karte darüber hängen</MenuePunkt>}
        <MenuePunkt symbol="runter" onClick={() => tun((alle) => abHierVersetzen(alle, i))}>Ab hier eine Zeile weiter</MenuePunkt>
        <MenuePunkt symbol="muell" onClick={() => tun((alle) => alle.filter((_, j) => j !== i))}>Weglassen</MenuePunkt>
      </Menue>
    </li>
  );
});

export function Paare({ paare, tun }) {
  const leer = paare.filter(halbleer).length;
  return (
    <>
      <div className="reihe paare-kopf">
        <span className={"dehnen " + (leer ? "warnt" : "neben")}>{leer ? "Bei " + anzahl(leer, "Karte", "Karten") + " fehlt eine Seite" : anzahl(paare.length, "Karte", "Karten")}</span>
        <button type="button" className="textknopf" onClick={() => tun(alleTauschen)}>Seiten tauschen</button>
      </div>
      <ol className="paare">{paare.map((p, i) => <Paar key={i} paar={p} i={i} tun={tun} />)}</ol>
    </>
  );
}

/** Änderungen an einer gelesenen Liste; eine neue Liste beginnt von vorn. */
export function usePaare(gelesen) {
  const [offen, setOffen] = useState(null);
  const tun = useCallback((f) => setOffen((o) => ({ aus: gelesen, paare: f(o?.aus === gelesen ? o.paare : gelesen) })), [gelesen]);
  return [offen?.aus === gelesen ? offen.paare : gelesen || [], tun];
}

/** Ein Knopf, der den Dateiwähler öffnet. */
export function DateiKnopf({ annahme, mehrere = false, aufWahl, children, ...knopf }) {
  const feld = useRef(null);
  return (
    <>
      <input ref={feld} type="file" hidden accept={annahme} multiple={mehrere}
        onChange={(e) => { const liste = [...e.target.files]; e.target.value = ""; if (liste.length) aufWahl(mehrere ? liste : liste[0]); }} />
      <Knopf {...knopf} onClick={() => feld.current?.click()}>{children}</Knopf>
    </>
  );
}

/** Dateien dürfen auch hineingezogen werden; sonst öffnete der Browser sie selbst. */
export const ablegen = (aufDatei) => ({
  onDragOver: (e) => e.preventDefault(),
  onDrop: (e) => { e.preventDefault(); const f = e.dataTransfer?.files?.[0]; if (f) aufDatei(f); },
});

/**
 * `lesen` steht über der Durchsicht (wie gelesen wird), `ziel` nimmt die
 * fertigen Paare und den Namen; `neu` fragt nach dem Namen des neuen Stapels.
 */
export default function Einleseblatt({ titel, children, fuss, gelesen = null, satz = "", lesen = null, neu = false, name = "", woher = "", aufAnlegen, aufZurueck, aufSchliessen }) {
  const [paare, tun] = usePaare(gelesen);
  const [derName, setDerName] = useState(null);
  const [laeuft, setLaeuft] = useState(false);
  const brauchbar = gelesen ? mitInhalt(paare) : [];
  const anlegen = async () => {
    setLaeuft(true);
    try { await aufAnlegen(brauchbar, (derName ?? name).trim() || "Neuer Stapel", woher); } finally { setLaeuft(false); }
  };
  return (
    <Dialog weit titel={gelesen ? "Stimmt alles?" : titel} aufSchliessen={aufSchliessen} klasse="einlesen"
      fuss={gelesen ? (
        <>
          <Knopf onClick={aufZurueck}>Zurück</Knopf>
          <Knopf art="voll" disabled={!brauchbar.length || laeuft} onClick={anlegen}>{anzahl(brauchbar.length, "Karte anlegen", "Karten anlegen")}</Knopf>
        </>) : fuss}>
      {gelesen ? (
        <>
          {neu && <input className="feld unten-16" value={derName ?? name} placeholder="Name des Stapels" aria-label="Name des Stapels" onChange={(e) => setDerName(e.target.value)} />}
          {satz && <p className="neben">{satz}</p>}
          {lesen}
          <Paare paare={paare} tun={tun} />
        </>) : children}
    </Dialog>
  );
}
