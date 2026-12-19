/*
 * Woher ein Stapel kommt, als Weg zum Antippen: „GGK › Wahlen“
 * (19.12.2026, Wunsch des Nutzers). Jede Stufe führt in ihr Fach oder ihren
 * Ordner. Steht die Zeile in einer klickbaren Fläche, hält sie den Klick auf,
 * damit nicht zugleich der Stapel öffnet.
 */
import React from "react";
import { gehe } from "../App.jsx";
import { FachPunkt } from "./basis.jsx";

export default function Herkunft({ stufen, farbe = null, className = "", danach = null }) {
  if (!stufen?.length && !danach) return null;
  const halten = (e) => e.stopPropagation();
  const los = (e, weg) => { e.stopPropagation(); e.preventDefault(); gehe(weg); };
  return (
    <span className={"herkunft " + className}>
      {farbe && stufen?.length > 0 && <FachPunkt farbe={farbe} />}
      {(stufen || []).map((s, i) => (
        <React.Fragment key={s.art + s.id}>
          {i > 0 && <span className="herkunft-trenner" aria-hidden="true">›</span>}
          <a href={"#" + s.weg} className="herkunft-stufe" onClick={(e) => los(e, s.weg)}
            onKeyDown={halten} onPointerDown={halten}>{s.name}</a>
        </React.Fragment>
      ))}
      {danach && <span className="herkunft-danach">{stufen?.length ? " · " : ""}{danach}</span>}
    </span>
  );
}
