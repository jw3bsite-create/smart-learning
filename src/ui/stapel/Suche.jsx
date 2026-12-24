/*
 * Suche über Fächer, Ordner, Stapel und alle Karten, während man tippt. Der
 * Begriff steht mit in der Adresse: Zurück aus einem Treffer findet man die
 * Suche, wie sie war.
 */

import React, { useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useDaten } from "../../core/store.jsx";
import { suche, suchtext, trefferText, wortschatz } from "../../core/stapelliste.js";
import { fachStil } from "../../core/aussehen.js";
import { gehe, zurueck } from "../wege.js";
import Formel, { Vorderseite } from "../Formel.jsx";
import Seite from "../Seite.jsx";
import { Zeile } from "../basis.jsx";
import StapelZeile from "./StapelZeile.jsx";

/** So viele Karten stehen zuerst da. */
const ERST = 30;

/*
 * Am iPhone geht die Tastatur nur auf, wenn der Fokus noch im Tipp gesetzt
 * wird (Regel 188). Die Seite steht da erst einen Augenblick später, darum
 * hält ein unsichtbares Feld den Fokus, bis das richtige ihn übernimmt.
 */
let vorfeld = null;
function vorfeldWeg() { vorfeld?.remove(); vorfeld = null; }

export function sucheOeffnen() {
  vorfeldWeg();
  vorfeld = document.createElement("input");
  vorfeld.type = "search";
  vorfeld.setAttribute("aria-label", "Suchen");
  vorfeld.autocomplete = "off";
  vorfeld.style.cssText = "position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;font-size:16px";
  document.body.appendChild(vorfeld);
  vorfeld.focus({ preventScroll: true });
  setTimeout(vorfeldWeg, 4000);
  gehe("/suche");
}

/** Was zu `begriff` passt; `hier` ist der Stapel, der am PC daneben offen ist. */
export function Treffer({ begriff, hier = null }) {
  const { stapel, karten, faecher, ordner, kartenVon, zustaende, fachVon, stapelVon } = useDaten();
  const [zeigt, setZeigt] = useState(ERST);
  const texte = useMemo(() => new Map(karten.map((k) => [k.id, suchtext(k)])), [karten]);
  const treffer = useMemo(() => suche(begriff, { stapel, karten, faecher, ordner, texte }), [begriff, stapel, karten, faecher, ordner, texte]);
  useEffect(() => { setZeigt(ERST); }, [begriff]);
  /* Die Wörter aller Karten vor dem ersten Anschlag zerlegen, nicht in ihm. */
  useEffect(() => { const t = setTimeout(() => wortschatz(texte), 0); return () => clearTimeout(t); }, [texte]);
  const nichts = treffer && !treffer.faecher.length && !treffer.ordner.length && !treffer.stapel.length && !treffer.karten.length;
  return (
    <>
      <p className="nur-vorlesen" role="status">{!treffer ? "" : nichts ? "Nichts gefunden" : trefferText(treffer)}</p>
      {nichts && <p className="neben oben-24">Nichts gefunden. Versuch es mit weniger Wörtern.</p>}
      {treffer?.faecher.length > 0 && <section className="stapel-gruppe"><h3 className="stapel-gruppe-kopf">Fächer</h3>
        {treffer.faecher.map((f) => <Zeile key={f.id} name={f.name} onClick={() => gehe("/fach/" + f.id)} />)}</section>}
      {treffer?.ordner.length > 0 && <section className="stapel-gruppe"><h3 className="stapel-gruppe-kopf">Ordner</h3>
        {treffer.ordner.map((o) => <Zeile key={o.id} name={o.name} wert={fachVon(o.subjectId)?.name}
          onClick={() => gehe(fachVon(o.subjectId) ? "/fach/" + o.subjectId + "/ordner/" + o.id : "/ordner/" + o.id)} />)}</section>}
      {treffer?.stapel.length > 0 && <section className="stapel-gruppe"><h3 className="stapel-gruppe-kopf">Stapel</h3>
        {treffer.stapel.map((s) => <StapelZeile key={s.id} stapel={s} karten={kartenVon(s.id)} fach={fachVon(s.subjectId)} zustaende={zustaende} hier={hier === s.id} amPC={hier !== null} zusatz={fachVon(s.subjectId)?.name || ""} />)}</section>}
      {treffer?.karten.length > 0 && (
        <section className="stapel-gruppe"><h3 className="stapel-gruppe-kopf">Karten</h3>
          {treffer.karten.slice(0, zeigt).map((k) => {
            const s = stapelVon(k.setId);
            return (
              <button key={k.id} type="button" className="such-karte fach" style={fachStil(fachVon(s?.subjectId)?.farbe)} onClick={() => gehe("/stapel/" + k.setId + "/karte/" + k.id)}>
                <span className="such-karte-frage"><Vorderseite karte={k} ersatz="Ein Bild" /></span>
                {k.definition && <span className="such-karte-antwort"><Formel text={k.definition} /></span>}
                <span className="such-karte-ort">{s?.title || "Ohne Titel"}</span>
              </button>);
          })}
          {treffer.karten.length > zeigt && <button type="button" className="textknopf mehr-zeigen" onClick={() => setZeigt((n) => n + 100)}>
            {treffer.karten.length - zeigt === 1 ? "Eine weitere Karte zeigen" : Math.min(100, treffer.karten.length - zeigt) + " weitere Karten zeigen"}</button>}
        </section>)}
      {!treffer && <p className="neben oben-24">Gesucht wird in Fragen und Antworten, in Namen und Beschreibungen.</p>}
    </>
  );
}

export default function Suche({ begriff = "" }) {
  const [eingabe, setEingabe] = useState(begriff);
  const spaeter = useDeferredValue(eingabe);
  const feld = useRef(null);
  const neu = useRef(!begriff);
  /* Nur wer die Suche neu öffnet, will gleich tippen. Zurück aus einem Treffer
     soll die Tastatur die Ergebnisse nicht verdecken. `autoFocus` reicht nicht:
     Die Seite wird verborgen vorbereitet (ui/Buehne.jsx). */
  useLayoutEffect(() => {
    if (!neu.current) return;
    if (vorfeld?.value) setEingabe(vorfeld.value);
    feld.current.focus({ preventScroll: true });
    vorfeldWeg();
  }, []);
  useEffect(() => {
    const t = setTimeout(() => window.history.replaceState(window.history.state, "", "#/suche" + (eingabe.trim() ? "/" + encodeURIComponent(eingabe.trim()) : "")), 250);
    return () => clearTimeout(t);
  }, [eingabe]);
  return (
    <Seite titel="Suche" zurueck={() => zurueck("/")}>
      <input ref={feld} className="feld such-feld" type="search" enterKeyHint="search" autoComplete="off" autoCorrect="off" spellCheck={false}
        placeholder="Karte, Stapel, Fach" aria-label="Suchen" value={eingabe} onChange={(e) => setEingabe(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} />
      <Treffer begriff={spaeter} />
    </Seite>
  );
}
