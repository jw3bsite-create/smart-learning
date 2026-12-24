/* Kernpunkte zum Abhaken: „Was davon hattest du?“ (core/kernpunkte.js). */

import React from "react";
import Formel from "../Formel.jsx";

/** `punkte`: [{ id, text, wert }]; `an` sagt je Kennung, ob abgehakt, `um` bekommt Kennung und Klick. */
export default function Abhaken({ punkte, an, um, name = "Was davon hattest du?" }) {
  return (
    <div className="kernpunkte" role="group" aria-label={name}>
      {punkte.map((p) => (
        <button key={p.id} type="button" aria-pressed={an(p.id)} onClick={(e) => um(p.id, e)}>
          <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">
            <circle cx="13" cy="13" r="11.8" strokeWidth="1.6" /><path d="M8 13.5l3.5 3.5 6.5-7.5" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span><Formel text={p.text} /></span>
          {p.wert && <span className="kernpunkt-wert">{p.wert}</span>}
        </button>
      ))}
    </div>
  );
}
