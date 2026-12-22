/*
 * „Weitermachen“: seitlich zu schiebende Karten in der Farbe ihres Fachs, mit
 * den Linien des Stapels darüber (Rechnung in core/startseite.js). Die Linien
 * wachsen, sobald die Karten ins Bild kommen.
 */

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useDaten } from "../../core/store.jsx";
import { karteikartenStand, weitermachenFeld } from "../../core/weitermachen.js";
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

/** Wurde die Fläche schon gesehen? */
export function useGesehen() {
  const ort = useRef(null);
  const [gesehen, setGesehen] = useState(typeof IntersectionObserver === "undefined");
  useEffect(() => {
    if (gesehen || !ort.current) return undefined;
    const auge = new IntersectionObserver(([e]) => { if (e.isIntersecting) setGesehen(true); }, { threshold: 0.35 });
    auge.observe(ort.current);
    return () => auge.disconnect();
  }, [gesehen]);
  return [ort, gesehen];
}

/** Was in einem Stapel als Nächstes käme, in einer Form für alle Arten. */
function stelleIm(s, eintrag, karten) {
  let kk = null;
  try { kk = karteikartenStand((k) => localStorage.getItem(k), s.id, tagesSchluessel()); } catch { /* gesperrt */ }
  const feld = weitermachenFeld({ eintrag: eintrag || { setId: s.id }, kk, karten, abschnitte: s.abschnitte || [] });
  if (!feld) return null;
  if (feld.art === "karteikarten") return { karte: feld.karten[feld.start], stelle: feld.stelle, gesamt: feld.gesamt, weg: "/stapel/" + s.id + "/karten" };
  if (feld.art === "abrufen") {
    const i = karten.findIndex((k) => k.id === feld.karte?.id);
    if (i >= 0) return { karte: feld.karte, richtung: feld.richtung, stelle: i, gesamt: karten.length, weg: feld.weg };
  }
  const i = feld.start ?? 0;
  return { karte: karten[i], stelle: i, gesamt: karten.length, weg: feld.weg || "/stapel/" + s.id };
}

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
  const [ort, gesehen] = useGesehen();
  const alle = useMemo(() => {
    const eintraege = new Map(zuletztLesen().map((e) => [e.setId, e]));
    return weitermachenKarten({
      zuletzt: zuletzt.map(({ s, zeit }) => ({ stapel: s, zeit })), ordner, fachVon,
      feldVon: (s) => stelleIm(s, eintraege.get(s.id), kartenVon(s.id).filter((k) => !k.deleted)),
      klausur: klausurKarte({ faecher, stapel, ordner, karten, zustaende }),
    });
  }, [zuletzt, ordner, fachVon, kartenVon, faecher, stapel, karten, zustaende, stellen]);
  const liste = breit ? alle.slice(0, AM_PC) : alle;
  /* Nur die Karten, die zu sehen sind, brauchen ihre Linien. */
  const lote = useMemo(() => new Map(liste.filter((x) => x.stapel)
    .map((x) => [x.id, loteVon(kartenVon(x.stapel.id), zustaende, stapelVon)])), [alle, breit, kartenVon, zustaende, stapelVon]);
  /* Rückt eine andere Karte nach vorn, beginnt die Reihe wieder bei ihr;
     sonst hält der Browser die Karte fest, die vorher vorn stand. */
  const erste = liste[0]?.id;
  useLayoutEffect(() => { if (ort.current) ort.current.scrollLeft = 0; }, [erste]);
  if (!liste.length) return null;
  return (
    <section>
      <h2 className="start-h2">Weitermachen</h2>
      <div ref={ort} className={"weiter-reihe randlos" + (gesehen ? " gesehen" : "")}>
        {liste.map((x) => (
          <button key={x.id} type="button" className={"weiter-karte" + (x.fach ? " fach" : "")} style={x.fach ? fachStil(x.fach.farbe) : undefined}
            onClick={() => gehe(x.weg)}>
            <span className="weiter-lote" style={x.hoehe ? { height: x.hoehe } : undefined}>
              <Lote lote={x.lote || lote.get(x.id)} rand={22} hoechstens={40} klasse="spannt" />
            </span>
            {x.art === "klausur" && <span className="weiter-termin" style={{ top: TERMIN_LINIE }} />}
            <span className="weiter-text">
              <span className="weiter-ton">{breit && x.art !== "klausur" ? x.stelle : x.kopf}</span>
              <strong>{x.titel}</strong>
              {x.art === "klausur"
                ? <span className="weiter-frage-text"><span className="frage">{x.haelt === x.gesamt ? "Alle " + x.gesamt : x.haelt + " von " + x.gesamt} {x.gesamt === 1 ? "Karte hält" : "Karten halten"} schon bis zum Termin.</span></span>
                : <Frage feld={x.feld} stapel={x.stapel} />}
            </span>
            {!breit && <span className="weiter-stelle weiter-ton">{x.art !== "klausur" ? x.stelle
              : x.heute ? "Heute " + (x.heute === 1 ? "reicht eine Karte" : "reichen " + x.heute + " Karten") : "Für heute reicht es"}</span>}
          </button>
        ))}
      </div>
    </section>
  );
}
