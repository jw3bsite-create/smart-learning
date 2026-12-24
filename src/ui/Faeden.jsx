/*
 * Wenige Linien mit Namen, etwa je Einschätzung eine: Je tiefer, desto mehr.
 *
 *   werte  [{ name, anteil, stark, prozent }], `anteil` 0 bis 1 oder null ohne
 *          Messung; ein Zeilenumbruch im Namen bricht ihn um; `prozent`, wenn
 *          die Zahlen zusammen hundert ergeben sollen (aufHundert)
 *   bis    der Anteil, bei dem eine Linie ganz lang ist
 */

import React from "react";

export default function Faeden({ werte, label, klasse = "", bis = 1 }) {
  return (
    <dl className={"faeden " + klasse} aria-label={label}>
      {werte.map((w) => (
        <div key={w.name} className={w.anteil === null ? "leer" : w.stark ? "stark" : undefined} style={{ "--l": Math.min(1, (w.anteil ?? 0) / bis).toFixed(3) }}>
          <dt>{w.name}</dt>
          <dd>{w.anteil === null ? "–" : (w.prozent ?? Math.round(w.anteil * 100)) + " %"}</dd>
        </div>
      ))}
    </dl>
  );
}
