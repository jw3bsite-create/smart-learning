/*
 * Die Lerntage: als Woche mit sieben Strichen, als Strichliste über die ganze
 * Reihe oder als Strichliste mit Anker (Ankerliste.jsx), je nach
 * Einstellungen › Aussehen. Alle zählen dasselbe (core/straehne.js,
 * core/startseite.js).
 */

import React, { useId, useMemo } from "react";
import { useDaten } from "../core/store.jsx";
import { aussehenAus } from "../core/aussehen.js";
import { HOEHE, strichStand, strichliste } from "../core/strichliste.js";
import Ankerliste from "./Ankerliste.jsx";
import { useLerntag } from "./lerntag.js";
import { Woche } from "./Lote.jsx";

/* Verblasst links, wenn es dort weitergeht. */
function Verlauf({ id, breite, hoehe }) {
  return (
    <defs><linearGradient id={id + "f"}><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset=".3" stopColor="#fff" /></linearGradient>
      <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width={breite} height={hoehe}><rect width={breite} height={hoehe} fill={`url(#${id}f)`} /></mask></defs>
  );
}

const Satz = ({ tage }) => <span><b>{tage}</b> {tage === 1 ? "Tag" : "Tage"} am Stück</span>;

/** `neu`: Der letzte Strich ist eben dazugekommen und wird gezogen. */
export const Strichliste = React.memo(function Strichliste({ tage, neu = false }) {
  const blass = useId();
  const l = useMemo(() => strichliste(tage), [tage]);
  return (
    <span className="strichliste">
      <svg width={l.breite} height={HOEHE + 2} viewBox={`0 0 ${l.breite} ${HOEHE + 2}`} aria-hidden="true">
        {l.mehr && <Verlauf id={blass} breite={l.breite} hoehe={HOEHE + 2} />}
        <g mask={l.mehr ? `url(#${blass})` : undefined}><path className="offen" d={l.offen} /><path className="da" d={l.da} /><path className="da" d={l.kreuz} /></g>
        {l.letzter && <path key={tage} className={"letzter" + (l.letzter.quer ? " quer" : "") + (neu ? " neu" : "")} d={l.letzter.d}
          style={{ transformOrigin: l.letzter.x + "px " + (l.letzter.quer ? HOEHE - 6 : 0) + "px" }} />}
      </svg>
      <Satz tage={tage} />
    </span>
  );
});

/* So lange, wie noch Antworten laden: derselbe Platz, aber nichts darin. */
const NICHTS = { tage: 0, heute: false, nummern: [0] };

/**
 * `woche` aus core/startseite.js. `bis`: Zählt nur Antworten vor diesem
 * Augenblick (das Ende einer Runde zeigt erst den Stand davor).
 */
export default function Lerntage({ woche, bis = null }) {
  const { reviews, einstellungen, verlaufDa } = useDaten();
  const art = aussehenAus(einstellungen).lerntage;
  const mindest = Number(einstellungen.mindesttagAbrufe) || undefined;
  const tag = useLerntag();
  const [jetzt, davor] = useMemo(() => {
    if (art === "striche") return [null, null];
    const stand = (liste) => strichStand(liste, { verlaufDa, mindest });
    return [stand(reviews), art === "haengend" || bis === null ? null : stand(reviews.filter((x) => x.zeit < bis.seit))];
  }, [art, reviews, verlaufDa, mindest, bis?.seit, tag]);
  if (art === "striche") return <Woche tage={woche} />;
  if (!jetzt) return <span className="lerntage-laden" aria-hidden="true">{art === "haengend" ? <Ankerliste stand={NICHTS} steht /> : <Strichliste tage={0} />}</span>;
  if (art === "haengend") return <Ankerliste stand={jetzt} darf={!bis || bis.fertig} />;
  const zeigt = bis && !bis.fertig ? davor : jetzt;
  return <Strichliste tage={zeigt.tage} neu={Boolean(bis?.fertig) && jetzt.tage > davor.tage} />;
}
