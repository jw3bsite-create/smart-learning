/*
 * Die vier Stufen von „Was sitzt“ als Schichten Wasser. Wer darin wohnt und
 * die Farbe der Schicht (core/tauchgang.js) gehören zur Zeichnung, nicht zum
 * gewählten Erscheinungsbild.
 */

import React from "react";
import { QUALLE, QUALLE_FELD, SCHWARM, SCHWARM_FELD, fischlein } from "../../core/fischbild.js";
import { SCHICHTEN } from "../../core/tauchgang.js";
import { Fisch } from "../Fisch.jsx";

const Nachbar = ({ feld, breite, farbe, bild }) => (
  <svg viewBox={feld} width={breite} fill={farbe} color={farbe} aria-hidden="true" dangerouslySetInnerHTML={{ __html: bild }} />
);

/* In der Reihenfolge der Stufen, von oben nach unten. */
const BEWOHNER = [
  ["noch an der Oberfläche", <Nachbar feld="0 0 34 18" breite={34} farbe="#5fb3a6" bild={fischlein(0, 2, 1.4)} />],
  ["der Schwarm", <Nachbar feld={SCHWARM_FELD} breite={88} farbe="#4fa79c" bild={SCHWARM} />],
  ["die Qualle", <Nachbar feld={QUALLE_FELD} breite={48} farbe="#3d8f8c" bild={QUALLE} />],
  ["der Anglerfisch", <Fisch licht={0.9} miene="froh" breite={112} />],
];

export default function Tiefen({ stufen }) {
  return (
    <ul className="tiefen">
      {stufen.map((s, i) => {
        const [wer, bild] = BEWOHNER[i];
        return <li key={s.name} style={{ "--tiefe": SCHICHTEN[i] }}>{bild}<div><strong>{s.name}</strong><span>{wer}</span></div>{s.anzahl !== undefined && <b>{s.anzahl}</b>}</li>;
      })}
    </ul>
  );
}
