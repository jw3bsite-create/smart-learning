/* Die Lösung unter der Frage; Kernpunkte zum Abhaken (core/kernpunkte.js). */

import React from "react";
import { seitenFuerRichtung } from "../../core/ton.js";
import { useDaten } from "../../core/store.jsx";
import { Bild } from "../basis.jsx";
import { useTippSchutz } from "../bedienung.js";
import Formel from "../Formel.jsx";
import { AntwortText, LANGE_ANTWORT, Passend } from "../Frage.jsx";
import Tonaufnahme from "../Tonaufnahme.jsx";
import Abhaken from "./Abhaken.jsx";
import { WegLoesung } from "./Rechenweg.jsx";

export default function Loesung({ r, breit, gross = breit ? 32 : 30 }) {
  const { einstellungen } = useDaten();
  const { lauf, aufgabe, teile, punkte } = r;
  /* Der zweite Tipp eines Doppeltipps auf der Startseite träfe groß sonst ein Häkchen. */
  const schutz = useTippSchutz(r.wo);
  if (r.rechenweg) return <div className="abruf-loesung"><WegLoesung r={r} /></div>;
  const abhaken = (liste, ab) => <Abhaken punkte={liste.map((text, i) => ({ id: ab + i, text }))} an={(i) => lauf.haken.includes(i)} um={(i, e) => { if (schutz.gilt(e)) r.hakenUm(i); }} />;
  return (
    <Passend className={"abruf-loesung" + (punkte.length ? " punkte" : "")} gross={!breit && punkte.length ? 26 : gross} klein={19} lang={punkte.length ? null : LANGE_ANTWORT}>
      {r.genau ? <p className="abruf-getippt">Genau richtig</p>
        : r.getippt && <p className="abruf-getippt neben">Deine Antwort: <Formel text={r.getippt} /></p>}
      <AntwortText text={teile.loesung} art={teile.art} liste={punkte.length ? abhaken : null} />
      {teile.loesungBild && <Bild kennung={teile.loesungBild} aufgedeckt vergroessern />}
      {teile.zusatz && <p className="abruf-zusatz neben"><Formel text={teile.zusatz} /></p>}
      {aufgabe.karte.hint && <p className="abruf-zusatz neben">Hinweis: <Formel text={aufgabe.karte.hint} /></p>}
      <Tonaufnahme nurWennDa cardId={aufgabe.karte.id} seite={seitenFuerRichtung(aufgabe.richtung).loesung}
        autoAbspielen={einstellungen.eigeneStimmeAutomatisch} />
    </Passend>
  );
}
