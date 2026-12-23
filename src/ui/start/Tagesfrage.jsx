/*
 * Die Frage des Tages (core/startseite.js). Man antwortet im Kopf und sagt,
 * wie sicher man ist; das deckt auf und führt mit derselben Karte ins
 * Abrufen. Die Lösung steht nie hier. „Lieber tippen“ gilt für diese eine Karte.
 *
 * Dieselbe Fläche zeigt auch die Fehler von gestern: am Telefon über den
 * Knopf darunter, am PC über die Karten in `FehlerKarten`.
 */

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useDaten } from "../../core/store.jsx";
import { aufgabeAusSchluessel, baueSitzung } from "../../core/warteschlange.js";
import { gewichtNachKlausur, klausurHoechst } from "../../core/klausuren.js";
import { aufgabeTeile } from "../../core/aufgabenteile.js";
import { gesternZumUeben } from "../../core/fehler.js";
import { tagesfrage } from "../../core/startseite.js";
import { tagesSchluessel } from "../../core/util.js";
import { gehe } from "../wege.js";
import { useBreit, ANTWORTFELD } from "../bedienung.js";
import { useTastatur, Knopf } from "../basis.jsx";
import { bewegt, uebergeben } from "../uebergang.js";
import { GLEITEN } from "../gleiten.js";
import { Passend, FrageInhalt, textStelle } from "../Frage.jsx";
import Einschaetzung from "../Einschaetzung.jsx";

const MERKER = "kk:tagesfrage";
const gemerkteLesen = () => {
  try { const m = JSON.parse(localStorage.getItem(MERKER)); return m?.tag === tagesSchluessel() ? m.schluessel : null; } catch { return null; }
};

/* Getipptes übersteht den Wechsel der Seite, nicht das Neuladen. */
const entwurf = { schluessel: null, text: "" };

/** Was gestern falsch war und noch nicht geübt ist. */
export function useFehlerVonGestern() {
  const { karten, zustaende, stapelVon, reviews, einstellungen: { heftWeg } } = useDaten();
  return useMemo(() => gesternZumUeben({ reviews, karten, zustaende, stapelVon, weg: heftWeg })
    .map((s) => aufgabeAusSchluessel(s, { karten, zustaende, stapelVon })).filter(Boolean), [reviews, karten, zustaende, stapelVon, heftWeg]);
}

/** Die Runde durch die Fehler, beginnend bei `stelle`. */
const fehlerWeg = (fehler, stelle = 0) =>
  "/abrufen/alle/bruecke/" + [...fehler.slice(stelle), ...fehler.slice(0, stelle)].map((a) => encodeURIComponent(a.schluessel)).join(",");

/** Am PC: die Fehler nebeneinander. Ein Klick macht einen zur Frage oben. */
export function FehlerKarten({ fehler, stelle, setStelle }) {
  const { fachVon } = useDaten();
  if (!fehler.length) return null;
  const zeigen = (i) => {
    setStelle(i === stelle ? -1 : i);
    window.scrollTo({ top: 0, behavior: bewegt() ? "smooth" : "auto" });
  };
  return (
    <section className="start-fehler">
      <div className="start-zeile"><h2>Fehler von gestern</h2>
        <button type="button" className="textknopf" onClick={() => gehe(fehlerWeg(fehler))}>{fehler.length === 1 ? "Durchgehen" : "Alle " + fehler.length + " durchgehen"}</button></div>
      <div className="fehler-reihe">
        {fehler.map((a, i) => {
          const teile = aufgabeTeile(a.karte, a.richtung);
          return (
            <button key={a.schluessel} type="button" className="fehler-karte" aria-pressed={i === stelle} onClick={() => zeigen(i)}>
              <span className="fehler-karte-frage"><FrageInhalt teile={{ ...teile, frageBild: null, frage: teile.frage || (teile.stuecke ? "" : "Ein Bild") }} /></span>
              <span className="neben">{fachVon(a.stapel?.subjectId)?.name}</span>
            </button>);
        })}
      </div>
    </section>
  );
}

export default function Tagesfrage({ schon, zuletztIds, fehler, stelle, setStelle }) {
  const { karten, zustaende, stapelVon, faecher, stapel, ordner, einstellungen } = useDaten();
  const hoechst = klausurHoechst(einstellungen);
  const plan = useMemo(() => baueSitzung({ karten, zustaende, stapelVon, faecherVon: () => faecher, umfang: 100000,
    gewicht: gewichtNachKlausur(faecher, stapel, ordner, Date.now(), hoechst) }).aufgaben,
  [karten, zustaende, stapelVon, faecher, stapel, ordner, hoechst]);
  const [gemerkt] = useState(gemerkteLesen);
  const heutige = useMemo(() => tagesfrage(plan, { gemerkt, zuletzt: zuletztIds, schon }), [plan, gemerkt, zuletztIds, schon]);
  useEffect(() => {
    if (!heutige) return;
    try { localStorage.setItem(MERKER, JSON.stringify({ tag: tagesSchluessel(), schluessel: heutige.schluessel })); } catch { /* gesperrt */ }
  }, [heutige?.schluessel]);

  const beimFehler = stelle >= 0 && stelle < fehler.length;
  const aufgabe = beimFehler ? fehler[stelle] : heutige;

  const [tippt, setTippt] = useState(() => (entwurf.schluessel && entwurf.schluessel === heutige?.schluessel ? entwurf.schluessel : null));
  const [text, setText] = useState(tippt ? entwurf.text : "");
  const beginn = useRef(Date.now());
  useEffect(() => { beginn.current = Date.now(); }, [aufgabe?.schluessel]);
  const feld = useRef(null);
  const platz = useRef(null);
  const teile = useMemo(() => (aufgabe ? aufgabeTeile(aufgabe.karte, aufgabe.richtung) : null), [aufgabe?.schluessel, aufgabe?.karte]);
  const offen = tippt === aufgabe?.schluessel;
  /* Mit dem Feld rückt die Frage zusammen: Der Platz springt, der Text gleitet. */
  const lageVorher = useRef(null), warOffen = useRef(offen);
  if (warOffen.current !== offen) { warOffen.current = offen; lageVorher.current = bewegt() ? textStelle(platz.current) : null; }
  useLayoutEffect(() => {
    const alt = lageVorher.current, neu = alt && textStelle(platz.current);
    lageVorher.current = null;
    if (neu) platz.current.querySelector(".passend-text")
      ?.animate([{ transform: `translateY(${alt.y - neu.y}px) scale(${alt.schrift / neu.schrift})` }, { transform: "none" }], GLEITEN);
  }, [offen]);
  const breit = useBreit();

  const tippen = (zeichen = "") => {
    /* Synchron: Sonst öffnet das iPhone keine Tastatur, und am PC ginge der
       zweite Buchstabe verloren. */
    flushSync(() => { setTippt(aufgabe.schluessel); setText(zeichen); });
    feld.current?.focus();
  };
  const schreiben = (t) => { setText(t); Object.assign(entwurf, { schluessel: aufgabe.schluessel, text: t }); };
  const imKopf = () => { setTippt(null); setText(""); entwurf.schluessel = null; };

  const los = (konfidenz) => {
    const lage = textStelle(platz.current);
    const weg = beimFehler ? fehlerWeg(fehler, stelle)
      : "/abrufen/alle/start/" + encodeURIComponent(aufgabe.schluessel);
    entwurf.schluessel = null;
    uebergeben({ schluessel: aufgabe.schluessel, konfidenz, eingabe: offen ? text : "", beginn: beginn.current,
      erinnert: Date.now() - beginn.current, aufgedeckt: konfidenz !== null, name: beimFehler ? "Fehler von gestern" : null, lage });
    gehe(weg);
  };
  const rechenweg = teile?.art === "mehrschritt";

  /* Am PC: Lostippen öffnet das Feld, 1 bis 3 antworten, Esc schließt es. */
  useTastatur({
    1: () => los(1), 2: () => los(2), 3: () => los(3),
    Escape: { auchBeimTippen: true, wenn: () => offen, fn: imKopf },
  }, Boolean(aufgabe) && !rechenweg);
  useEffect(() => {
    if (!aufgabe || rechenweg || offen || !breit) return undefined;
    const taste = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented || !/^\p{L}$/u.test(e.key)) return;
      if (e.target.closest?.("input, textarea, select, [contenteditable], .dialog, math-field")) return;
      e.preventDefault();
      tippen(e.key);
    };
    window.addEventListener("keydown", taste);
    return () => window.removeEventListener("keydown", taste);
  });

  if (!aufgabe) return null;
  return (
    <section ref={platz} className={"tagesfrage" + (offen ? " tippt" : "")} aria-label={beimFehler ? "Fehler von gestern" : "Deine Frage"}>
      <Passend key={aufgabe.schluessel} className="tagesfrage-platz" gross={breit ? 50 : 40}>
        {beimFehler && <span className="neben tagesfrage-stelle">{breit ? "Gestern falsch" : "Fehler " + (stelle + 1) + " von " + fehler.length}</span>}
        <FrageInhalt teile={teile} eingabe={offen ? text : ""} />
      </Passend>
      {rechenweg ? (
        <Knopf art="voll breit" onClick={() => los(null)}>Rechenweg beginnen</Knopf>
      ) : (
        <>
          <div className="tagesfrage-feld-huelle" inert={offen ? undefined : ""}>
            <input ref={feld} className="feld tagesfrage-feld" aria-label="Deine Antwort" placeholder={breit ? "Deine Antwort, dann Enter" : "Deine Antwort"} value={text}
              onChange={(e) => schreiben(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); feld.current?.blur(); } }} {...ANTWORTFELD} />
          </div>
          <div className="tagesfrage-zeile">
            <span>Wie sicher bist du?</span>
            <button type="button" className="textknopf" onClick={() => (offen ? imKopf() : tippen())}>{offen ? "Lieber im Kopf" : "Lieber tippen"}</button>
          </div>
          <Einschaetzung waehlen={los} schluessel={aufgabe.schluessel} />
        </>
      )}
      {!breit && fehler.length > 0 && (
        <button type="button" className={"textknopf tagesfrage-fehler" + (beimFehler ? " zurueck" : "")}
          onClick={() => setStelle(beimFehler ? -1 : 0)}>
          <span>{beimFehler ? "Zurück zur Tagesfrage" : fehler.length + " Fehler von gestern"}</span>
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 9h12M10.5 4.5L15 9l-4.5 4.5" /></svg>
        </button>
      )}
    </section>
  );
}
