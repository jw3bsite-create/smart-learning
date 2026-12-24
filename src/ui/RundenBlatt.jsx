/*
 * „Welche Karten?“ — das Blatt am gedrückten Anker: Fächer und wie viele
 * Karten. Umfang, keine Auswahl einzelner Karten (Regel 7): Was fällig ist,
 * entscheidet weiter der Plan.
 */

import React, { useMemo, useState } from "react";
import { useDaten } from "../core/store.jsx";
import { mengenFuer, rundenStand } from "../core/rundenwahl.js";
import { gehe } from "./wege.js";
import { Dialog, Knopf } from "./basis.jsx";
import { groesseFuerRunde } from "./rundenwahl.js";

/** `schon`: so viele sind in dieser Runde beantwortet; `ist`: so groß ist sie gerade. */
export function Mengen({ offen, waehlen, schon = 0, ist = null }) {
  return (
    <div className="mengen">
      {mengenFuer(offen, schon).map((m) => (
        <button key={m.id} type="button" className="knopf" aria-pressed={ist === null ? undefined : m.zahl === ist} onClick={() => waehlen(m.id)}>{m.name}</button>
      ))}
    </div>
  );
}

export default function RundenBlatt({ aufSchliessen }) {
  const { karten, zustaende, stapelVon, faecher, offen } = useDaten();
  const [gewaehlt, setGewaehlt] = useState([]);
  const { jeFach, zahl, satz } = useMemo(() => rundenStand({ karten, zustaende, stapelVon, faecher, offen, gewaehlt }),
    [karten, zustaende, stapelVon, faecher, offen, gewaehlt]);
  const los = (id) => {
    groesseFuerRunde(id);
    aufSchliessen();
    gehe(gewaehlt.length ? "/abrufen/alle/faecher/" + gewaehlt.join(",") : "/abrufen/alle");
  };
  const um = (id) => setGewaehlt((alt) => (alt.includes(id) ? alt.filter((x) => x !== id) : [...alt, id]));
  return (
    <Dialog titel="Wie viele Karten?" aufSchliessen={aufSchliessen}>
      {zahl === 0 ? (
        <>
          <p className="neben unten-16">Heute ist nichts fällig. Mit einer Runde lernst du neue Karten oder übst voraus.</p>
          <Knopf art="voll breit" onClick={() => los("mittel")}>Trotzdem anfangen</Knopf>
        </>
      ) : (
        <>
          {jeFach.length > 1 && (
            <div className="marken umbruch unten-24" role="group" aria-label="Fächer">
              <button type="button" className="marke-wahl" aria-pressed={!gewaehlt.length} onClick={() => setGewaehlt([])}>Alles</button>
              {jeFach.map(({ fach, offen: n }) => (
                <button key={fach.id} type="button" className="marke-wahl" aria-pressed={gewaehlt.includes(fach.id)}
                  onClick={() => um(fach.id)}>{fach.name} {n}</button>
              ))}
            </div>
          )}
          <p className="neben unten-16" aria-live="polite">{satz}</p>
          <Mengen offen={zahl} waehlen={los} />
        </>
      )}
    </Dialog>
  );
}
