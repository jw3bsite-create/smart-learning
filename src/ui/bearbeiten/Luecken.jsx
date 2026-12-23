/*
 * Lückentext anlegen: ein Wort markieren, „Lücke“ tippen, daraus wird
 * {{Wort}}; noch einmal hebt sie auf. Darunter steht der Satz mit nummerierten
 * Lücken, jede ist eine eigene Abfrage (`richtungenFuer`).
 *
 * Der Knopf hält den Fokus im Feld, sonst ginge am Telefon die Markierung
 * verloren.
 */

import React from "react";
import { clozeAnzahl, lueckeSetzen } from "../../core/model.js";
import { anzahl } from "../../core/util.js";
import { HilfeLink } from "../basis.jsx";
import { LueckenText } from "../Formel.jsx";

const halten = (e) => e.preventDefault();

export default function Luecken({ text, feld, setzen }) {
  const luecken = clozeAnzahl(text);
  const setze = () => {
    const el = feld.current, ende = text.length;
    const r = lueckeSetzen(text, el?.selectionStart ?? ende, el?.selectionEnd ?? ende);
    setzen(r.text);
    requestAnimationFrame(() => { el?.focus(); el?.setSelectionRange?.(r.von, r.bis); });
  };
  return (
    <div className="bk-luecken">
      <button type="button" className="knopf klein" onPointerDown={halten} onMouseDown={halten} onClick={setze}>Lücke</button>
      <span className="neben">{luecken ? anzahl(luecken, "Lücke", "Lücken") + ", jede einzeln gefragt" : "Wort markieren, dann Lücke tippen"}
        <HilfeLink frage="lueckentext" titel="Wie lege ich einen Lückentext an?" /></span>
      {luecken > 0 && <div className="bk-vorschau" aria-label="So wird gefragt"><LueckenText text={text} /></div>}
    </div>
  );
}
