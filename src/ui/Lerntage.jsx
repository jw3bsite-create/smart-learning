/*
 * Die Lerntage: als Woche mit sieben Strichen, als Strichliste über die ganze
 * Reihe oder dieselbe an einer Leine hängend, je nach Einstellungen › Aussehen.
 * Alle zählen dasselbe
 * (core/straehne.js, core/startseite.js).
 */

import React, { useId, useMemo } from "react";
import { useDaten } from "../core/store.jsx";
import { aussehenAus } from "../core/aussehen.js";
import { straehne } from "../core/straehne.js";
import { HAENGEND, HOEHE, haengend, strichliste } from "../core/strichliste.js";
import { AnkerForm, Woche } from "./Lote.jsx";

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

/** Dasselbe an einer Leine; `heute` wie in core/strichliste.js. */
export const Haengend = React.memo(function Haengend({ tage, heute, neu = false }) {
  const blass = useId();
  const l = useMemo(() => haengend(tage, heute), [tage, heute]);
  const h = l.letzter;
  const heutiger = (
    <g key={tage} className={"letzter" + (h.da ? "" : " offen") + (h.quer ? " quer" : "") + (neu ? " neu" : "")}
      style={{ transformOrigin: h.x + "px " + (h.quer ? h.y : 0) + "px" }}>
      <path d={h.d} />
      <g transform={`translate(${h.x - 12} ${h.y - 1.7})`} strokeWidth="2.1"><AnkerForm /></g>
    </g>
  );
  return (
    <span className="strichliste haengend">
      <svg width={l.breite} height={HAENGEND} viewBox={`0 0 ${l.breite} ${HAENGEND}`} aria-hidden="true">
        {l.mehr && <Verlauf id={blass} breite={l.breite} hoehe={HAENGEND} />}
        {/* Vorgezeichnet liegt er hinter den anderen, sonst zerschnitte der blasse Querstrich sie. */}
        {!h.da && heutiger}
        <g mask={l.mehr ? `url(#${blass})` : undefined}><path className="leine" d={`M0 1H${l.breite}`} /><path className="da" d={l.da} /></g>
        {h.da && heutiger}
      </svg>
      <Satz tage={tage} />
    </span>
  );
});

/**
 * `woche` aus core/startseite.js. `bis`: Zählt nur Antworten vor diesem
 * Augenblick (das Ende einer Runde zeigt erst den Stand davor).
 */
export default function Lerntage({ woche, bis = null }) {
  const { reviews, einstellungen } = useDaten();
  const art = aussehenAus(einstellungen).lerntage;
  const mindest = Number(einstellungen.mindesttagAbrufe) || undefined;
  const [jetzt, davor] = useMemo(() => {
    if (art === "striche") return [null, null];
    const stand = (liste) => {
      const s = straehne(liste, { mindest });
      return { tage: s.laenge, heute: s.heuteGeschafft || s.heuteGehalten };
    };
    return [stand(reviews), bis === null ? null : stand(reviews.filter((x) => x.zeit < bis.seit))];
  }, [art, reviews, mindest, bis?.seit]);
  if (art === "striche") return <Woche tage={woche} />;
  const zeigt = bis && !bis.fertig ? davor : jetzt;
  const neu = Boolean(bis?.fertig) && jetzt.tage > davor.tage;
  return art === "haengend" ? <Haengend {...zeigt} neu={neu} /> : <Strichliste tage={zeigt.tage} neu={neu} />;
}
