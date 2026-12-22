/*
 * Die Leiste: Start, Fächer, Abrufen, Stapel, Mehr. Am Telefon schwebt sie
 * unten, am PC steht sie links. Sie bleibt über alle Seiten eingehängt, damit
 * die Markierung zum neuen Platz gleitet.
 *
 * Ein Tipp auf den Anker beginnt sofort mit der ersten Frage, oder geht in
 * seiner unterbrochenen Runde weiter. Gedrückt
 * gehalten (oder Rechtsklick, oder Umschalt+Enter) öffnet er die Auswahl:
 * wie viele Karten, welche Fächer.
 */

import React, { useEffect, useRef, useState } from "react";
import { useDaten } from "../core/store.jsx";
import { gehe, START } from "./wege.js";
import { ankerWeg, rundeOffen, rundeRest } from "../core/runde.js";
import { rundenLaden, useRunde, rundeLoeschen } from "./runde.js";
import { bestaetigen } from "./Rueckfragen.jsx";
import { SymbolKnopf } from "./basis.jsx";
import RundenBlatt from "./RundenBlatt.jsx";

const HALTEN_MS = 450;

const REITER = [
  { name: "Start", ziel: START, wege: ["start"] },
  { name: "Fächer", ziel: "/faecher", wege: ["faecher", "fach"] },
  { name: "Abrufen", ziel: "/abrufen/alle", wege: ["abrufen"] },
  { name: "Stapel", ziel: "/", wege: ["", "ordner", "stapel", "suche"] },
  { name: "Mehr", ziel: "/mehr", wege: null },          // alles Übrige
];
/** Welcher Reiter zu einem Weg gehört. */
export function reiterVon(weg) {
  const i = REITER.findIndex((r) => r.wege?.includes(weg[0] || ""));
  return i < 0 ? REITER.length - 1 : i;
}

function Zeichen({ i, blitz }) {
  const strich = { fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round", strokeLinejoin: "round" };
  const s = { width: 24, height: 24, viewBox: "0 0 24 24", "aria-hidden": true };
  if (i === 0) return <svg {...s} {...strich}><path d="M4 10.5L12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z" /></svg>;
  if (i === 1) return (
    <svg {...s} {...strich}>
      <rect x="3.5" y="4" width="4.6" height="16" rx="1.3" /><rect x="8.1" y="7" width="4.6" height="13" rx="1.3" />
      <rect x="14.6" y="5.2" width="4.4" height="15" rx="1.3" transform="rotate(-13 16.8 12.7)" />
      <path d="M3.5 8h4.6M8.1 16.3h4.6" />
    </svg>);
  if (i === 2) return (
    <span className="reiter-zeichen">
      {blitz ? <svg {...s} {...strich} strokeWidth="1.8"><path className="anker-senken" d="M13 2L4 14h7l-1 8 9-12h-7z" /></svg> : (
        <svg {...s} {...strich} strokeWidth="1.8">
          <g className="anker-schwung"><g className="anker-senken">
            <path d="M12 -20V1.7" strokeWidth="1.3" opacity=".75" /><circle cx="12" cy="3.7" r="2" />
            <path d="M12 5.7V19M8.6 9.2h6.8M5 12.2c.2 4.2 3 6.8 7 6.8s6.8-2.6 7-6.8" />
          </g></g>
        </svg>)}
    </span>);
  if (i === 3) return <svg {...s} {...strich}><rect x="4" y="9" width="16" height="11" rx="2.5" /><path d="M6.5 5.8h11M8.5 3h7" /></svg>;
  return <svg {...s} {...strich} strokeWidth="1.6"><path d="M4.5 7h15M4.5 12h15M4.5 17h15" /></svg>;
}

/** Tippen und Halten auseinanderhalten — mit Finger, Maus und Tastatur. */
function useHalten(tipp, halten) {
  const uhr = useRef(null);
  const gehalten = useRef(false);
  const los = () => { clearTimeout(uhr.current); };
  useEffect(() => los, []);
  return {
    onPointerDown: (e) => {
      if (e.button) return;
      gehalten.current = false;
      clearTimeout(uhr.current);
      uhr.current = setTimeout(() => { gehalten.current = true; halten(); }, HALTEN_MS);
    },
    onPointerUp: los, onPointerLeave: los, onPointerCancel: los,
    onContextMenu: (e) => { e.preventDefault(); if (!gehalten.current) { los(); gehalten.current = true; halten(); } },
    onKeyDown: (e) => { if (e.key === "Enter" && e.shiftKey) { e.preventDefault(); halten(); } },
    onClick: () => { los(); if (gehalten.current) { gehalten.current = false; return; } tipp(); },
  };
}

export default function Leiste({ weg }) {
  const { einstellungen, offen } = useDaten();
  const [wahl, setWahl] = useState(false);
  const gewaehlt = reiterVon(weg);
  const faellig = offen?.heute ?? offen?.gesamt ?? 0;
  /* Der Anker sinkt schon beim Drücken, nicht erst, wenn die Frage steht. */
  const [sinkt, setSinkt] = useState(false);
  useEffect(() => { setSinkt(false); }, [weg.join("/")]);
  const abrufen = useHalten(() => { setSinkt(true); gehe(ankerWeg(rundenLaden())); }, () => setWahl(true));
  return (
    <>
      <div className="leiste-verlauf" aria-hidden="true" />
      <nav className="hauptleiste" aria-label="Hauptwege">
        <span className="reiter-marke" aria-hidden="true" style={{ "--i": gewaehlt, opacity: gewaehlt === 2 ? 0 : 1 }} />
        {REITER.map((r, i) => (
          <button key={r.name} type="button" style={{ "--i": i }}
            className={"reiter" + (i === gewaehlt ? " an" : "") + (i === 2 ? " abruf" : "") + (i === 2 && (sinkt || wahl) ? " sinkt" : "")}
            aria-current={i === gewaehlt ? "page" : undefined}
            aria-label={i === 2 ? "Abrufen, " + (faellig ? faellig + " heute" : "nichts fällig") + ". Gedrückt halten: auswählen" : undefined}
            {...(i === 2 ? abrufen : { onClick: () => gehe(r.ziel) })}>
            <Zeichen i={i} blitz={einstellungen.abrufzeichen === "blitz"} />
            <span className="reiter-wort">{r.name}</span>
          </button>
        ))}
      </nav>
      {wahl && <RundenBlatt aufSchliessen={() => setWahl(false)} />}
    </>
  );
}

/**
 * Eine unterbrochene Runde wartet hier, auf jeder Seite außer beim Lernen.
 * Ein Tipp führt zu der Karte zurück, an der man war. Das Kreuz beendet sie:
 * Bewertetes bleibt verbucht, nur Reihenfolge und Wiedervorlagen verfallen.
 */
export function Fortsetzen() {
  const runde = useRunde();
  const sichtbar = rundeOffen(runde);
  useEffect(() => {
    document.documentElement.classList.toggle("mit-runde", sichtbar);
    return () => document.documentElement.classList.remove("mit-runde");
  }, [sichtbar]);
  if (!sichtbar) return null;
  const { offen, gesamt } = rundeRest(runde);
  const name = String(runde.titel || "Abrufen").replace(/^Abrufen — /, "").replace(/^alle Fächer$/, "Abrufen");
  const beenden = async () => {
    const ja = await bestaetigen({
      titel: "Runde beenden?",
      text: "Was du bewertet hast, bleibt gespeichert. Die übrigen Karten kommen, wenn sie wieder dran sind.",
      ja: "Beenden", nein: "Offen lassen",
    });
    if (ja) rundeLoeschen(runde.id);
  };
  return (
    <div className="fortsetzen" role="region" aria-label="Offene Runde">
      <button type="button" className="fortsetzen-los" onClick={() => gehe(runde.weg)}>
        <span className="fortsetzen-zeichen"><svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M6.5 4.2v11.6L15.8 10z" /></svg></span>
        <span className="nur-vorlesen">Fortsetzen: </span>
        <span className="fortsetzen-name">{name}</span>
        <span className="fortsetzen-rest">noch {offen} von {gesamt}</span>
      </button>
      <SymbolKnopf symbol="kreuz" groesse={18} titel="Runde beenden" onClick={beenden} />
    </div>
  );
}
