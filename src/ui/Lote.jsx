/*
 * Die Linien (Rechnung in core/lote.js): Lote zeichnet einen ganzen Stapel
 * auf eine Fläche, LoteKlein die Fassung für eine Zeile.
 *
 * Alle Linien sind ein Bild, und bewegt wird höchstens dieses: Es lässt sich
 * als Ganzes herab. Jede Linie für sich zu bewegen hieß auf „Stapel“
 * vierhundert Bewegungen zugleich, der Wechsel dorthin ruckelte.
 *
 * `merken`: Unter diesem Namen bleibt, wie die Linien zuletzt hingen. Bewegt
 * wird beim ersten Öffnen und wenn sie seither anders hängen, also nach dem
 * Abrufen. Ohne Namen stehen sie einfach da, so in jeder langen Liste.
 */

import React, { useId, useLayoutEffect, useMemo, useRef } from "react";
import { gebuendelt, linienEinzeln, linienPfade, HOECHSTENS, KLEIN_HOECHSTENS } from "../core/lote.js";
import { MASS, RING, SCHAFT, STRICH, ansatzWeg } from "../core/ankerbild.js";
import { bewegt } from "./uebergang.js";

const HERAB = { duration: 700, easing: "cubic-bezier(0.2, 0, 0.1, 1)" };
/** Ein Bild lässt sich herab. */
export const herablassen = (el) => { if (el && bewegt()) el.animate([{ transform: "translateY(-102%)" }, { transform: "none" }], HERAB); };

const zuletzt = new Map();

/**
 * Alle Linien als ein Bild, das sich auf seinen Platz streckt. `einzeln`
 * zeichnet jede für sich, damit das Linienfeld eine davon ausblenden kann,
 * ohne das Bild neu zu setzen.
 */
export const Linienbild = React.memo(function Linienbild({ linien, einzeln = false }) {
  const verlauf = useId();
  const pfade = useMemo(() => {
    if (einzeln) return linienEinzeln(linien);
    const { faeden, enden } = linienPfade(linien);
    return [{ faden: faeden, ende: enden }];
  }, [linien, einzeln]);
  return (
    <svg className={"linienbild" + (linien.length > 60 ? " viele" : linien.length > 30 ? " mehrere" : "")}
      viewBox="0 0 1000 1000" preserveAspectRatio="none" fill="none" aria-hidden="true">
      <linearGradient id={verlauf} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="1000">
        <stop offset="0" stopColor="currentColor" stopOpacity="0" /><stop offset=".45" stopColor="currentColor" stopOpacity=".72" />
        <stop offset="1" stopColor="currentColor" />
      </linearGradient>
      {pfade.map((p, i) => <React.Fragment key={i}><path className="faden" d={p.faden} stroke={`url(#${verlauf})`} /><path className="ende" d={p.ende} stroke="currentColor" /></React.Fragment>)}
    </svg>
  );
});

export const Lote = React.memo(function Lote({ lote, hoechstens = HOECHSTENS, rand = 0, merken = null }) {
  const bild = useRef(null);
  const linien = useMemo(() => gebuendelt(lote, hoechstens), [lote, hoechstens]);
  useLayoutEffect(() => {
    if (!merken) return;
    const jetzt = linienPfade(linien).enden;
    if (zuletzt.get(merken) !== jetzt) herablassen(bild.current);
    zuletzt.set(merken, jetzt);
  }, [linien, merken]);
  return <span className="lote" aria-hidden="true"><span ref={bild} style={{ left: rand, right: rand }}><Linienbild linien={linien} /></span></span>;
});

/** So breit stehen `anzahl` kleine Linien; links davon ist Platz für den Namen. */
export const loteBreite = (anzahl, breite = 108) => Math.min(breite, 6 + Math.max(0, Math.min(anzahl, KLEIN_HOECHSTENS) - 1) * 8);

/** Klein, für eine Zeile: 108 × 50 Punkte, höchstens 26 Linien. */
export const LoteKlein = React.memo(function LoteKlein({ lote, breite = 108, hoehe = 50 }) {
  const { faeden, enden } = useMemo(() => {
    const linien = gebuendelt(lote, KLEIN_HOECHSTENS);
    const schritt = Math.min(8, (breite - 6) / Math.max(1, linien.length - 1));
    const x = (i) => (breite - 3 - (linien.length - 1 - i) * schritt).toFixed(1);
    const y = (l) => (4 + l.laenge * (hoehe - 10)).toFixed(1);
    return {
      faeden: linien.map((l, i) => `M${x(i)} 0V${y(l)}`).join(""),
      enden: linien.map((l, i) => `M${x(i)} ${y(l)}h.01`).join(""),
    };
  }, [lote, breite, hoehe]);
  return (
    <svg className="lote-klein" width={breite} height={hoehe} viewBox={`0 0 ${breite} ${hoehe}`} fill="none"
      stroke="currentColor" strokeLinecap="round" aria-hidden="true">
      <path d={faeden} strokeWidth="1.1" opacity=".55" /><path d={enden} strokeWidth="4" />
    </svg>
  );
});

/**
 * Der Anker an einer Linie, die bei (0, 0) endet: Größe k, Strichstärke w. `faden`: Breite einer
 * dünnen Linie, sie geht dann weich in den Ring über. Farbe setzt die Zeichnung darum.
 */
export const AnkerForm = ({ k = 1, w = 2, faden = 0 }) => <>
  {faden > 0 && <path d={ansatzWeg(k, w, faden)} fill="currentColor" stroke="none" />}
  <g transform={`scale(${k * MASS})`} strokeWidth={w * STRICH}><circle cy={RING.cy} r={RING.r} /><path d={SCHAFT} /></g></>;

/** Eine Woche als sieben Striche, der älteste links. */
export function Woche({ tage }) {
  return (
    <span className="woche" role="img" aria-label={"Gelernt: " + (tage.filter((t) => t.an).map((t) => t.name).join(", ") || "noch nicht")}>
      {tage.map((t) => (
        <span key={t.name} className={"woche-tag" + (t.an ? " gelernt" : "") + (t.halb ? " halb" : "") + (t.heute ? " heute" : "")}>{t.name}</span>
      ))}
    </span>
  );
}
