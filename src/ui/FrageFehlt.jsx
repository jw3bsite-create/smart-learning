/* Unter einer Vorderseite ohne Frage: ein blasser Hinweis, kein Zwang (core/ohnefrage.js). */

import React from "react";
import { HINWEIS_OHNE_FRAGE, ohneFrage } from "../core/ohnefrage.js";
import { useDaten } from "../core/store.jsx";

export default function FrageFehlt({ karte }) {
  const { stapelVon, fachVon } = useDaten();
  const stapel = stapelVon(karte.setId);
  return ohneFrage(karte, stapel, fachVon(stapel?.subjectId)) ? <p className="neben frage-fehlt">{HINWEIS_OHNE_FRAGE}</p> : null;
}
