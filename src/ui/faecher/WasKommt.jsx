/*
 * „Was kommt“: die nächsten vier Wochen als Balken, zwei davon im Bild. Ein
 * Tipp auf einen Tag sagt, was dann wartet. Darunter die Fächer, in denen
 * noch keine Karten liegen, und der Weg in den Kalender des Geräts.
 */

import React, { useMemo, useState } from "react";
import { useDaten } from "../../core/store.jsx";
import { ausblick, lageSatz } from "../../core/faecherseite.js";
import { sekundenJeAbfrage, zustaendeImPlan } from "../../core/warteschlange.js";
import { gehe } from "../wege.js";
import { Dialog, Symbol } from "../basis.jsx";
import Kalenderausfuhr from "./Kalenderausfuhr.jsx";

export default function WasKommt({ ohneKarten, aufSchliessen }) {
  const { karten, zustaende, stapelVon, faecher, offen, reviews } = useDaten();
  const [tag, setTag] = useState(0);
  const [kalender, setKalender] = useState(false);
  const tage = useMemo(() => ausblick({ zustaende: zustaendeImPlan(karten, zustaende, stapelVon), faecher, offen }),
    [karten, zustaende, stapelVon, faecher, offen]);
  const hoechst = Math.max(1, ...tage.map((t) => t.zahl));
  const sekunden = useMemo(() => sekundenJeAbfrage(reviews), [reviews]);
  const minuten = sekunden && offen.gesamt ? Math.max(1, Math.round((sekunden * offen.gesamt) / 60)) : null;
  const da = tage[tag];
  if (kalender) return <Kalenderausfuhr aufSchliessen={aufSchliessen} />;
  return (
    <Dialog titel="Was kommt" aufSchliessen={aufSchliessen}>
      <p className="neben ausblick-text" aria-live="polite">{da.text}{tag === 0 && minuten ? (minuten === 1 ? ", etwa eine Minute" : ", etwa " + minuten + " Minuten") : ""}{tag === 0 && lageSatz(offen) ? ". " + lageSatz(offen) : ""}</p>
      <div className="ausblick" role="group" aria-label="Die nächsten vier Wochen">
        {tage.map((t) => (
          <button key={t.tag} type="button" className={t.klausuren.length ? "klausur" : undefined} aria-pressed={t.tag === tag} aria-label={t.text} onClick={() => setTag(t.tag)}>
            <i style={{ height: 8 + (t.zahl / hoechst) * 112 }} /><span>{t.kurz}</span></button>))}
      </div>
      {ohneKarten.length > 0 && (
        <>
          <h2 className="oben-32">Noch ohne Karten</h2>
          <div className="marken umbruch oben-16">
            {ohneKarten.map((f) => <button key={f.id} type="button" className="marke-wahl" onClick={() => { aufSchliessen(); gehe("/fach/" + f.id); }}>{f.name}</button>)}
          </div>
        </>)}
      <div className="blatt-zeilen oben-16">
        <button type="button" onClick={() => setKalender(true)}><Symbol name="kalender" groesse={24} /><span className="dehnen">Klausuren in den Kalender</span></button>
      </div>
    </Dialog>
  );
}
