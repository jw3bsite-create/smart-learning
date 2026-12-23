/*
 * „Stapel“ am PC: links die Liste mit Suche, rechts der offene Stapel. Ein
 * Klick links wechselt nur die rechte Seite; die Liste bleibt, wo sie ist.
 *
 * Ohne Stapel in der Adresse geht der auf, der zuletzt offen war.
 */

import React, { useDeferredValue, useEffect, useMemo, useState } from "react";
import { useDaten } from "../../core/store.jsx";
import { filterFuer, stapelGruppen, unterordner, NACH_FACH, STAPEL_SORTIERUNGEN } from "../../core/stapelliste.js";
import { gehe, ersetze, erstellenOeffnen } from "../wege.js";
import { zuletztLesen } from "../zuletzt.js";
import { HakenZeile, Menue, MenuePunkt, SymbolKnopf } from "../basis.jsx";
import BeispielRest from "../BeispielRest.jsx";
import StapelListe, { OrdnerZeile, useStapelliste } from "./Liste.jsx";
import { useStapelAktionen } from "./Aktionen.jsx";
import Stapelseite from "./Stapelseite.jsx";
import { Leer } from "./Uebersicht.jsx";
import { Treffer } from "./Suche.jsx";

/* Nach Fach ist die Liste schon gegliedert; darum hier nur, was sie nicht zeigt. */
const FILTER = ["alle", "ohneFach", "nieGelernt"];

export default function StapelAmPC({ setId = null, zielKarte = null, mitFilter = "alle" }) {
  const { stapel, ordner, faecher } = useDaten();
  const { heute, angaben, sortierung, setSortierung } = useStapelliste();
  const [filter, setFilter] = useState(mitFilter);
  const [eingabe, setEingabe] = useState("");
  const begriff = useDeferredValue(eingabe.trim());
  const wahl = useMemo(() => filterFuer({ stapel, faecher, angaben }).filter((f) => FILTER.includes(f.id)), [stapel, faecher, angaben]);
  const gilt = wahl.some((f) => f.id === filter) ? filter : "alle";
  const gruppen = useMemo(() => stapelGruppen({ stapel, faecher, angaben, sortierung, filter: gilt }), [stapel, faecher, angaben, sortierung, gilt]);
  const ablagen = useMemo(() => unterordner({ ordner, stapel, faecher }), [ordner, stapel, faecher]);
  const [aufHalten, blatt] = useStapelAktionen();

  const offen = useMemo(() => {
    if (setId) return setId;
    const da = new Map(stapel.filter((s) => !s.deleted).map((s) => [s.id, s]));
    if (gilt !== "alle") return gruppen[0]?.stapel[0]?.id || null;
    return zuletztLesen().find((x) => da.has(x.setId))?.setId || heute[0]?.stapel.id || gruppen[0]?.stapel[0]?.id || null;
  }, [setId, stapel, gruppen, gilt, heute]);
  useEffect(() => { if (!setId && offen) ersetze("/stapel/" + offen); }, [setId, offen]);

  if (!offen) return <div className="mitte"><h1 className="seite-titel">Stapel</h1><Leer /></div>;
  return (
    <div className="zwei">
      <aside className="zwei-links" aria-label="Alle Stapel">
        <div className="zwei-kopf">
          <h1>Stapel</h1>
          <Menue titel="Ordnen" knopf={<SymbolKnopf symbol="sortieren" titel="Ordnen" groesse={24} />}>
            {STAPEL_SORTIERUNGEN.map((s) => <HakenZeile key={s.id} name={s.name} an={s.id === sortierung} tun={() => setSortierung(s.id)} />)}
            {wahl.length > 1 && <hr />}
            {wahl.length > 1 && wahl.map((f) => <HakenZeile key={f.id} name={f.id === "alle" ? "Alle Stapel" : f.name} an={f.id === gilt} tun={() => setFilter(f.id)} />)}
            <hr />
            <MenuePunkt symbol="stapel" onClick={() => gehe("/aehnlich")}>Ähnliche Stapel vergleichen</MenuePunkt>
          </Menue>
          <SymbolKnopf symbol="plus" titel="Neuer Stapel" groesse={26} onClick={() => erstellenOeffnen({ neu: true })} />
        </div>
        <input className="feld klein zwei-suche" type="search" placeholder="Suchen" aria-label="Karten und Stapel suchen" autoComplete="off" spellCheck={false}
          value={eingabe} onChange={(e) => setEingabe(e.target.value)} onKeyDown={(e) => { if (e.key === "Escape") { setEingabe(""); e.currentTarget.blur(); } }} />
        <div className="zwei-liste">
          {begriff ? <Treffer begriff={begriff} hier={offen} /> : (
            <>
              <StapelListe gruppen={gruppen} angaben={angaben} sortierung={sortierung} aufHalten={aufHalten} hier={offen} />
              {gilt === "alle" && ablagen.length > 0 && (
                <section className="stapel-gruppe">
                  <h3 className={"stapel-gruppe-kopf" + (sortierung === NACH_FACH ? "" : " oben-24")}>Ordner</h3>
                  {ablagen.map((a) => <OrdnerZeile key={a.ordner.id} ordner={a.ordner} zahl={a.stapel} aufTipp={() => gehe("/ordner/" + a.ordner.id)} />)}
                </section>)}
              <BeispielRest />
            </>)}
        </div>
      </aside>
      <Stapelseite key={offen} setId={offen} zielKarte={zielKarte} amPC />
      {blatt}
    </div>
  );
}
