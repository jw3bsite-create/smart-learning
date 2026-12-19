/*
 * Übrige Beispielstapel (19.12.2026, Nutzer: gelöschte Probestapel wie
 * „Kritik der reinen Vernunft“ standen weiter unter Fortschritt). Wer das
 * Beispielfach oder seinen Ordner löscht, behält dessen Stapel — Fächer und
 * Ordner werden aufgelöst, nicht mitsamt Inhalt gelöscht (Regel 51). Die
 * Stapel tragen aber `beispiel: true`; hier lassen sie sich mit einem Tipp
 * entfernen, wo sie stören.
 */
import React, { useState } from "react";
import { useDaten } from "../core/store.jsx";
import * as beispiel from "../core/beispiel.js";
import { Knopf } from "./basis.jsx";
import { bestaetigen } from "./Rueckfragen.jsx";

export default function BeispielRest({ className = "" }) {
  const { stapel, neuLaden } = useDaten();
  const [laeuft, setLaeuft] = useState(false);
  const rest = stapel.filter((s) => !s.deleted && s[beispiel.MARKE] === true);
  if (!rest.length) return null;
  const entfernen = async () => {
    const vorab = await beispiel.beispieldatenEntfernen({ trocken: true });
    if (!vorab.anzahl) return;
    if (!(await bestaetigen({
      titel: "Beispieldaten entfernen?",
      text: `${rest.length} Beispielstapel und alles, was dazugehört (${vorab.anzahl} Datensätze), werden entfernt. `
        + "Was du selbst angelegt hast, bleibt.",
      ja: "Entfernen", gefahr: true,
    }))) return;
    setLaeuft(true);
    try { await beispiel.beispieldatenEntfernen(); await neuLaden(); } finally { setLaeuft(false); }
  };
  return (
    <div className={"flaeche beispiel-rest " + className}>
      <span className="dehnen klein">
        <strong>Hier liegen noch Beispieldaten</strong>
        <span className="matt"> · {rest.length === 1 ? "ein Stapel" : rest.length + " Stapel"}, etwa „{rest[0].title}“</span>
      </span>
      <Knopf art="klein" symbol="muell" disabled={laeuft} onClick={entfernen}>
        {laeuft ? "Wird entfernt …" : "Entfernen"}</Knopf>
    </div>
  );
}
