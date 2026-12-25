/*
 * Linien, die sinken: am Ende einer Übung, je Karte eine. Das Ende des
 * Abrufens zeigt der Tauchgang.
 *
 * `linien`: [{ schluessel, von, nach }], Länge als Anteil der Fläche.
 */

import React, { useEffect, useState } from "react";
import { LINIEN_HOECHSTENS } from "../../core/rundenende.js";

const SINKEN_AB_MS = 450;
/** Darüber werden Abstand und Punkte kleiner. */
const WENIGE = 6;

/** Wird wahr, sobald die Linien fallen dürfen. */
export function useGesunken() {
  const [gesunken, setGesunken] = useState(false);
  useEffect(() => { const t = setTimeout(() => setGesunken(true), SINKEN_AB_MS); return () => clearTimeout(t); }, []);
  return gesunken;
}

export default function Fall({ linien: alle, gesunken }) {
  const linien = alle.length <= LINIEN_HOECHSTENS ? alle
    : Array.from({ length: LINIEN_HOECHSTENS }, (_, i) => alle[Math.floor((i * alle.length) / LINIEN_HOECHSTENS)]);
  const n = linien.length;
  const einzeln = n <= WENIGE;
  const rand = n <= 5 ? 13.3 : einzeln ? 9.5 : 4.1;
  return (
    <div className={"fall" + (einzeln ? "" : " viele")} aria-hidden="true">
      {linien.map((l, i) => (
        <div key={l.schluessel} className="fall-linie" style={{
          left: (n === 1 ? 50 : rand + (i * (100 - 2 * rand)) / (n - 1)) + "%",
          "--h": gesunken ? l.nach : l.von, "--nach": i }}>
          <i /><b />
        </div>
      ))}
    </div>
  );
}
