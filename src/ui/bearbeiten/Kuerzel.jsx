/* Die Tasten beim Bearbeiten. */

import React from "react";
import { Dialog } from "../basis.jsx";

const TASTEN = [
  [["→", "←"], "Am Rand des Textes: zur anderen Seite, dann zur nächsten Karte"],
  [["↑", "↓"], "Aus der ersten oder letzten Zeile: eine Karte höher oder tiefer"],
  [["Alt", "↑", "↓"], "Die Karte selbst verschieben"],
  [["Strg", "Enter"], "Neue Karte darunter"],
  [["Tab"], "Ins nächste Feld, am Ende in eine neue Karte"],
  [["Strg", "V"], "Auch ein Bild aus der Zwischenablage"],
  [["Alt", "N"], "Überall: neuer Stapel"],
  [["Alt", "E"], "Überall: Erstellen öffnen"],
];

export default function Kuerzel({ aufSchliessen }) {
  return (
    <Dialog titel="Tasten" aufSchliessen={aufSchliessen}>
      <dl className="tasten-liste">
        {TASTEN.map(([tasten, was]) => <div key={was}><dt>{tasten.map((t) => <kbd key={t}>{t}</kbd>)}</dt><dd>{was}</dd></div>)}
      </dl>
      <p className="neben unten-16">Karten lassen sich auch ziehen: an einer freien Stelle anfassen, am Telefon kurz gedrückt halten.</p>
    </Dialog>
  );
}
