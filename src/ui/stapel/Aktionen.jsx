/*
 * Was man mit einem Stapel aus der Liste heraus tun kann (gedrückt halten),
 * und wohin er gehört. Alles hier steht auch im Menü der Stapelseite.
 */

import React, { useState } from "react";
import { useDaten } from "../../core/store.jsx";
import { fachKennungen, istFachordner } from "../../core/fachordner.js";
import { gehe } from "../wege.js";
import { bestaetigen } from "../Rueckfragen.jsx";
import { Dialog, MenuePunkt, Symbol } from "../basis.jsx";

/** Fach und Ordner wählen. Ein Fachordner nimmt den Stapel samt Fach auf. */
export function VerschiebenDialog({ stapel, aufSchliessen }) {
  const { ordner, faecher, stapelAendern } = useDaten();
  const setzen = (aenderung) => { stapelAendern(stapel.id, aenderung); aufSchliessen(); };
  const kennungen = fachKennungen(faecher);
  const nachName = (a, b) => a.name.localeCompare(b.name, "de");
  const frei = ordner.filter((o) => !o.deleted && !istFachordner(o, kennungen)).sort(nachName);
  const Ziel = ({ name, an, tun, tief = false }) => (
    <button type="button" aria-pressed={an} className={tief ? "eingerueckt" : undefined} onClick={tun}>
      <span className="dehnen">{name}</span>{an && <Symbol name="haken" groesse={24} className="farbe" strokeWidth={2} />}
    </button>);
  return (
    <Dialog titel="Wohin damit?" aufSchliessen={aufSchliessen}>
      <div className="blatt-zeilen">
        {faecher.map((f) => (
          <React.Fragment key={f.id}>
            <Ziel name={f.name} an={stapel.subjectId === f.id && !ordner.some((o) => o.id === stapel.folderId && o.subjectId === f.id)}
              tun={() => setzen({ subjectId: f.id, ...(ordner.some((o) => o.id === stapel.folderId && o.subjectId) ? { folderId: null } : {}) })} />
            {ordner.filter((o) => !o.deleted && o.subjectId === f.id).sort(nachName).map((o) => (
              <Ziel key={o.id} tief name={o.name} an={stapel.folderId === o.id} tun={() => setzen({ folderId: o.id, subjectId: f.id })} />))}
          </React.Fragment>))}
        <Ziel name="Ohne Fach" an={!stapel.subjectId} tun={() => setzen({ subjectId: null })} />
        {frei.length > 0 && (
          <>
            <hr />
            {frei.map((o) => <Ziel key={o.id} name={"Ordner " + o.name} an={stapel.folderId === o.id} tun={() => setzen({ folderId: o.id })} />)}
            {stapel.folderId && <Ziel name="Ohne Ordner" an={false} tun={() => setzen({ folderId: null })} />}
          </>)}
      </div>
    </Dialog>
  );
}

/** Der Stapel in den Papierkorb, nach einer Rückfrage. */
export async function stapelWegwerfen(stapel, stapelLoeschen) {
  if (!(await bestaetigen({ titel: "Stapel in den Papierkorb?", ja: "In den Papierkorb",
    text: "Dort liegt „" + (stapel.title || "Ohne Titel") + "“ sechzig Tage und lässt sich zurückholen." }))) return false;
  await stapelLoeschen(stapel.id);
  return true;
}

/** `[oeffnen(stapel), blatt]` für eine Liste von Stapeln. */
export function useStapelAktionen() {
  const { stapel, stapelLoeschen, stapelVervielfaeltigen } = useDaten();
  const [wer, setWer] = useState(null);
  const [verschiebt, setVerschiebt] = useState(null);
  const s = wer && stapel.find((x) => x.id === wer.id);
  const zu = () => setWer(null);
  const dann = (fn) => () => { zu(); fn(); };
  const v = verschiebt && stapel.find((x) => x.id === verschiebt);
  return [setWer, (
    <>
      {s && (
        <Dialog titel={s.title || "Ohne Titel"} aufSchliessen={zu}>
          <div className="blatt-zeilen">
            <MenuePunkt symbol="blitz" onClick={dann(() => gehe("/stapel/" + s.id + "/lernen"))}>Lernen</MenuePunkt>
            <MenuePunkt symbol="stift" onClick={dann(() => gehe("/stapel/" + s.id + "/bearbeiten"))}>Bearbeiten</MenuePunkt>
            <MenuePunkt symbol="ordner" onClick={dann(() => setVerschiebt(s.id))}>Verschieben</MenuePunkt>
            <MenuePunkt symbol="stapel" onClick={dann(() => stapelVervielfaeltigen(s.id))}>Kopie anlegen</MenuePunkt>
            <MenuePunkt symbol="muell" gefahr onClick={dann(() => stapelWegwerfen(s, stapelLoeschen))}>In den Papierkorb</MenuePunkt>
          </div>
        </Dialog>)}
      {v && <VerschiebenDialog stapel={v} aufSchliessen={() => setVerschiebt(null)} />}
    </>)];
}
