/*
 * Die Lerntage: als Woche mit sieben Strichen oder als Strichliste über die
 * ganze Reihe, je nach Einstellungen › Aussehen. Beides zählt dasselbe
 * (core/straehne.js, core/startseite.js).
 */

import React, { useId, useMemo } from "react";
import { useDaten } from "../core/store.jsx";
import { aussehenAus } from "../core/aussehen.js";
import { straehne } from "../core/straehne.js";
import { HOEHE, strichliste } from "../core/strichliste.js";
import { Woche } from "./Lote.jsx";

/** `neu`: Der letzte Strich ist eben dazugekommen und wird gezogen. */
export const Strichliste = React.memo(function Strichliste({ tage, neu = false }) {
  const blass = useId();
  const l = useMemo(() => strichliste(tage), [tage]);
  return (
    <span className="strichliste">
      <svg width={l.breite} height={HOEHE + 2} viewBox={`0 0 ${l.breite} ${HOEHE + 2}`} aria-hidden="true">
        {l.mehr && <defs><linearGradient id={blass + "f"}><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset=".3" stopColor="#fff" /></linearGradient>
          <mask id={blass} maskUnits="userSpaceOnUse" x="0" y="0" width={l.breite} height={HOEHE + 2}><rect width={l.breite} height={HOEHE + 2} fill={`url(#${blass}f)`} /></mask></defs>}
        <g mask={l.mehr ? `url(#${blass})` : undefined}><path className="offen" d={l.offen} /><path className="da" d={l.da} /><path className="da" d={l.kreuz} /></g>
        {l.letzter && <path key={tage} className={"letzter" + (l.letzter.quer ? " quer" : "") + (neu ? " neu" : "")} d={l.letzter.d}
          style={{ transformOrigin: l.letzter.x + "px " + (l.letzter.quer ? HOEHE - 6 : 0) + "px" }} />}
      </svg>
      <span><b>{tage}</b> {tage === 1 ? "Tag" : "Tage"} am Stück</span>
    </span>
  );
});

/**
 * `woche` aus core/startseite.js. `bis`: Zählt nur Antworten vor diesem
 * Augenblick (das Ende einer Runde zeigt erst den Stand davor).
 */
export default function Lerntage({ woche, bis = null }) {
  const { reviews, einstellungen } = useDaten();
  const liste = aussehenAus(einstellungen).lerntage === "strichliste";
  const mindest = Number(einstellungen.mindesttagAbrufe) || undefined;
  const [jetzt, davor] = useMemo(() => (!liste ? [0, 0] : [straehne(reviews, { mindest }).laenge,
    bis === null ? null : straehne(reviews.filter((x) => x.zeit < bis.seit), { mindest }).laenge]), [liste, reviews, mindest, bis?.seit]);
  if (!liste) return <Woche tage={woche} />;
  return <Strichliste tage={bis && !bis.fertig ? davor : jetzt} neu={Boolean(bis?.fertig) && jetzt > davor} />;
}
