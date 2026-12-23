/*
 * Die Stapel als Liste, dazu Sortierung und Filter. Gemeinsam für „Stapel“
 * und „Ordner“; gerechnet wird in core/stapelliste.js.
 */

import React, { useMemo, useState } from "react";
import { useDaten } from "../../core/store.jsx";
import { heuteDran, stapelAngaben, stapelZusatz, STAPEL_SORTIERUNGEN, NACH_FACH } from "../../core/stapelliste.js";
import { fachStil } from "../../core/aussehen.js";
import { Symbol, WahlBlatt, useMerker } from "../basis.jsx";
import StapelZeile from "./StapelZeile.jsx";

/** Alles, was Listen von Stapeln brauchen, einmal gerechnet. */
export function useStapelliste() {
  const { stapel, kartenVon, kartenNachStapel, zustaende, faecher, ordner, reviews } = useDaten();
  const [gemerkt, setSortierung] = useMerker("stapelSortierung", NACH_FACH);
  const sortierung = STAPEL_SORTIERUNGEN.some((s) => s.id === gemerkt) ? gemerkt : NACH_FACH;
  const heute = useMemo(() => heuteDran({ stapel, kartenVon, zustaende, faecher }), [stapel, kartenNachStapel, zustaende, faecher]);
  const angaben = useMemo(() => stapelAngaben({ stapel, kartenVon, faecher, ordner, reviews, heute }),
    [stapel, kartenNachStapel, faecher, ordner, reviews, heute]);
  return { heute, angaben, sortierung, setSortierung };
}

export function SortierKnopf({ sortierung, setSortierung }) {
  const [auf, setAuf] = useState(false);
  return (
    <>
      <button type="button" className="textknopf sortier-knopf" aria-haspopup="dialog" onClick={() => setAuf(true)}>
        {STAPEL_SORTIERUNGEN.find((s) => s.id === sortierung).name}<Symbol name="sortieren" groesse={20} /></button>
      {auf && <WahlBlatt titel="Sortieren" wahl={STAPEL_SORTIERUNGEN.map((s) => ({ wert: s.id, name: s.name }))}
        wert={sortierung} setzen={setSortierung} aufSchliessen={() => setAuf(false)} />}
    </>
  );
}

export default function StapelListe({ gruppen, angaben, sortierung, aufHalten, hier = null }) {
  const { kartenVon, zustaende, fachVon } = useDaten();
  return gruppen.map((g) => (
    <section key={g.fach?.id || g.name || "alle"} className="stapel-gruppe">
      {g.name && <h3 className="fach stapel-gruppe-kopf" style={fachStil(g.fach?.farbe)}>{g.name}</h3>}
      {g.stapel.map((s) => (
        <StapelZeile key={s.id} stapel={s} karten={kartenVon(s.id)} zustaende={zustaende} fach={fachVon(s.subjectId)}
          zusatz={stapelZusatz(s, angaben.get(s.id), sortierung)} aufHalten={aufHalten} hier={hier === s.id} amPC={hier !== null} />))}
    </section>));
}

/** Ein Ordner als Zeile; nimmt am PC einen Stapel auf, den man darauf zieht. */
export function OrdnerZeile({ ordner, zahl, aufTipp }) {
  const { stapelAendern } = useDaten();
  const [ueber, setUeber] = useState(false);
  return (
    <button type="button" className={"listenzeile" + (ueber ? " zieh-ziel" : "")} onClick={aufTipp}
      onDragOver={(e) => { if (!e.dataTransfer.types.includes("text/kk")) return; e.preventDefault(); setUeber(true); }} onDragLeave={() => setUeber(false)}
      onDrop={(e) => {
        e.preventDefault();
        setUeber(false);
        const id = e.dataTransfer.getData("text/kk");
        if (id) stapelAendern(id, ordner.subjectId ? { folderId: ordner.id, subjectId: ordner.subjectId } : { folderId: ordner.id });
      }}>
      <Symbol name="ordner" groesse={22} className="matt" /><span className="dehnen">{ordner.name}</span>
      <span className="zeile-wert">{zahl === 1 ? "Ein Stapel" : zahl + " Stapel"}</span>
    </button>
  );
}
