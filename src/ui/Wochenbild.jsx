/*
 * Das Wochenbild: die letzten sieben Lerntage. Stand bis zum 15.12.2026 auf
 * der Startseite, seitdem unter Fortschritt (Design Phase 2) — ein Rückblick
 * gehört zur Statistik, nicht zu dem, was heute ansteht.
 */
import React, { useMemo } from "react";
import { useDaten } from "../core/store.jsx";
import { anzahl } from "../core/util.js";
import { dauerText, dauerKurz } from "../core/lernzeit.js";
import { wochenbild } from "../core/vorschlaege.js";

/*
 * Die letzten sieben Lerntage: Abrufe (blau) und Lernzeit (türkis) je Tag,
 * jede Reihe an ihrem eigenen Höchstwert gemessen. Ein Tipp führt zum
 * (Auf der Seite Fortschritt selbst; kein Weg mehr dorthin.)
 */
export default function Wochenbild({ bloecke }) {
  const { reviews } = useDaten();
  const tage = useMemo(() => wochenbild(bloecke, reviews), [bloecke, reviews]);
  const abrufe = tage.reduce((n, t) => n + t.abrufe, 0);
  const sekunden = tage.reduce((n, t) => n + t.sekunden, 0);
  const maxA = Math.max(1, ...tage.map((t) => t.abrufe));
  const maxZ = Math.max(1, ...tage.map((t) => t.sekunden));
  const hoehe = (wert, max) => (wert > 0 ? Math.max(6, Math.round((wert / max) * 100)) : 0) + "%";
  return (
    <div className="kachel wochenbild" role="img"
      aria-label={"Letzte 7 Tage: " + abrufe + " Abrufe, " + dauerText(sekunden) + " Lernzeit"}>
      <div className="reihe wochenbild-summe">
        <span><i className="wochen-punkt abrufe" /><strong>{abrufe}</strong> <span className="klein matt">Abrufe</span></span>
        {bloecke && <span><i className="wochen-punkt zeit" /><strong>{dauerText(sekunden)}</strong> <span className="klein matt">Lernzeit</span></span>}
      </div>
      <div className="wochenbild-saeulen" aria-hidden="true">
        {tage.map((t, i) => (
          <div key={t.beginn} className={"wochen-tag" + (i === tage.length - 1 ? " heute" : "")}
            title={t.lang + ": " + anzahl(t.abrufe, "Abruf", "Abrufe") + (bloecke ? ", " + dauerKurz(t.sekunden) : "")}>
            <div className="wochen-flaeche">
              <span className="wochen-balken abrufe" style={{ height: hoehe(t.abrufe, maxA) }} />
              {bloecke && <span className="wochen-balken zeit" style={{ height: hoehe(t.sekunden, maxZ) }} />}
            </div>
            <span className="klein blass">{t.kurz}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
