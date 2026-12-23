/*
 * Ein Bild beschriften: Bild wählen, über die Beschriftungen ziehen, je Stelle
 * eintragen, was dort steht. Daraus entstehen gewöhnliche Karten mit
 * Maskenbild (`diagrammKarten` in core/masken.js), kein Modus muss davon
 * wissen.
 */

import React, { useState } from "react";
import { useDaten } from "../core/store.jsx";
import { bildAufnehmen } from "../core/media.js";
import { anzahl } from "../core/util.js";
import { diagrammKarten, lesereihenfolge, bereinigen } from "../core/masken.js";
import { Dialog, Knopf, Bild } from "./basis.jsx";
import Maskieren from "./Maskieren.jsx";

export default function DiagrammDialog({ setId, aufSchliessen }) {
  const { kartenAnlegenViele } = useDaten();
  const [bild, setBild] = useState(null);
  const [masken, setMasken] = useState([]);
  const [zeichnet, setZeichnet] = useState(true);
  const [begriffe, setBegriffe] = useState({});
  const [fehler, setFehler] = useState(false);

  if (bild && (zeichnet || !masken.length)) {
    return <Maskieren kennung={bild} anfang={masken} aufSchliessen={masken.length ? () => setZeichnet(false) : aufSchliessen}
      aufFertig={(liste) => { setMasken(lesereihenfolge(bereinigen(liste))); setZeichnet(false); }} />;
  }
  if (!bild) {
    return (
      <Dialog titel="Ein Bild beschriften" aufSchliessen={aufSchliessen}>
        <p className="neben unten-24">Eine Zelle, eine Landkarte, ein Aufbau: Du verdeckst die Beschriftungen und trägst ein, was dort steht. Je Stelle entsteht eine Karte.</p>
        {fehler && <p className="warnt unten-12">Das Bild ließ sich nicht öffnen.</p>}
        <label className="knopf voll breit unten-8">Bild wählen
          <input type="file" accept="image/*" className="nur-vorlesen" onChange={async (e) => {
            const kennung = await bildAufnehmen(e.target.files?.[0]).catch(() => null);
            if (kennung) setBild(kennung); else setFehler(true);
          }} /></label>
      </Dialog>);
  }
  const karten = diagrammKarten(bild, masken, begriffe);
  return (
    <Dialog titel="Was steht dort?" aufSchliessen={aufSchliessen} weit
      fuss={<>
        <Knopf onClick={() => setZeichnet(true)}>Stellen ändern</Knopf>
        <Knopf art="voll" disabled={!karten.length} onClick={async () => { await kartenAnlegenViele(setId, karten); aufSchliessen(); }}>
          {karten.length ? anzahl(karten.length, "Karte", "Karten") + " anlegen" : "Karten anlegen"}</Knopf>
      </>}>
      <div className="diagramm-bild"><Bild kennung={bild} masken={masken} klasse="" /></div>
      {masken.map((m, i) => (
        <label key={m.id} className="diagramm-stelle"><span>{i + 1}</span>
          <input className="feld klein" value={begriffe[m.id] || ""} autoFocus={i === 0} aria-label={"Stelle " + (i + 1)}
            onChange={(e) => setBegriffe((b) => ({ ...b, [m.id]: e.target.value }))} /></label>))}
    </Dialog>
  );
}
