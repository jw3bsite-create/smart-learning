/*
 * Die Farbe eines Fachs: zehn vorgegebene und eine eigene. Aus ihr rechnet
 * core/aussehen.js die drei Töne für Fläche und Schrift.
 */

import React from "react";
import { fachToene } from "../core/aussehen.js";
import { EigeneFarbe } from "./basis.jsx";

export const FACHFARBEN = [
  ["#5b8bff", "Blau"], ["#3fbf7f", "Grün"], ["#e8b84b", "Gelb"], ["#ef5b6b", "Rot"],
  ["#a97bf0", "Violett"], ["#4bc6d8", "Türkis"], ["#f08a5b", "Orange"],
  ["#e36bb3", "Pink"], ["#9ccc65", "Hellgrün"], ["#8b97a8", "Grau"],
];

/** Die erste Farbe, die noch kein Fach trägt — damit ein neues Fach auffällt. */
export function freieFarbe(faecher) {
  const vergeben = new Set(faecher.filter((f) => !f.deleted).map((f) => (f.farbe || "").toLowerCase()));
  return (FACHFARBEN.find(([f]) => !vergeben.has(f)) || FACHFARBEN[0])[0];
}

export default function Farbwahl({ wert, setzen }) {
  const jetzt = (wert || "").toLowerCase();
  const eigene = jetzt && !FACHFARBEN.some(([f]) => f === jetzt);
  return (
    <div className="farbkreise" role="group" aria-label="Farbe">
      {FACHFARBEN.map(([farbe, name]) => (
        <button key={farbe} type="button" title={name} aria-label={name} aria-pressed={jetzt === farbe}
          className="farbkreis" onClick={() => setzen(farbe)}><span style={{ background: farbe }} /></button>
      ))}
      <EigeneFarbe wert={wert || "#5b8bff"} setzen={setzen} className={"farbkreis" + (eigene ? " an" : "")}>
        <span style={{ background: eigene ? wert : "conic-gradient(#ef5b6b,#e8b84b,#3fbf7f,#4bc6d8,#5b8bff,#a97bf0,#ef5b6b)" }} />
      </EigeneFarbe>
    </div>
  );
}

/** So sieht das Fach mit dieser Farbe aus. */
export function Farbprobe({ farbe, name }) {
  const t = fachToene(farbe);
  return (
    <div className="farbprobe" style={{ background: t.flaeche, color: "#ffffff" }}>
      <strong>{name}</strong><span style={{ color: t.hell }}>So sieht das Fach aus</span>
    </div>
  );
}
