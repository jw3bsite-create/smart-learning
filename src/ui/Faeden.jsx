/*
 * Wenige Linien mit Namen, etwa je Einschätzung eine: Je tiefer, desto mehr.
 *
 *   werte  [{ name, anteil, stark }], `anteil` 0 bis 1 oder null ohne Messung;
 *          ein Zeilenumbruch im Namen bricht ihn um
 */

import React from "react";

export default function Faeden({ werte, label, klasse = "" }) {
  return (
    <dl className={"faeden " + klasse} aria-label={label}>
      {werte.map((w) => (
        <div key={w.name} className={w.anteil === null ? "leer" : w.stark ? "stark" : undefined} style={{ "--l": (w.anteil ?? 0).toFixed(3) }}>
          <dt>{w.name}</dt>
          <dd>{w.anteil === null ? "–" : Math.round(w.anteil * 100) + " %"}</dd>
        </div>
      ))}
    </dl>
  );
}
