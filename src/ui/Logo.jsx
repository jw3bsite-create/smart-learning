/*
 * Das Logo oben links: mit grünem Grund oder nur der Buchstabe (Einstellungen
 * → Aussehen → Farben, Wunsch des Nutzers, 28.11.2026). Ohne Grund wird der
 * Buchstabe in der Schriftfarbe gesetzt — hell auf dunkel, dunkel auf hell.
 * Beide Bilder macht werkzeug/symbole.py aus der Vorlage.
 */

import React from "react";
import { useDaten } from "../core/store.jsx";

const MASKE = "url(./logo-buchstabe.png)";

export default function Logo({ klein = false }) {
  const { einstellungen } = useDaten();
  const klasse = "logo-bild" + (klein ? " klein" : "");
  if (einstellungen.logoHintergrund === false) {
    return <span className={klasse + " logo-buchstabe"} aria-hidden="true"
      style={{ maskImage: MASKE, WebkitMaskImage: MASKE }} />;
  }
  return <img src="./logo-96.png" className={klasse} alt="" />;
}
