/*
 * Das Ende einer Übung: je Karte eine Linie, gewusste hängen tief. Darunter
 * ein Satz und höchstens drei Wege.
 */

import React, { useEffect, useMemo, useState } from "react";
import { brueckenKarten, brueckenSchluessel, brueckenWeg } from "../../core/bruecke.js";
import { aktiv } from "../../core/massnahmen.js";
import { useDaten } from "../../core/store.jsx";
import { aufgabeAusSchluessel } from "../../core/warteschlange.js";
import Fall, { useGesunken } from "../abrufen/Fall.jsx";
import { gehe } from "../wege.js";
import { Knopf } from "../basis.jsx";
import Uebung from "./Rahmen.jsx";

const TIEFE = { gut: 0.9, muehe: 0.62, falsch: 0.26 };

/**
 * `karten`: [{ id, stand: "gut" | "muehe" | "falsch" }] für die Linien.
 * `haupt`, `zweit`: { name, tun }. Ohne `haupt` ist „Fertig“ der große Knopf.
 * `bruecke`: { modus, richtig, gesamt, richtigIds } bietet das Abrufen an (M4).
 */
export default function UebenEnde({ uebung, titel = "Geschafft.", satz, karten = [], haupt = null, zweit = null, bruecke = null, aufSchliessen, meldung = null, children }) {
  const gesunken = useGesunken();
  const linien = useMemo(() => karten.map((k, i) => ({ schluessel: k.id + ":" + i, von: 0.1,
    /* Leicht versetzt, sonst stünde da ein Balken statt Linien. */
    nach: TIEFE[k.stand] - ((i * 7) % 5) * 0.02 })), [karten.length]);
  const angebot = useBruecke(bruecke);
  const gross = angebot || haupt || { name: "Fertig", tun: aufSchliessen };
  const neben = [angebot && haupt, zweit].filter(Boolean);
  return (
    <Uebung titel={uebung} aufSchliessen={aufSchliessen} className={"ueben-ende abruf-ende" + (gesunken ? " gesunken" : "") + (children ? " lang" : "")}>
      <Fall linien={linien} gesunken={gesunken} />
      <main className="abruf-ende-text">
        <h1>{titel}</h1>
        <p>{satz}</p>
        {angebot && <p className="neben ueben-angebot">{angebot.warum}</p>}
        {children}
      </main>
      <footer className="abruf-unten">
        {meldung}
        <Knopf art="voll breit" onClick={gross.tun}>{gross.name}</Knopf>
        {neben.map((w) => <button key={w.name} type="button" className="abruf-leise" onClick={w.tun}>{w.name}</button>)}
        {(angebot || haupt) && <button type="button" className="abruf-leise" onClick={aufSchliessen}>Fertig</button>}
      </footer>
    </Uebung>
  );
}

/** Der Satz nach einer Reihe von Fragen (core/uebungsreihe.js, bilanz). */
export function aufAnhieb({ beantwortet: n, aufAnhieb: gut }) {
  if (!n) return "Diesmal war nichts zu beantworten.";
  if (gut === n) return n === 1 ? "Auf Anhieb richtig." : "Alle " + n + " auf Anhieb richtig.";
  return gut ? gut + " von " + n + " saßen auf Anhieb." : "Auf Anhieb saß noch keine. Das wird mit jeder Runde besser.";
}

export const dieFalschen = (n, tun) => (n ? { name: n === 1 ? "Die falsche noch einmal" : "Die " + n + " falschen noch einmal", tun } : null);

/*
 * Die Brücke ins Abrufen (M4, core/bruecke.js): genau ein Angebot nach einer
 * guten Runde. Angezeigt und angenommen wird festgehalten
 * (`einstellungen.brueckenLog`, für die Auswertung).
 */
export function useBruecke(b) {
  const { zustaende, karten, stapelVon, einstellungen, setzeEinstellung } = useDaten();
  const [schluessel] = useState(() => {
    if (!b || !aktiv(einstellungen, "m4")) return [];
    // Nur, was das Abrufen auch nehmen würde: Stapel mit Fach, nicht abgehakt, nicht ruhend.
    const mitFach = (id) => { const s = stapelVon(id); return s && s.subjectId ? s : null; };
    return brueckenSchluessel({ ...b, zustaende,
      passt: (s) => Boolean(aufgabeAusSchluessel(s, { karten, zustaende, stapelVon: mitFach })) });
  });
  const n = brueckenKarten(schluessel);
  const zeit = useMemo(() => Date.now(), []);
  const vermerken = (angenommen) => {
    const log = (einstellungen.brueckenLog || []).filter((e) => e.zeit !== zeit).slice(-499);
    setzeEinstellung("brueckenLog", [...log, { zeit, modus: b.modus, karten: n, angenommen }]);
  };
  useEffect(() => { if (n) vermerken(false); }, []);
  if (!n) return null;
  return {
    name: n === 1 ? "Eine davon abrufen" : n + " davon abrufen",
    warum: (n === 1 ? "Eine davon ist" : n + " davon sind") + " in den nächsten Tagen ohnehin dran. Abrufen festigt mehr als Wiedererkennen.",
    tun: () => { vermerken(true); gehe(brueckenWeg(schluessel)); },
  };
}
