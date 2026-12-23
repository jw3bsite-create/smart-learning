/*
 * Die Linien (Rechnung in core/lote.js): Lote zeichnet einen ganzen Stapel
 * auf eine Fläche, LoteKlein die Fassung für eine Zeile.
 *
 * `merken`: Unter diesem Namen bleibt, wie lang die Linien zuletzt standen.
 * Kommt man nach dem Abrufen zurück, stehen sie erst dort und sinken dann —
 * genau die, die man gekonnt hat.
 */

import React, { useEffect, useMemo, useState } from "react";
import { gebuendelt, HOECHSTENS, KLEIN_HOECHSTENS } from "../core/lote.js";

const zuletzt = new Map();

export const Lote = React.memo(function Lote({ lote, hoechstens = HOECHSTENS, rand = 0, gewaehlt = null, merken = null,
  waechst = false, hoehe = 1, klasse = "" }) {
  const linien = useMemo(() => gebuendelt(lote, hoechstens), [lote, hoechstens]);
  const [vorher, setVorher] = useState(() => (merken ? zuletzt.get(merken) : null) || null);
  useEffect(() => {
    if (!merken) return undefined;
    zuletzt.set(merken, new Map(linien.map((l) => [l.id, l.laenge])));
    if (!vorher) return undefined;
    /* Erst die alte Länge zeichnen, dann loslassen. */
    let zwei;
    const eins = requestAnimationFrame(() => { zwei = requestAnimationFrame(() => setVorher(null)); });
    return () => { cancelAnimationFrame(eins); cancelAnimationFrame(zwei); };
  }, [linien, merken]);
  const n = linien.length;
  return (
    <span className={"lote" + (waechst && !vorher ? " waechst" : "") + (n > 60 ? " viele" : n > 30 ? " mehrere" : "")
      + (klasse ? " " + klasse : "")} aria-hidden="true">
      {linien.map((l, i) => (
        <i key={l.id} className={i === gewaehlt ? "an" : undefined}
          style={{ left: `calc(${rand}px + (100% - ${2 * rand}px) * ${(n === 1 ? 0.5 : i / (n - 1)).toFixed(4)})`,
            height: `${((vorher?.get(l.id) ?? l.laenge) * 100 * hoehe).toFixed(1)}%`,
            "--nach": Math.min(i, 40) }} />
      ))}
    </span>
  );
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

/** Eine Woche als sieben Striche, der älteste links. */
export function Woche({ tage }) {
  return (
    <span className="woche" role="img" aria-label={"Gelernt: " + (tage.filter((t) => t.an).map((t) => t.name).join(", ") || "noch nicht")}>
      {tage.map((t) => (
        <span key={t.name} className={"woche-tag" + (t.an ? " gelernt" : "") + (t.halb ? " halb" : "")}>{t.name}</span>
      ))}
    </span>
  );
}
