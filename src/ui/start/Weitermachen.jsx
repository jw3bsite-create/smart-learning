/*
 * „Weitermachen“: seitlich zu schiebende Karten in der Farbe ihres Fachs, mit
 * den Linien des Stapels darüber (Rechnung in core/startseite.js).
 */

import React, { useLayoutEffect, useMemo, useRef } from "react";
import { useDaten } from "../../core/store.jsx";
import { karteikartenStand, weitermachenStelle } from "../../core/weitermachen.js";
import { heuteDran } from "../../core/stapelliste.js";
import { rundenOrt, offeneKarte } from "../../core/runde.js";
import { ruht } from "../../core/model.js";
import { weitermachenKarten, klausurKarte, TERMIN_LINIE } from "../../core/startseite.js";
import { loteVon } from "../../core/lote.js";
import { aufgabeTeile } from "../../core/aufgabenteile.js";
import { richtungenFuer } from "../../core/model.js";
import { fachStil } from "../../core/aussehen.js";
import { tagesSchluessel } from "../../core/util.js";
import { gehe } from "../wege.js";
import { useBreit } from "../bedienung.js";
import { zuletztLesen } from "../zuletzt.js";
import { useStellenStand } from "../stellen.js";
import { Lote } from "../Lote.jsx";
import { FrageInhalt } from "../Frage.jsx";
import { rundeLaden } from "../runde.js";

/** Was in einem Stapel als Nächstes käme, samt dem, was er heute bringt. */
function stelleIm(s, eintrag, karten, { fach, dran, zustaende }) {
  let kk = null;
  try { kk = karteikartenStand((k) => localStorage.getItem(k), s.id, tagesSchluessel()); } catch { /* gesperrt */ }
  const ort = fach && !ruht(s) ? rundenOrt({ fachId: fach.id, stapelAuswahl: [s.id] }) : null;
  const runde = ort && rundeLaden(ort.basis);
  return weitermachenStelle({ setId: s.id, eintrag, kk, karten, abschnitte: s.abschnitte || [], dran, abrufWeg: ort?.weg || null, ruht: ruht(s),
    offeneKarte: (runde && offeneKarte(runde, zustaende)?.schluessel) || null });
}

/** „Karte 2 von 29“ oder „12 fällig, 7 neu“. Bei Ordnern mit dem Stapel davor; wird es eng, weicht nur sein Name. */
const Stelle = ({ x }) => (x.stelleName
  ? <><span className="weiter-stapel">{x.stelleName}</span><span className="weiter-zahl">, {x.stelleZahl}</span></>
  : <span className="weiter-zahl">{x.stelle}</span>);

function Frage({ feld, stapel }) {
  const richtung = feld.richtung || richtungenFuer(feld.karte, stapel)[0];
  if (!richtung) return null;
  const teile = aufgabeTeile(feld.karte, richtung);
  return <span className="weiter-frage-text"><FrageInhalt teile={{ ...teile, frageBild: null, frage: teile.frage || "Ein Bild" }} /></span>;
}

/** So viele Karten stehen am PC nebeneinander. */
const AM_PC = 3;

export default function Weitermachen({ zuletzt }) {
  const breit = useBreit();
  const { karten, zustaende, kartenVon, fachVon, faecher, stapel, ordner, stapelVon } = useDaten();
  const stellen = useStellenStand();
  const ort = useRef(null);
  const alle = useMemo(() => {
    const eintraege = new Map(zuletztLesen().map((e) => [e.setId, e]));
    return weitermachenKarten({
      zuletzt: zuletzt.map(({ s, zeit }) => ({ stapel: s, zeit })), ordner, fachVon,
      feldVon: (s) => stelleIm(s, eintraege.get(s.id), kartenVon(s.id).filter((k) => !k.deleted),
        { fach: fachVon(s.subjectId), dran: heuteDran({ stapel: [s], kartenVon, zustaende, faecher })[0], zustaende }),
      klausur: klausurKarte({ faecher, stapel, ordner, karten, zustaende }),
    });
  }, [zuletzt, ordner, fachVon, kartenVon, faecher, stapel, karten, zustaende, stellen]);
  const liste = breit ? alle.slice(0, AM_PC) : alle;
  /* Nur die Karten, die zu sehen sind, brauchen ihre Linien. */
  const lote = useMemo(() => new Map(liste.filter((x) => x.stapel)
    .map((x) => [x.id, loteVon(kartenVon(x.stapel.id), zustaende, stapelVon)])), [alle, breit, kartenVon, zustaende, stapelVon]);
  /* Rückt eine andere Karte nach vorn, beginnt die Reihe wieder bei ihr;
     sonst hält der Browser die Karte fest, die vorher vorn stand. */
  const erste = liste[0]?.id, vorn = useRef(erste);
  useLayoutEffect(() => {
    if (vorn.current !== erste && ort.current) ort.current.scrollLeft = 0;
    vorn.current = erste;
  }, [erste]);
  if (!liste.length) return null;
  return (
    <section>
      <h2 className="start-h2">Weitermachen</h2>
      <div ref={ort} className="weiter-reihe randlos">
        {liste.map((x) => (
          <button key={x.id} type="button" className={"weiter-karte" + (x.fach ? " fach" : "")} style={x.fach ? fachStil(x.fach.farbe) : undefined}
            onClick={() => gehe(x.weg)}>
            <span className="weiter-lote" style={x.hoehe ? { height: x.hoehe } : undefined}>
              <Lote lote={x.lote || lote.get(x.id)} rand={22} hoechstens={40} />
            </span>
            {x.art === "klausur" && <span className="weiter-termin" style={{ top: TERMIN_LINIE }} />}
            <span className="weiter-text">
              <span className={"weiter-ton" + (breit && x.art !== "klausur" ? " weiter-ort" : "")}>{breit && x.art !== "klausur" ? <Stelle x={x} /> : x.kopf}</span>
              <strong>{x.titel}</strong>
              {x.art === "klausur"
                ? <span className="weiter-frage-text"><span className="frage">{x.haelt === x.gesamt ? "Alle " + x.gesamt : x.haelt + " von " + x.gesamt} {x.gesamt === 1 ? "Karte hält" : "Karten halten"} schon bis zum Termin.</span></span>
                : x.feld.karte && <Frage feld={x.feld} stapel={x.stapel} />}
            </span>
            {!breit && <span className="weiter-stelle weiter-ort weiter-ton">{x.art !== "klausur" ? <Stelle x={x} />
              : x.heute ? "Heute " + (x.heute === 1 ? "reicht eine Karte" : "reichen " + x.heute + " Karten") : "Für heute reicht es"}</span>}
          </button>
        ))}
      </div>
    </section>
  );
}
