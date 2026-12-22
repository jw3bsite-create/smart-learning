/* Ein Fach anlegen: Name und Farbe auf einem Blatt, danach steht man darin. */

import React, { useState } from "react";
import { useDaten } from "../../core/store.jsx";
import { gehe } from "../wege.js";
import { Dialog, Knopf } from "../basis.jsx";
import Farbwahl, { Farbprobe, freieFarbe } from "../Farbwahl.jsx";

/** Zum Anfangen: die Fächer des Technischen Gymnasiums. */
export const SCHULFAECHER = [
  ["Mathematik", "#5b8bff"], ["Deutsch", "#a97bf0"], ["Chemie", "#3fbf7f"],
  ["GMT", "#e8b84b"], ["Informatik", "#4bc6d8"], ["Gemeinschaftskunde", "#ef5b6b"],
];

export default function NeuesFach({ aufSchliessen }) {
  const { faecher, fachAnlegen } = useDaten();
  const [name, setName] = useState("");
  const [farbe, setFarbe] = useState(() => freieFarbe(faecher));
  const anlegen = async (e) => {
    e?.preventDefault();
    if (!name.trim()) return;
    const f = await fachAnlegen(name.trim(), farbe);
    aufSchliessen();
    if (f?.id) gehe("/fach/" + f.id);
  };
  return (
    <Dialog titel="Neues Fach" aufSchliessen={aufSchliessen} fuss={<Knopf art="voll" disabled={!name.trim()} onClick={anlegen}>Anlegen</Knopf>}>
      <form onSubmit={anlegen}>
        <Farbprobe farbe={farbe} name={name.trim() || "Neues Fach"} />
        <input className="feld unten-16" autoFocus value={name} placeholder="Name, etwa Physik" aria-label="Name des Fachs" onChange={(e) => setName(e.target.value)} />
        <Farbwahl wert={farbe} setzen={setFarbe} />
      </form>
    </Dialog>
  );
}
