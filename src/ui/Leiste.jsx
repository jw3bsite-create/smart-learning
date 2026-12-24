/*
 * Die Leiste: Start, Fächer, Abrufen, Stapel, Mehr. Am Telefon schwebt sie
 * unten, am PC steht sie links. Sie bleibt über alle Seiten eingehängt, damit
 * die Markierung zum neuen Platz gleitet.
 *
 * Ein Tipp auf den Anker beginnt sofort mit der ersten Frage, oder geht in
 * seiner unterbrochenen Runde weiter; die Leiste sinkt erst danach weg.
 * Gedrückt gehalten (oder Rechtsklick, oder Umschalt+Enter) öffnet er die
 * Auswahl: wie viele Karten, welche Fächer. Ein Tipp auf den Reiter, auf dem
 * man steht, führt nach oben. Das Ziehen steht in leistenzug.js.
 */

import React, { useEffect, useState } from "react";
import { useDaten } from "../core/store.jsx";
import { gehe, jetzigerWeg, START } from "./wege.js";
import { dranText } from "../core/warteschlange.js";
import { ankerWeg, rundeOffen, rundeRest } from "../core/runde.js";
import { rundenLaden, useRunde, rundeLoeschen } from "./runde.js";
import { bestaetigen } from "./Rueckfragen.jsx";
import { SymbolKnopf } from "./basis.jsx";
import RundenBlatt from "./RundenBlatt.jsx";
import { bereitWeg, useBereitWeg } from "./abrufen/bereit.js";
import { bewegt } from "./uebergang.js";
import { useLeistenzug } from "./leistenzug.js";

const REITER = [
  { name: "Start", ziel: START, wege: ["start"] },
  { name: "Fächer", ziel: "/faecher", wege: ["faecher", "fach"] },
  { name: "Abrufen", ziel: "/abrufen/alle", wege: ["abrufen"] },
  { name: "Stapel", ziel: "/", wege: ["", "ordner", "ohnefach", "stapel", "suche", "aehnlich"] },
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
    /* Bewegt werden die Hüllen, nicht die Zeichnung: Teile einer Zeichnung zu verschieben setzte sie jedes Mal neu. */
    <span className="reiter-zeichen"><span className={blitz ? undefined : "anker-schwung"}><span className="anker-senken">
      <svg {...s} {...strich} strokeWidth="1.8">
        {blitz ? <path d="M13 2L4 14h7l-1 8 9-12h-7z" /> : <>
          <path d="M12 -20V1.7" strokeWidth="1.3" opacity=".75" /><circle cx="12" cy="3.7" r="2" />
          <path d="M12 5.7V19M8.6 9.2h6.8M5 12.2c.2 4.2 3 6.8 7 6.8s6.8-2.6 7-6.8" /></>}
      </svg>
    </span></span></span>);
  if (i === 3) return <svg {...s} {...strich}><rect x="4" y="9" width="16" height="11" rx="2.5" /><path d="M6.5 5.8h11M8.5 3h7" /></svg>;
  return <svg {...s} {...strich} strokeWidth="1.6"><path d="M4.5 7h15M4.5 12h15M4.5 17h15" /></svg>;
}

export default function Leiste({ weg, geht = false }) {
  const { einstellungen, offen } = useDaten();
  const [wahl, setWahl] = useState(false);
  const faellig = offen?.heute ?? offen?.gesamt ?? 0;
  const gewaehlt = reiterVon(weg);
  /* Wohin es gerade geht: Die Marke wartet nicht, bis die Seite steht. */
  const [hin, setHin] = useState(null);
  useEffect(() => { setHin(null); }, [weg.join("/")]);
  const ort = hin ?? gewaehlt;

  const oeffnen = (i) => {
    /* Auf der Startseite öffnet der Anker genau die Frage, die dort steht. */
    const ziel = i !== 2 ? REITER[i].ziel : (jetzigerWeg() === START && bereitWeg()) || ankerWeg(rundenLaden());
    if (ziel === jetzigerWeg()) { setHin(null); window.scrollTo({ top: 0, behavior: bewegt() ? "smooth" : "auto" }); return; }
    setHin(i);
    gehe(ziel);
  };
  const { leiste, form, kreis, griffe } = useLeistenzug({ ort, oeffnen, halten: () => setWahl(true) });
  return (
    <>
      <div className={"leiste-verlauf" + (geht ? " geht" : "")} aria-hidden="true" />
      <nav ref={leiste} className={"hauptleiste" + (geht ? " geht" : "")} inert={geht} aria-label="Hauptwege" {...griffe}>
        <i ref={kreis} className="anker-kreis" aria-hidden="true" /><i ref={form} className="leiste-form" aria-hidden="true" />
        {REITER.map((r, i) => (
          <button key={r.name} type="button" data-i={i} style={{ "--i": i }}
            className={"reiter" + (i === ort ? " an" : "") + (i === 2 ? " abruf" : "") + (i === 2 && (ort === 2 || wahl) ? " sinkt" : "")}
            aria-current={i === gewaehlt ? "page" : undefined}
            aria-label={i === 2 ? "Abrufen, " + (faellig ? (offen.rest ? faellig + " heute" : dranText(offen)) : "nichts fällig") + ". Gedrückt halten: auswählen" : undefined}>
            {i === 2 ? <Zeichen i={i} blitz={einstellungen.abrufzeichen === "blitz"} /> : <span className="reiter-bild"><Zeichen i={i} /></span>}
            <span className="reiter-wort">{r.name}</span>
          </button>
        ))}
      </nav>
      {wahl && !geht && <RundenBlatt aufSchliessen={() => setWahl(false)} />}
    </>
  );
}

/**
 * Eine unterbrochene Runde wartet hier, auf jeder Seite außer beim Lernen und
 * außer dort, wo sie selbst steht.
 * Ein Tipp führt zu der Karte zurück, an der man war. Das Kreuz beendet sie:
 * Bewertetes bleibt verbucht, nur Reihenfolge und Wiedervorlagen verfallen.
 */
export function Fortsetzen({ weg }) {
  const runde = useRunde();
  /* Steht sie gerade auf der Startseite, wartet sie nirgends. */
  const steht = useBereitWeg() === runde?.weg && weg === START;
  const sichtbar = rundeOffen(runde) && !steht;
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
