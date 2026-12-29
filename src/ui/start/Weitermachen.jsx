/*
 * „Weitermachen“: seitlich zu schiebende Karten in der Farbe ihres Fachs, mit
 * den Linien des Stapels darüber (Rechnung in core/startseite.js). Die Linien
 * nehmen, was der Text übrig lässt. Ein Ordner ist kein einzelner Knopf: oben
 * geht er auf, darunter führt jede Zeile in ihren Stapel.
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
import { Symbol } from "../basis.jsx";

/** Was in einem Stapel als Nächstes käme, samt dem, was er heute bringt. */
function stelleIm(s, eintrag, karten, { fach, dran, zustaende }) {
  let kk = null;
  try { kk = karteikartenStand((k) => localStorage.getItem(k), s.id, tagesSchluessel()); } catch { /* gesperrt */ }
  const ort = fach && !ruht(s) ? rundenOrt({ fachId: fach.id, stapelAuswahl: [s.id] }) : null;
  const runde = ort && rundeLaden(ort.basis);
  return weitermachenStelle({ setId: s.id, eintrag, kk, karten, abschnitte: s.abschnitte || [], dran, abrufWeg: ort?.weg || null, ruht: ruht(s),
    offeneKarte: (runde && offeneKarte(runde, zustaende)?.schluessel) || null });
}

function Frage({ feld, stapel }) {
  const richtung = feld.richtung || richtungenFuer(feld.karte, stapel)[0];
  if (!richtung) return null;
  const teile = aufgabeTeile(feld.karte, richtung);
  return <span className="weiter-frage-text"><FrageInhalt teile={{ ...teile, frageBild: null, frage: teile.frage || "Ein Bild" }} /></span>;
}

/** Ein Ordner im Fach geht dort auf, ein freier unter den Stapeln. */
const ordnerWeg = (x) => (x.ordnerFach ? "/fach/" + x.ordnerFach : "") + "/ordner/" + x.id;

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
    .map((x) => [x.id, loteVon((x.drin || [x]).flatMap((d) => kartenVon(d.stapel.id)), zustaende, stapelVon)])), [alle, breit, kartenVon, zustaende, stapelVon]);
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
        {liste.map((x) => {
          const kopf = <><span className="weiter-ton weiter-art">{x.art !== "klausur" && <Symbol name={x.art} groesse={18} />}<span>{x.kopf}</span></span><strong>{x.titel}</strong></>;
          const linien = (
            <span className="weiter-lote"><span style={{ height: x.hoehe || "100%" }}><Lote lote={x.lote || lote.get(x.id)} rand={22} hoechstens={40} /></span></span>);
          const stil = { className: "weiter-karte " + x.art + (x.fach ? " fach" : ""), style: x.fach ? fachStil(x.fach.farbe) : undefined };
          if (x.drin) return (
            <div key={x.id} {...stil}>
              {linien}
              <button type="button" className="weiter-text" onClick={() => gehe(ordnerWeg(x))}>{kopf}</button>
              <div className="weiter-drin">
                {x.drin.map((d) => <button key={d.stapel.id} type="button" onClick={() => gehe(d.weg)}><span>{d.titel}</span><span className="weiter-ton">{d.stelle}</span></button>)}
              </div>
            </div>);
          return (
            <button key={x.id} type="button" {...stil} onClick={() => gehe(x.weg)}>
              {linien}
              {x.art === "klausur" && <span className="weiter-termin" style={{ top: TERMIN_LINIE }} />}
              <span className="weiter-text">
                {kopf}
                {x.art === "klausur"
                  ? <span className="weiter-frage-text"><span className="frage">{x.haelt === x.gesamt ? "Alle " + x.gesamt : x.haelt + " von " + x.gesamt} {x.gesamt === 1 ? "Karte hält" : "Karten halten"} schon bis zum Termin.</span></span>
                  : x.feld.karte && <Frage feld={x.feld} stapel={x.stapel} />}
                <span className="weiter-stelle weiter-ton">{x.art !== "klausur" ? x.stelle
                  : x.heute ? "Heute " + (x.heute === 1 ? "reicht eine Karte" : "reichen " + x.heute + " Karten") : "Für heute reicht es"}</span>
              </span>
            </button>);
        })}
      </div>
    </section>
  );
}
