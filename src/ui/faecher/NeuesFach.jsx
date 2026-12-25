/* Ein Fach anlegen: Name und Farbe auf einem Blatt, danach steht man darin. */

import React, { useState } from "react";
import { useDaten } from "../../core/store.jsx";
import { aehnlichesFach } from "../../core/fachnamen.js";
import { gehe } from "../wege.js";
import { Dialog, Knopf } from "../basis.jsx";
import { AehnlichesFach } from "./Zusammenlegen.jsx";
import Farbwahl, { Farbprobe, freieFarbe } from "../Farbwahl.jsx";

/** Zum Anfangen: die Fächer des Technischen Gymnasiums. */
export const SCHULFAECHER = [
  ["Mathematik", "#5b8bff"], ["Deutsch", "#a97bf0"], ["Chemie", "#3fbf7f"],
  ["GMT", "#e8b84b"], ["Informatik", "#4bc6d8"], ["Gemeinschaftskunde", "#ef5b6b"],
];

export default function NeuesFach({ aufSchliessen }) {
  const { faecher, notenfaecher, fachAnlegen } = useDaten();
  const [name, setName] = useState("");
  const [farbe, setFarbe] = useState(() => freieFarbe(faecher));
  const [da, setDa] = useState(null);
  const hin = (f) => { aufSchliessen(); if (f?.id) gehe("/fach/" + f.id); };
  const anlegen = async (als) => hin(await fachAnlegen(als.trim(), farbe));
  const pruefen = (e) => {
    e?.preventDefault();
    if (!name.trim()) return undefined;
    /* Heißt es nur bei den Punkten so, bekommt das neue Fach diesen Namen und gehört damit dazu. */
    const fach = aehnlichesFach(name, faecher), punkte = fach ? null : aehnlichesFach(name, notenfaecher.map((n) => ({ name: n.fach, kurz: n.kurz })));
    if (!fach && (!punkte || punkte.name.trim().toLowerCase() === name.trim().toLowerCase())) return anlegen(name);
    setDa({ name: (fach || punkte).name, nehmen: () => (fach ? hin(fach) : anlegen(punkte.name)) });
    return undefined;
  };
  if (da) return <AehnlichesFach name={name} da={da.name} nehmen={da.nehmen} trotzdem={() => anlegen(name)} aufSchliessen={() => setDa(null)} />;
  return (
    <Dialog titel="Neues Fach" aufSchliessen={aufSchliessen} fuss={<Knopf art="voll" disabled={!name.trim()} onClick={() => pruefen()}>Anlegen</Knopf>}>
      <form onSubmit={pruefen}>
        <Farbprobe farbe={farbe} name={name.trim() || "Neues Fach"} />
        <input className="feld unten-16" autoFocus value={name} placeholder="Name, etwa Physik" aria-label="Name des Fachs" onChange={(e) => setName(e.target.value)} />
        <Farbwahl wert={farbe} setzen={setFarbe} />
      </form>
    </Dialog>
  );
}
