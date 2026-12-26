/*
 * „Wann machst du Abitur?“ Beim ersten Start (erststart/Erststart.jsx), später unter
 * Einstellungen. Gewählt wird das Jahr; den Tag kennt Anchor, oder man trägt
 * ihn ein (core/abitur.js).
 */

import React from "react";
import { abiDatum, abiJahre, abiTage, abiTermin } from "../core/abitur.js";
import { abiturSetzen, useAbitur } from "./abitur.js";
import { Knopf, Pillen } from "./basis.jsx";

export function Wahl({ abi, setzen }) {
  const jahre = abiJahre(), termin = abiTermin(abi), tage = abiTage(abi);
  const liste = abi?.jahr && !jahre.includes(abi.jahr) ? [...jahre.slice(0, -1), abi.jahr].sort() : jahre;
  return (
    <div className="abi-wahl">
      <Pillen label="Jahr" className="abi-jahre" wert={abi?.jahr ?? null} setzen={(jahr) => setzen({ jahr, tag: null })}
        wahl={liste.map((j) => ({ wert: j, name: String(j) }))} />
      <div className={"abi-tage" + (termin ? "" : " leer")} aria-live="polite">
        <strong>{termin ? Math.max(0, tage) : "–"}</strong>
        <span className="neben">{!termin ? "Tage bis zum Abitur" : tage < 0 ? "Die Prüfungen haben begonnen"
          : (tage === 1 ? "Tag" : "Tage") + " bis zum Abitur" + (termin.etwa ? ", ungefähr" : "")}</span>
      </div>
      <div className={"abi-termin" + (termin ? "" : " leer")} inert={!termin}>
        <span className="neben">{termin?.etwa ? "Der Termin steht noch nicht fest" : "Ab " + (abiDatum(abi) || "April")}</span>
        <label className="textknopf">Tag ändern
          <input type="date" value={termin && !termin.etwa ? termin.tag : ""} aria-label="Erster schriftlicher Prüfungstag"
            onClick={(e) => { try { e.currentTarget.showPicker(); } catch { /* öffnet sich von selbst */ } }}
            onChange={(e) => { if (e.target.value) setzen({ tag: e.target.value }); }} />
        </label>
      </div>
    </div>
  );
}

/** Einstellungen › Abitur. */
export default function Abitur() {
  const abi = useAbitur();
  return (
    <>
      <p className="neben erklaerung unten-24">Gezählt wird bis zum ersten schriftlichen Prüfungstag. Auf der Startseite steht es neben „Abi“.</p>
      <Wahl abi={abi} setzen={abiturSetzen} />
      {abi?.jahr && <Knopf art="breit" className="oben-24" onClick={() => abiturSetzen({})}>Nicht mehr zählen</Knopf>}
    </>
  );
}
