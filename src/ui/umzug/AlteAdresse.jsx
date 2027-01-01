/* Die alte Adresse: einmal „Anchor ist umgezogen“, danach „Du bist umgezogen“. Gelöscht wird hier nie etwas. */
import React, { useEffect, useState } from "react";
import { Knopf } from "../basis.jsx";
import { anzahlOffen } from "../dialogstapel.js";
import Umzugsblatt from "./Umzugsblatt.jsx";

export default function AlteAdresse({ lage, ziel, fertig, vertagen, bleiben, abgleichen }) {
  const [blatt, setBlatt] = useState(false);
  /* Erst ankommen lassen; liegt schon ein Blatt da, beim nächsten Mal. */
  useEffect(() => {
    if (lage !== "fragen") return undefined;
    const uhr = setTimeout(() => { if (!anzahlOffen()) setBlatt(true); }, 900);
    return () => clearTimeout(uhr);
  }, [lage]);
  const offen = blatt && <Umzugsblatt ziel={ziel} abgleichen={abgleichen} aufUmgezogen={fertig} aufSchliessen={() => { setBlatt(false); if (lage === "fragen") vertagen(); }} />;
  if (lage === "fragen") return offen || null;
  const da = lage === "umgezogen";
  return (
    <main className="mitte notfall">
      <h1 className="seite-titel">{da ? "Du bist umgezogen" : "Anchor ist umgezogen"}</h1>
      <p className="neben">{da ? "Deine Karten sind an der neuen Adresse. Lern nur noch dort, sonst läuft dein Stand auseinander." : "Hier liegen noch keine Karten von dir. Fang gleich an der neuen Adresse an."}</p>
      <div className="notfall-knoepfe">
        <a className="knopf voll breit" href={ziel}>Neue Adresse öffnen</a>
        {da && <Knopf art="breit" onClick={() => setBlatt(true)}>Noch einmal alles mitnehmen</Knopf>}
        <button type="button" className="abruf-leise" onClick={bleiben}>Trotzdem hier öffnen</button>
      </div>
      {offen}
    </main>
  );
}
