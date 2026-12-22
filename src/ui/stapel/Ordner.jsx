/*
 * Ordner: mit Kennung sein Inhalt, ohne alle Ordner. Ordner in Fächern
 * stehen beim Fach (core/fachordner.js); hier führt eine Zeile dorthin.
 */

import React, { useMemo } from "react";
import { useDaten } from "../../core/store.jsx";
import { ordnerImFach, stapelImFach } from "../../core/fachordner.js";
import { ordnerPfad, stapelGruppen, stapelImOrdner, unterordner, NACH_FACH } from "../../core/stapelliste.js";
import { fachStil } from "../../core/aussehen.js";
import { gehe, zurueck, erstellenOeffnen } from "../wege.js";
import { bestaetigen, erfragen } from "../Rueckfragen.jsx";
import { Knopf, Menue, MenuePunkt, SymbolKnopf } from "../basis.jsx";
import Seite from "../Seite.jsx";
import StapelListe, { OrdnerZeile, SortierKnopf, useStapelliste } from "./Liste.jsx";
import { useStapelAktionen } from "./Aktionen.jsx";

function AlleOrdner() {
  const { ordner, stapel, faecher } = useDaten();
  const frei = useMemo(() => unterordner({ ordner, stapel, faecher }), [ordner, stapel, faecher]);
  const inFaechern = useMemo(() => faecher.map((fach) => ({ fach, ordner: ordnerImFach(ordner, fach.id) })).filter((x) => x.ordner.length), [ordner, faecher]);
  return (
    <Seite titel="Ordner" zurueck={() => zurueck("/mehr")} rechts={<SymbolKnopf symbol="plus" titel="Erstellen" groesse={26} onClick={erstellenOeffnen} />}>
      {!frei.length && !inFaechern.length && (
        <div className="leerer-zustand">
          <p className="neben">Noch keine Ordner. In einem Ordner sammelst du Stapel zu einem Thema, am besten gleich in einem Fach.</p>
          <Knopf art="voll breit" onClick={erstellenOeffnen}>Ordner anlegen</Knopf>
        </div>)}
      {frei.map((a) => <OrdnerZeile key={a.ordner.id} ordner={a.ordner} zahl={a.stapel} aufTipp={() => gehe("/ordner/" + a.ordner.id)} />)}
      {inFaechern.map(({ fach, ordner: drin }) => (
        <section key={fach.id} className="stapel-gruppe">
          <h3 className="fach stapel-gruppe-kopf" style={fachStil(fach.farbe)}>{fach.name}</h3>
          {drin.map((o) => <OrdnerZeile key={o.id} ordner={o} zahl={stapelImFach(stapel, ordner, fach.id, o.id).length} aufTipp={() => gehe("/fach/" + fach.id + "/ordner/" + o.id)} />)}
        </section>))}
    </Seite>
  );
}

function EinOrdner({ der }) {
  const { ordner, stapel, faecher, ordnerAendern, ordnerLoeschen } = useDaten();
  const { angaben, sortierung, setSortierung } = useStapelliste();
  const [aufHalten, blatt] = useStapelAktionen();
  const drunter = useMemo(() => unterordner({ ordner, stapel, faecher, ordnerId: der.id }), [ordner, stapel, faecher, der.id]);
  const drin = useMemo(() => stapelImOrdner({ ordner, stapel, ordnerId: der.id, sortierung }), [ordner, stapel, der.id, sortierung]);
  const gruppen = useMemo(() => stapelGruppen({ stapel: drin, faecher, angaben, sortierung }), [drin, faecher, angaben, sortierung]);
  const pfad = ordnerPfad(ordner, der.id).slice(0, -1);
  const ersatz = pfad.length ? "/ordner/" + pfad[pfad.length - 1].id : "/";
  const umbenennen = async () => {
    const name = await erfragen({ titel: "Ordner umbenennen", vorgabe: der.name, ja: "Umbenennen" });
    if (name) ordnerAendern(der.id, { name });
  };
  const loeschen = async () => {
    if (!(await bestaetigen({ titel: "Ordner in den Papierkorb?", ja: "In den Papierkorb", gefahr: true,
      text: "Alle Stapel darin gehen mit. Zurückholen kannst du sie sechzig Tage lang." }))) return;
    await ordnerLoeschen(der.id);
    zurueck(ersatz);
  };
  return (
    <Seite titel={der.name} zurueck={() => zurueck(ersatz)} rechts={<>
      <SymbolKnopf symbol="plus" titel="Erstellen" groesse={26} onClick={erstellenOeffnen} />
      <Menue titel={der.name} knopf={<SymbolKnopf symbol="mehr" titel="Mehr zum Ordner" groesse={26} />}>
        <MenuePunkt symbol="stift" onClick={umbenennen}>Umbenennen</MenuePunkt>
        <MenuePunkt symbol="muell" gefahr onClick={loeschen}>In den Papierkorb</MenuePunkt>
      </Menue>
    </>}>
      {pfad.length > 0 && <p className="ordner-pfad neben">in {pfad.map((o, i) => (
        <React.Fragment key={o.id}>{i > 0 && " › "}<button type="button" onClick={() => gehe("/ordner/" + o.id)}>{o.name}</button></React.Fragment>))}</p>}
      {drunter.map((a) => <OrdnerZeile key={a.ordner.id} ordner={a.ordner} zahl={a.stapel} aufTipp={() => gehe("/ordner/" + a.ordner.id)} />)}
      {drin.length > 1 && <div className="stapel-alle"><h2>Stapel</h2><SortierKnopf sortierung={sortierung} setSortierung={setSortierung} /></div>}
      <StapelListe gruppen={gruppen.length === 1 && sortierung === NACH_FACH ? [{ ...gruppen[0], name: null }] : gruppen}
        angaben={angaben} sortierung={sortierung} aufHalten={aufHalten} />
      {!drin.length && !drunter.length && (
        <div className="leerer-zustand">
          <p className="neben">Dieser Ordner ist noch leer. Leg hier einen Stapel an, oder halt einen vorhandenen in der Liste gedrückt und verschieb ihn hierher.</p>
          <Knopf art="voll breit" onClick={erstellenOeffnen}>Stapel anlegen</Knopf>
        </div>)}
      {blatt}
    </Seite>
  );
}

export default function Ordner({ ordnerId = null }) {
  const { ordner } = useDaten();
  const der = ordnerId ? ordner.find((o) => o.id === ordnerId && !o.deleted) : null;
  if (der) return <EinOrdner key={der.id} der={der} />;
  return <AlleOrdner />;
}
