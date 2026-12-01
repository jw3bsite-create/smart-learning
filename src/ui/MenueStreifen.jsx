/*
 * Die Logo-Leiste oben am Handy: Logo und Glocke. Die Zurück-/Vor-Pfeile
 * sind seit dem 01.12.2026 weg (vom Nutzer entschieden); zurück geht es über
 * den runden Zurück-Knopf jeder Seite und die Maustasten.
 *
 * Seit dem 26.11.2026 auch über den Vollbild-Modi (Abrufen, Lernen, …):
 * Vorher verschwand dort das Logo, und an seiner Stelle stand das Kreuz zum
 * Beenden — der Weg zurück wanderte. Jetzt bleibt das Logo oben, und darunter
 * steht überall derselbe runde Zurück-Knopf (`ZurueckKnopf` in basis.jsx).
 */

import React from "react";
import { gehe, START } from "../App.jsx";
import Glocke from "./Glocke.jsx";
import Logo from "./Logo.jsx";

/** Die Logo-Leiste am Handy. `imModus`: über einem Vollbild-Modus (nicht selbst klebend). */
export default function MenueStreifen({ imModus = false }) {
  return (
    <div className={"menue-streifen nur-schmal" + (imModus ? " im-modus" : "")}>
      <div className="logo-spalte">
        <button type="button" className="logo-knopf" title="Zur Startseite" onClick={() => gehe(START)}>
          <Logo klein />
          <span>Anchor</span>
        </button>
      </div>
      <span className="dehnen" />
      <Glocke />
    </div>
  );
}
