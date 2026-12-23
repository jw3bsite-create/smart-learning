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
import { kommendeKlausuren, tageBis, tageText } from "../../core/klausuren.js";
import { Dialog, FachPunkt, Symbol, Zeile } from "../basis.jsx";
import { datumLang } from "./Klausuren.jsx";
import Kalenderausfuhr from "./Kalenderausfuhr.jsx";

/** Der Inhalt; am PC steht er offen neben den Fächern (`amPC`). */
export function Ausblick({ ohneKarten, aufKalender, aufWeg, amPC = false }) {
  const { karten, zustaende, stapelVon, faecher, offen, reviews } = useDaten();
  const [tag, setTag] = useState(0);
  const tage = useMemo(() => ausblick({ zustaende: zustaendeImPlan(karten, zustaende, stapelVon), faecher, offen }),
    [karten, zustaende, stapelVon, faecher, offen]);
  const hoechst = Math.max(1, ...tage.map((t) => t.zahl));
  const sekunden = useMemo(() => sekundenJeAbfrage(reviews), [reviews]);
  const minuten = sekunden && offen.gesamt ? Math.max(1, Math.round((sekunden * offen.gesamt) / 60)) : null;
  const satz = (t) => {
    if (t.tag) return t.text;
    const lage = lageSatz(offen);
    return t.text + (minuten ? (minuten === 1 ? ", etwa eine Minute" : ", etwa " + minuten + " Minuten") : "") + (lage ? ". " + lage : "");
  };
  /* Der längste Satz hält den Platz frei, unsichtbar: Sonst rückten die Balken beim Wechseln (Regel 257). */
  const laengster = tage.map(satz).reduce((a, b) => (b.length > a.length ? b : a), "");
  const klausuren = useMemo(() => (amPC ? faecher.flatMap((f) => kommendeKlausuren(f).map((k) => ({ k, f }))).sort((a, b) => a.k.datum - b.k.datum) : []), [amPC, faecher]);
  return (
    <>
      <p className="neben ausblick-text"><span aria-hidden="true">{laengster}</span><span aria-live="polite">{satz(tage[tag])}</span></p>
      <div className="ausblick" role="group" aria-label="Die nächsten vier Wochen">
        {tage.map((t) => (
          <button key={t.tag} type="button" className={t.klausuren.length ? "klausur" : undefined} aria-pressed={t.tag === tag} aria-label={t.text} onClick={() => setTag(t.tag)}>
            <i style={{ height: 8 + (t.zahl / hoechst) * 112 }} /><span>{t.kurz}</span></button>))}
      </div>
      {klausuren.length > 0 && (
        <>
          <h2 className="oben-48 unten-16">Klausuren</h2>
          {klausuren.map(({ k, f }) => <Zeile key={f.id + k.id} vorn={<FachPunkt farbe={f.farbe} />} name={f.name} unter={(k.name || "Klausur") + ", " + datumLang(k.datum)} wert={tageText(tageBis(k))} onClick={() => aufWeg("/fach/" + f.id)} />)}
        </>)}
      {ohneKarten.length > 0 && (
        <>
          <h2 className="oben-32">Noch ohne Karten</h2>
          <div className="marken umbruch oben-16">
            {ohneKarten.map((f) => <button key={f.id} type="button" className="marke-wahl" onClick={() => aufWeg("/fach/" + f.id)}>{f.name}</button>)}
          </div>
        </>)}
      <div className="blatt-zeilen oben-16">
        <button type="button" onClick={aufKalender}><Symbol name="kalender" groesse={24} /><span className="dehnen">Klausuren in den Kalender</span></button>
      </div>
    </>
  );
}

export default function WasKommt({ ohneKarten, aufSchliessen }) {
  const [kalender, setKalender] = useState(false);
  if (kalender) return <Kalenderausfuhr aufSchliessen={aufSchliessen} />;
  return (
    <Dialog titel="Was kommt" aufSchliessen={aufSchliessen}>
      <Ausblick ohneKarten={ohneKarten} aufKalender={() => setKalender(true)} aufWeg={(weg) => { aufSchliessen(); gehe(weg); }} />
    </Dialog>
  );
}
