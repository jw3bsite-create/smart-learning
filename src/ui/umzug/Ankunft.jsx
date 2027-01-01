/* Die neue Adresse nimmt auf, was die alte schickt, zählt nach und sagt erst dann, dass alles da ist (Regel 314). */
import React, { useEffect, useState } from "react";
import { useDaten } from "../../core/store.jsx";
import { UMZUGSABLAGEN, umzugspruefung } from "../../core/bestand/umzug.js";
import { entgegennehmen } from "../../core/umzugspost.js";
import { anzahl } from "../../core/util.js";
import { Knopf } from "../basis.jsx";
import { ankunftLesen } from "./lage.js";

/* Nur einmal, auch wenn die Seite zweimal gezeichnet wird. */
let lauf = null;
const hinaus = (weg) => {
  try { localStorage.setItem("kk:erststart", JSON.stringify({ schritt: "fertig" })); } catch { /* dann fragt der erste Start noch einmal */ }
  window.location.hash = weg;
  window.location.reload();
};

export default function Ankunft() {
  const { umzugAufnehmen } = useDaten();
  const [teil, setTeil] = useState(0), [ergebnis, setErgebnis] = useState(null);
  useEffect(() => {
    const wer = ankunftLesen();
    lauf ??= !wer || !window.opener ? Promise.resolve({ fehler: "fenster" })
      : entgegennehmen({ fenster: window.opener, von: wer.von, zufall: wer.zufall, erlaubt: UMZUGSABLAGEN, pruefeKopf: umzugspruefung, uebernehmen: umzugAufnehmen, fortschritt: setTeil })
        .catch((f) => ({ fehler: f.message }));
    lauf.then(setErgebnis);
  }, []);
  if (!ergebnis) return (
    <main className="mitte notfall" role="status">
      <h1 className="seite-titel">Deine Karten ziehen ein</h1>
      <p className="neben">{teil < 1 ? "Lass beide Fenster offen." : "Alles ist hier, Anchor zählt noch nach."}</p>
      <div className="abruf-balken" aria-hidden="true"><span><i style={{ transform: `scaleX(${teil})` }} /></span></div>
    </main>);
  if (ergebnis.stimmt) {
    const z = ergebnis.zahlen;
    return (
      <main className="mitte notfall">
        <h1 className="seite-titel">Alles ist angekommen</h1>
        <p>{anzahl(z.stapel, "Stapel", "Stapel")}, {anzahl(z.karten, "Karte", "Karten")}, {anzahl(z.antworten, "Antwort", "Antworten")}{z.bilder ? ", " + anzahl(z.bilder, "Bild oder Aufnahme", "Bilder und Aufnahmen") : ""}.</p>
        <p className="neben">Richte Anchor hier neu als App ein und schalte die Erinnerung wieder ein. Beides gehörte zur alten Adresse.</p>
        <div className="notfall-knoepfe">
          <Knopf art="voll breit" onClick={() => hinaus("/start")}>Weiterlernen</Knopf>
          <Knopf art="breit" onClick={() => hinaus("/einstellungen/erinnerung")}>App und Erinnerung einrichten</Knopf>
        </div>
      </main>);
  }
  return (
    <main className="mitte notfall">
      <h1 className="seite-titel">Der Umzug hat nicht geklappt</h1>
      <p className="neben">{ergebnis.fehler === "aelter" ? "Hier läuft noch eine ältere Fassung. Lade diese Seite neu und starte den Umzug an der alten Adresse noch einmal."
        : "An der alten Adresse liegt noch alles. Starte den Umzug dort noch einmal, doppelt wird dabei nichts."}</p>
      <div className="notfall-knoepfe"><Knopf art="voll breit" onClick={() => window.location.reload()}>Hier neu laden</Knopf></div>
    </main>);
}
