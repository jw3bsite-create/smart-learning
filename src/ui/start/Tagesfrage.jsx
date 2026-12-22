/*
 * Die Frage des Tages (core/startseite.js). Man antwortet im Kopf und sagt,
 * wie sicher man ist; das deckt auf und führt mit derselben Karte ins
 * Abrufen. Die Lösung steht nie hier. „Lieber tippen“ gilt für diese eine Karte.
 *
 * Dieselbe Fläche geht die Fehler von gestern durch, einen nach dem anderen.
 */

import React, { useEffect, useMemo, useRef, useState } from "react";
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
import { uebergeben } from "../uebergang.js";
import { Passend, FrageInhalt, textStelle } from "../Frage.jsx";
import Einschaetzung from "../Einschaetzung.jsx";

const MERKER = "kk:tagesfrage";
const gemerkteLesen = () => {
  try { const m = JSON.parse(localStorage.getItem(MERKER)); return m?.tag === tagesSchluessel() ? m.schluessel : null; } catch { return null; }
};

/* Getipptes übersteht den Wechsel der Seite, nicht das Neuladen. */
const entwurf = { schluessel: null, text: "" };

export default function Tagesfrage({ schon, zuletztIds }) {
  const { karten, zustaende, stapelVon, faecher, stapel, ordner, reviews, einstellungen } = useDaten();
  const hoechst = klausurHoechst(einstellungen), { heftWeg } = einstellungen;
  const plan = useMemo(() => baueSitzung({ karten, zustaende, stapelVon, faecherVon: () => faecher, umfang: 100000,
    gewicht: gewichtNachKlausur(faecher, stapel, ordner, Date.now(), hoechst) }).aufgaben,
  [karten, zustaende, stapelVon, faecher, stapel, ordner, hoechst]);
  const [gemerkt] = useState(gemerkteLesen);
  const heutige = useMemo(() => tagesfrage(plan, { gemerkt, zuletzt: zuletztIds, schon }), [plan, gemerkt, zuletztIds, schon]);
  useEffect(() => {
    if (!heutige) return;
    try { localStorage.setItem(MERKER, JSON.stringify({ tag: tagesSchluessel(), schluessel: heutige.schluessel })); } catch { /* gesperrt */ }
  }, [heutige?.schluessel]);

  const fehler = useMemo(() => gesternZumUeben({ reviews, karten, zustaende, stapelVon, weg: heftWeg })
    .map((s) => aufgabeAusSchluessel(s, { karten, zustaende, stapelVon })).filter(Boolean), [reviews, karten, zustaende, stapelVon, heftWeg]);
  const [stelle, setStelle] = useState(-1);           // −1: Tagesfrage, sonst der wievielte Fehler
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
    const weg = beimFehler
      ? "/abrufen/alle/bruecke/" + [...fehler.slice(stelle), ...fehler.slice(0, stelle)].map((a) => encodeURIComponent(a.schluessel)).join(",")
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
        {beimFehler && <span className="neben tagesfrage-stelle">Fehler {stelle + 1} von {fehler.length}</span>}
        <FrageInhalt teile={teile} eingabe={offen ? text : ""} />
      </Passend>
      {rechenweg ? (
        <Knopf art="voll breit" onClick={() => los(null)}>Rechenweg beginnen</Knopf>
      ) : (
        <>
          {offen && <input ref={feld} className="feld tagesfrage-feld" aria-label="Deine Antwort" placeholder="Deine Antwort" value={text}
            onChange={(e) => schreiben(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); feld.current?.blur(); } }} {...ANTWORTFELD} />}
          <div className="tagesfrage-zeile">
            <span>Wie sicher bist du?</span>
            <button type="button" className="textknopf" onClick={() => (offen ? imKopf() : tippen())}>{offen ? "Lieber im Kopf" : "Lieber tippen"}</button>
          </div>
          <Einschaetzung waehlen={los} schluessel={aufgabe.schluessel} />
        </>
      )}
      {fehler.length > 0 && (
        <button type="button" className={"textknopf tagesfrage-fehler" + (beimFehler ? " zurueck" : "")}
          onClick={() => setStelle(beimFehler ? -1 : 0)}>
          <span>{beimFehler ? "Zurück zur Tagesfrage" : fehler.length + " Fehler von gestern"}</span>
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 9h12M10.5 4.5L15 9l-4.5 4.5" /></svg>
        </button>
      )}
    </section>
  );
}
