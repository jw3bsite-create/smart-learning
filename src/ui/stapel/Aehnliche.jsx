/*
 * Ähnliche Stapel: erst die Liste der Paare, dann zwei nebeneinander. Hier
 * wird nur verglichen. Löschen und Zusammenführen stehen im Stapel selbst,
 * dorthin führen die beiden Karten oben. Gezeigt werden nur Vorderseiten, die
 * Antworten soll man abrufen und nicht hier lesen.
 */

import React, { useMemo } from "react";
import { useDaten } from "../../core/store.jsx";
import { aehnlicheStapel } from "../../core/aehnlich.js";
import { fachStil } from "../../core/aussehen.js";
import { stapelStaende } from "../../core/rueckblick.js";
import { stapelAngaben } from "../../core/stapelliste.js";
import { anzahl } from "../../core/util.js";
import { gehe, zurueck } from "../wege.js";
import { FachPunkt, Knopf, Zeile } from "../basis.jsx";
import { Vorderseite } from "../Formel.jsx";
import Seite from "../Seite.jsx";

const tag = (ms) => (ms ? new Date(ms).toLocaleDateString("de-DE", { day: "numeric", month: "long" }) : "ohne Datum");
const kleiner = (p) => p.paare.length + Math.min(p.nurA.length, p.nurB.length);

function Liste({ paare }) {
  const { fachVon } = useDaten();
  return (
    <Seite titel="Ähnliche Stapel" className="aehnliche" zurueck={() => zurueck("/")}>
      <p className="neben unten-16">{paare.length ? "Vielleicht hast du dasselbe Blatt zweimal eingelesen. Tipp auf ein Paar, um es zu vergleichen."
        : "Keine zwei Stapel gleichen sich."}</p>
      {paare.map((p) => (
        <Zeile key={p.a.id + p.b.id} vorn={<FachPunkt farbe={fachVon(p.a.subjectId)?.farbe} />} pfeil
          name={p.a.title === p.b.title ? p.a.title || "Ohne Titel" : (p.a.title || "Ohne Titel") + " und " + (p.b.title || "Ohne Titel")}
          unter={tag(p.a.createdAt) + " und " + tag(p.b.createdAt) + ", " + (p.paare.length ? p.paare.length + " von " + anzahl(kleiner(p), "Karte", "Karten") + " doppelt" : "nur der Name ist gleich")}
          onClick={() => gehe("/aehnlich/" + p.a.id + "/" + p.b.id)} />))}
    </Seite>
  );
}

function Haelfte({ stapel, seite, nur }) {
  const { kartenVon, zustaende, faecher, ordner, reviews, fachVon } = useDaten();
  const karten = kartenVon(stapel.id);
  const { gelernt, abrufe, fest } = useMemo(() => ({
    gelernt: stapelAngaben({ stapel: [stapel], kartenVon, faecher, ordner, reviews }).get(stapel.id).gelernt,
    abrufe: reviews.filter((r) => !r.deleted && r.setId === stapel.id && r.flag === "normal").length,
    fest: stapelStaende([stapel], new Map([[stapel.id, karten]]), zustaende)[0]?.fest || 0,
  }), [stapel, karten, reviews, zustaende]);
  const fach = fachVon(stapel.subjectId), ablage = ordner.find((o) => o.id === stapel.folderId && !o.deleted);
  return (
    <button type="button" className="fach vergleich-stapel" style={fachStil(fach?.farbe)} aria-label={seite + ": " + (stapel.title || "Ohne Titel") + " öffnen"}
      onClick={() => gehe("/stapel/" + stapel.id)}>
      <strong>{stapel.title || "Ohne Titel"}</strong>
      <span>Vom {tag(stapel.createdAt)}</span>
      {ablage && <span>In {ablage.name}</span>}
      <span>{anzahl(karten.length, "Karte", "Karten")}, {nur ? nur + " nur hier" : "keine nur hier"}</span>
      <span>{abrufe ? anzahl(abrufe, "Abruf", "Abrufe") + (fest ? ", " + fest + " fest" : "") : gelernt ? "Nur geübt" : "Nie gelernt"}</span>
      {gelernt && <span>Zuletzt {tag(gelernt)}</span>}
    </button>
  );
}

const Karten = ({ titel, karten }) => karten.length > 0 && (
  <section className="vergleich-teil">
    <h2>{titel} <span className="neben">{karten.length}</span></h2>
    {karten.map((k) => <div key={k.id} className="vergleich-karte"><span><Vorderseite karte={k} /></span></div>)}
  </section>);

function Vergleich({ paar }) {
  return (
    <Seite titel="Vergleichen" gross={false} zurueck={() => zurueck("/aehnlich")} className="vergleich">
      <div className="vergleich-kopf">
        <Haelfte stapel={paar.a} seite="Links" nur={paar.nurA.length} />
        <Haelfte stapel={paar.b} seite="Rechts" nur={paar.nurB.length} />
      </div>
      <p className="neben">Hier wird nichts gelöscht. Tipp auf einen Stapel, um ihn zu öffnen. In seinem Menü kannst du den anderen zu ihm holen oder ihn in den Papierkorb legen.</p>
      <Karten titel="Nur links" karten={paar.nurA} />
      <Karten titel="Nur rechts" karten={paar.nurB} />
      {paar.paare.length > 0 && (
        <section className="vergleich-teil">
          <h2>In beiden <span className="neben">{paar.paare.length}</span></h2>
          {paar.paare.map((p) => (
            <div key={p.a.id} className={"vergleich-karte" + (p.gleich ? "" : " zweimal")}>
              <span><Vorderseite karte={p.a} /></span>{!p.gleich && <span><Vorderseite karte={p.b} /></span>}
              {p.gleich && !p.antwortGleich && <span className="neben">Die Antworten unterscheiden sich.</span>}
            </div>))}
        </section>)}
    </Seite>
  );
}

export default function Aehnliche({ a = null, b = null }) {
  const { stapel, kartenNachStapel } = useDaten();
  const paare = useMemo(() => aehnlicheStapel(stapel, kartenNachStapel), [stapel, kartenNachStapel]);
  if (!a) return <Liste paare={paare} />;
  const paar = paare.find((p) => p.a.id === a && p.b.id === b);
  if (paar) return <Vergleich paar={paar} />;
  return (
    <Seite titel="Vergleichen" gross={false} zurueck={() => zurueck("/aehnlich")}>
      <div className="leerer-zustand"><p className="neben">Diese beiden Stapel gleichen sich nicht mehr.</p>
        <Knopf art="breit" onClick={() => gehe("/aehnlich")}>Zur Liste</Knopf></div>
    </Seite>
  );
}
