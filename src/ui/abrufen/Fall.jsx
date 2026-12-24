/*
 * Linien, die sinken: am Ende einer Runde, je Karte eine. Sie hängen erst da,
 * wo sie vorher standen, und fallen dann dorthin, wo sie jetzt stehen.
 *
 * `linien`: [{ schluessel, von, nach, text }], Länge als Anteil der Fläche.
 */

import React, { useEffect, useState } from "react";
import { LINIEN_HOECHSTENS } from "../../core/rundenende.js";

const SINKEN_AB_MS = 450;
/** Bis hierhin steht unter jeder Linie ein Wort. */
const BESCHRIFTET = 6;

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
  const einzeln = n <= BESCHRIFTET;
  const rand = n <= 5 ? 13.3 : einzeln ? 9.5 : 4.1;
  const eng = einzeln && (n > 4 || (n > 3 && linien.some((l) => l.text?.length > 10)));
  return (
    <div className={"fall" + (einzeln ? eng ? " eng" : "" : " viele")} aria-hidden="true">
      {linien.map((l, i) => (
        <div key={l.schluessel} className="fall-linie" style={{
          left: (n === 1 ? 50 : rand + (i * (100 - 2 * rand)) / (n - 1)) + "%",
          "--h": gesunken ? l.nach : l.von, "--nach": i }}>
          <i /><b>{einzeln && l.text && <span>{l.text.replace(/(\d) /, "$1\u00a0")}</span>}</b>
        </div>
      ))}
    </div>
  );
}
