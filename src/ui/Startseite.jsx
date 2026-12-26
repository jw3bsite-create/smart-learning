/*
 * Start: die Zielbalken, die Runde des Tages, Fehler von gestern, Weitermachen,
 * die Lerntage, Vorschläge und die Gleichung des Tages. Ist die Runde
 * geschafft, steht dort „Genug für heute.“
 *
 * Gerechnet wird in core/startseite.js; die Teile stehen in ui/start/.
 */

import { Rand } from "./Seite.jsx";
import React, { Suspense, useEffect, useMemo, useState } from "react";
import { spaeter } from "./spaeter.js";
import { useDaten, useWolkeStand } from "../core/store.jsx";
import { chemieFach } from "../core/ordnen.js";
import { heuteGelernt, tagesLageStart, genugSatz, lernwoche } from "../core/startseite.js";
import { morgenAnstehend } from "../core/warteschlange.js";
import { anzahl } from "../core/util.js";
import { MINDESTTAG } from "../core/straehne.js";
import { VORGABE_MENGE } from "../core/rundenwahl.js";
import { lotLaenge, tageBisTermin } from "../core/lote.js";
import { fachStil } from "../core/aussehen.js";
import { erstellenOeffnen, gehe, jetzigerWeg } from "./wege.js";
import { bereitWeg } from "./abrufen/bereit.js";
import { Knopf, SymbolKnopf, useMerker } from "./basis.jsx";
import Lerntage from "./Lerntage.jsx";
import Logbuch from "./Logbuch.jsx";
import { UmzugHinweis } from "./einstellungen/Umzug.jsx";
import { zuletztLesen, NICHT_GEOEFFNET } from "./zuletzt.js";
import { useStellenStand } from "./stellen.js";
import { useLernvorschlaege, vorschlagWegtippen } from "./vorschlaege.js";
import Ziele from "./start/Ziele.jsx";
import { useBreit } from "./bedienung.js";
import Tagesfrage, { FehlerKarten, useFehlerVonGestern } from "./start/Tagesfrage.jsx";
import RundenBlatt from "./RundenBlatt.jsx";
import Weitermachen from "./start/Weitermachen.jsx";

const NeuesFach = spaeter(() => import("./faecher/NeuesFach.jsx"));
const Reaktion = spaeter(() => import("./Reaktion.jsx"));

/* Was heute sank: die Karten der letzten Runden als Linien, je in ihrem Fachton. */
function Heutige({ gelernt }) {
  const { zustaende, stapelVon, fachVon } = useDaten();
  const letzte = gelernt.slice(-5);
  return (
    <svg className="linienbild heutige" viewBox="0 0 1000 1000" preserveAspectRatio="none" fill="none" aria-hidden="true">
      <linearGradient id="heutiger-verlauf" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="700">
        <stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#fff" />
      </linearGradient>
      <mask id="heutige-maske" maskUnits="userSpaceOnUse" x="-20" y="0" width="1040" height="1000"><rect x="-20" width="1040" height="1000" fill="url(#heutiger-verlauf)" /></mask>
      <g mask="url(#heutige-maske)">
        {letzte.map((x, i) => {
          const fach = fachVon(stapelVon(x.setId)?.subjectId);
          return <path key={x.schluessel} className={"faden" + (fach ? " fach" : "")} style={fach ? fachStil(fach.farbe) : undefined} d={"M" + ort(i, letzte.length) + " 0V" + tief(zustaende, x)} />;
        })}
      </g>
      <path className="ende" d={letzte.map((x, i) => "M" + ort(i, letzte.length) + " " + tief(zustaende, x) + "h.01").join("")} />
    </svg>
  );
}
const ort = (i, n) => (n === 1 ? 500 : 54 + (i * 882) / (n - 1)).toFixed(1);
const tief = (zustaende, x) => (lotLaenge(tageBisTermin(zustaende[x.schluessel])) * 1000).toFixed(0);

export default function Startseite() {
  const { stapel, stapelVon, karten, faecher, zustaende, reviews, einstellungen, offen } = useDaten();
  const kommt = useWolkeStand().zustand === "arbeitet";       // der erste Abgleich nach dem Anmelden
  const [menge] = useMerker("abrufGroesse", VORGABE_MENGE);
  const stellen = useStellenStand();
  const gelernt = useMemo(() => heuteGelernt(reviews), [reviews, offen]);
  const schon = useMemo(() => new Set(gelernt.map((x) => x.schluessel)), [gelernt]);
  const lage = tagesLageStart({ gelernt: gelernt.length, offen: offen.gesamt, menge });
  const morgen = useMemo(() => (lage === "frage" ? 0 : morgenAnstehend({ karten, zustaende, stapelVon, faecherVon: () => faecher }).gesamt),
    [lage, karten, zustaende, stapelVon, faecher]);
  const woche = useMemo(() => lernwoche(reviews, { mindest: Number(einstellungen.mindesttagAbrufe) || MINDESTTAG }),
    [reviews, einstellungen.mindesttagAbrufe, offen]);

  /* Zuletzt offen: was man bewusst geöffnet oder geübt hat (ui/zuletzt.js),
     nicht, was in einer Runde über alles zufällig dran war. */
  const zuletzt = useMemo(() => {
    const juengster = new Map();
    const merken = (id, zeit) => { if ((juengster.get(id) || 0) < zeit) juengster.set(id, zeit); };
    for (const r of reviews) if (r && !r.deleted && r.setId && !NICHT_GEOEFFNET.has(r.modus)) merken(r.setId, r.zeit);
    for (const x of zuletztLesen()) merken(x.setId, x.zeit);
    return [...juengster].map(([id, zeit]) => ({ s: stapelVon(id), zeit })).filter((x) => x.s && !x.s.deleted)
      .sort((a, b) => b.zeit - a.zeit).slice(0, 12);
  }, [reviews, stapelVon, stellen]);
  const zuletztIds = useMemo(() => zuletzt.slice(0, 4).map((x) => x.s.id), [zuletzt]);
  const vorschlaege = useLernvorschlaege();
  const heute = woche[3].zahl;
  const breit = useBreit();
  const fehler = useFehlerVonGestern();
  const [fehlerAb, setFehlerAb] = useState(null);      // null: Tagesrunde, sonst ab diesem Fehler von gestern
  const [mehr, setMehr] = useState(false);
  const [logbuch, setLogbuch] = useState(false);
  const [neuesFach, setNeuesFach] = useState(false);
  /* Die Seite bleibt im Speicher (Buehne.jsx); wer wiederkommt, findet die Tagesrunde.
     Nur wer die Fehler groß durchging, ist danach wieder bei ihnen. */
  useEffect(() => () => { if (jetzigerWeg() !== bereitWeg()) setFehlerAb(null); }, []);

  if (!stapel.some((s) => !s.deleted)) {
    return (
      <div className="mitte startseite">
        <section className="start-leer">
          <h1>{kommt ? "Deine Karten kommen gleich." : "Noch keine Karten."}</h1>
          <p className="neben oben-12 unten-32">{kommt ? "Anchor holt sie gerade aus der Cloud." : "Leg deinen ersten Stapel an, dann beginnt hier das Abrufen."}</p>
          {faecher.some((f) => !f.deleted) ? <Knopf art="voll breit" onClick={() => erstellenOeffnen()}>Stapel anlegen</Knopf>
            : <Knopf art="voll breit" onClick={() => setNeuesFach(true)}>Erstes Fach anlegen</Knopf>}
          <Knopf art="breit" className="oben-12" onClick={() => gehe("/einstellungen/erweitert/beispiele")}>Beispiele ansehen</Knopf>
          <UmzugHinweis />
        </section>
        {neuesFach && <Suspense fallback={null}><NeuesFach aufSchliessen={() => setNeuesFach(false)} /></Suspense>}
      </div>
    );
  }

  return (
    <div className="mitte startseite">
      <Rand />
      <Ziele />
      <Tagesfrage offen={lage === "frage"} schon={schon} zuletztIds={zuletztIds} fehler={fehler} ab={fehlerAb} setAb={setFehlerAb} geschafft={
        <section className={"start-genug" + (lage === "nichts" ? " nichts" : "")}>
          {lage === "genug" && <Heutige gelernt={gelernt} />}
          <h1>{lage === "genug" ? "Genug für heute." : "Heute ist nichts fällig."}</h1>
          <p className="neben">{lage === "genug" ? genugSatz({ gelernt: gelernt.length, offen: offen.gesamt, neu: offen.neu, morgen })
            : morgen ? "Morgen " + (morgen === 1 ? "wartet eine Karte." : "warten " + morgen + " Karten.") : "Neue Karten kommen dazu, sobald du welche anlegst."}</p>
          <div className="start-genug-zeile">
            <button type="button" className="start-lerntage" aria-haspopup="dialog" onClick={() => setLogbuch(true)}><Lerntage /></button>
            {offen.gesamt > 0 ? <Knopf onClick={() => setMehr(true)}>Noch eine</Knopf>
              : <Knopf onClick={() => gehe("/fragen")}>Schnellrunde</Knopf>}
          </div>
        </section>} />
      {mehr && <RundenBlatt aufSchliessen={() => setMehr(false)} />}

      {breit && <FehlerKarten fehler={fehler} ab={fehlerAb} setAb={setFehlerAb} />}
      <Weitermachen zuletzt={zuletzt} />
      <button type="button" className="start-woche" aria-haspopup="dialog" onClick={() => setLogbuch(true)}>
        <Lerntage />
        <span className="neben">Heute<br />{anzahl(heute, "Antwort", "Antworten")}</span>
      </button>

      {vorschlaege.length > 0 && (
        <section className="start-abschnitt vorschlaege">
          <h2>Vorschläge</h2>
          {vorschlaege.map((v) => (
            <div key={v.id} className="vorschlag">
              <button type="button" className="vorschlag-zeile" onClick={() => gehe(v.weg)}>
                <strong>{v.titel}</strong><span className="neben">{v.text}</span>
              </button>
              {v.wegtippen && <SymbolKnopf symbol="kreuz" groesse={20} titel={"„" + v.titel + "“ nicht mehr vorschlagen"} onClick={() => vorschlagWegtippen(v.id, v.merken)} />}
            </div>
          ))}
        </section>
      )}

      {chemieFach(faecher) && einstellungen.reaktionAufStart !== false && (
        <section className="start-abschnitt"><Suspense fallback={null}><Reaktion /></Suspense></section>
      )}
      {logbuch && <Logbuch aufSchliessen={() => setLogbuch(false)} />}
    </div>
  );
}
