/*
 * Logo und Name oben links: entweder das grüne Logo neben „Anchor“, oder —
 * Einstellungen → Aussehen → Farben, Wunsch des Nutzers, 28.11.2026 — nur der
 * Schriftzug, dessen „A“ der Buchstabe aus dem Logo ist (nicht noch einmal
 * davor). Er steht in der Schriftfarbe, hell auf dunkel und dunkel auf hell.
 * Beide Bilder macht werkzeug/symbole.py aus der Vorlage.
 */

import React from "react";
import { useDaten } from "../core/store.jsx";

const MASKE = "url(./logo-buchstabe.png)";

export default function Logo({ klein = false }) {
  const { einstellungen } = useDaten();
  if (einstellungen.logoHintergrund === false) {
    return (
      <span className="wortmarke" role="img" aria-label="Anchor">
        <span className="logo-buchstabe" aria-hidden="true"
          style={{ maskImage: MASKE, WebkitMaskImage: MASKE }} />
        <span aria-hidden="true">nchor</span>
      </span>
    );
  }
  return (
    <>
      <img src="./logo-96.png" className={"logo-bild" + (klein ? " klein" : "")} alt="" />
      <span>Anchor</span>
    </>
  );
}
