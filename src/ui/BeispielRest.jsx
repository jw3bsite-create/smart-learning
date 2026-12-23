/*
 * Übrige Beispielstapel. Wer nur das Beispielfach löscht, behält dessen
 * Stapel: Fächer und Ordner werden aufgelöst, nicht mitsamt Inhalt gelöscht
 * (Regel 51). Hier lässt sich der Rest in einem Zug entfernen.
 */

import React, { useState } from "react";
import { useDaten } from "../core/store.jsx";
import { Zeile } from "./basis.jsx";
import { bestaetigen } from "./Rueckfragen.jsx";

export default function BeispielRest() {
  const { stapel, neuLaden } = useDaten();
  const [laeuft, setLaeuft] = useState(false);
  const rest = stapel.filter((s) => !s.deleted && s.beispiel === true);
  if (!rest.length) return null;
  const entfernen = async () => {
    const beispiel = await import("../core/beispiel.js");
    const vorab = await beispiel.beispieldatenEntfernen({ trocken: true });
    if (!vorab.anzahl || !await bestaetigen({ titel: "Beispieldaten entfernen?", text: "Alles, was du selbst angelegt hast, bleibt.", ja: "Entfernen", gefahr: true })) return;
    setLaeuft(true);
    try { await beispiel.beispieldatenEntfernen(); await neuLaden(); } finally { setLaeuft(false); }
  };
  return <Zeile name="Beispieldaten entfernen" unter={(rest.length === 1 ? "Ein Stapel ist" : rest.length + " Stapel sind") + " nur ein Beispiel"} wert={laeuft ? "einen Moment …" : ""} disabled={laeuft} onClick={entfernen} />;
}
