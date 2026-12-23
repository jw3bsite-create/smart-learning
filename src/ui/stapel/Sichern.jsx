/* Einen Stapel als Datei sichern: Stapeldatei, Tabelle oder für Anki. */

import React from "react";
import { useDaten } from "../../core/store.jsx";
import { alsCsv, alsAnkiText, alsCsvMitPlan } from "../../core/importer.js";
import { alsStapeldatei, ohneStapeldatei } from "../../core/stapeldatei.js";
import { herunterladen } from "../../core/datei.js";
import { Dialog, MenuePunkt } from "../basis.jsx";

export default function SichernBlatt({ stapel, karten, aufSchliessen }) {
  const { zustaende, stapelVon, fachVon } = useDaten();
  const name = (stapel.title || "stapel").replace(/[^\p{L}\p{N} _-]/gu, "").trim() || "stapel";
  const fehlen = ohneStapeldatei(karten);
  const als = (endung, inhalt, art) => () => { herunterladen(name + endung, inhalt(), art); aufSchliessen(); };
  return (
    <Dialog titel="Sichern als" aufSchliessen={aufSchliessen}>
      <div className="blatt-zeilen">
        <MenuePunkt onClick={als(".json", () => alsStapeldatei(stapel, karten, fachVon(stapel.subjectId)), "application/json")}>Stapeldatei, zum Weitergeben</MenuePunkt>
        <MenuePunkt onClick={als(".csv", () => alsCsv(karten), "text/csv")}>Tabelle (CSV)</MenuePunkt>
        <MenuePunkt onClick={als("-lernstand.csv", () => alsCsvMitPlan(karten, zustaende, { stapelVon, fachVon }), "text/csv")}>Tabelle mit Lernstand</MenuePunkt>
        <MenuePunkt onClick={als("-anki.txt", () => alsAnkiText(karten, { stapelName: stapel.title }))}>Für Anki</MenuePunkt>
      </div>
      {fehlen > 0 && <p className="neben oben-12">In die Stapeldatei {fehlen === 1 ? "kommt eine Karte" : "kommen " + fehlen + " Karten"} nicht mit: Ihr{fehlen === 1 ? "" : "en"} fehlt die Frage oder die Antwort, oder sie {fehlen === 1 ? "besteht" : "bestehen"} nur aus einem Bild.</p>}
    </Dialog>
  );
}
