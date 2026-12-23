/*
 * Ein Stapel als Zeile: Name, darunter leise, was man wissen muss, rechts
 * seine Linien. Gedrückt halten (oder Rechtsklick, Umschalt+Enter) öffnet,
 * was man mit dem Stapel tun kann (Aktionen.jsx). `amPC`: Der Stapel öffnet
 * sich daneben, es geht also keine Karte auf.
 */

import React, { useMemo } from "react";
import { fachStil } from "../../core/aussehen.js";
import { loteVon } from "../../core/lote.js";
import { gehe } from "../wege.js";
import { aufgehen, istAufgegangen } from "../aufgehen.js";
import { useHalten } from "../bedienung.js";
import { LoteKlein, loteBreite } from "../Lote.jsx";

const FEIN = typeof window !== "undefined" && window.matchMedia?.("(pointer: fine)").matches;

const StapelZeile = React.memo(function StapelZeile({ stapel, karten, fach, zustaende, zusatz = "", aufHalten, hier = false, amPC = false }) {
  const lote = useMemo(() => loteVon(karten, zustaende, stapel), [karten, zustaende, stapel]);
  const heute = lote.filter((l) => l.tage === 0).length;
  const weg = "/stapel/" + stapel.id;
  const griff = useHalten((e) => (amPC ? gehe(weg) : aufgehen(e?.currentTarget, weg)), () => aufHalten?.(stapel));
  return (
    <button type="button" className={"stapel-zeile fach" + (hier ? " hier" : "")} style={{ ...fachStil(fach?.farbe), "--lote": loteBreite(lote.length, amPC ? 100 : 108) + "px", viewTransitionName: !amPC && istAufgegangen(weg) ? "seite" : undefined }}
      aria-current={hier ? "page" : undefined}
      /* Ziehen auf einen Ordner nur mit der Maus: Am Telefon heißt Halten schon etwas. */
      draggable={FEIN} onDragStart={(e) => e.dataTransfer.setData("text/kk", stapel.id)} {...griff}>
      <span className="stapel-zeile-name">{stapel.title || "Ohne Titel"}
        {zusatz && <span className="stapel-zeile-zusatz">{zusatz}</span>}</span>
      {amPC ? <LoteKlein lote={lote} breite={100} hoehe={46} /> : <LoteKlein lote={lote} />}
      <span className="nur-vorlesen">, {karten.length === 1 ? "eine Karte" : karten.length + " Karten"}{heute ? ", " + heute + " heute dran" : ""}</span>
    </button>
  );
});
export default StapelZeile;
