/*
 * Diagramm beschriften (16.12.2026, Quizlet-Funktion aus der Liste des
 * Nutzers). Drei Schritte: Bild wählen, Rechtecke über die Beschriftungen
 * legen (derselbe Dialog wie für Bildmasken), je Rechteck den Begriff
 * eintragen. Daraus entstehen gewöhnliche Karten mit Maskenbild
 * (`diagrammKarten` in core/masken.js) — kein Modus muss davon wissen.
 */
import React, { useState } from "react";
import { useDaten } from "../core/store.jsx";
import { bildAufnehmen } from "../core/media.js";
import { diagrammKarten, lesereihenfolge, bereinigen } from "../core/masken.js";
import { Dialog, Knopf, Bild } from "./basis.jsx";
import Maskieren from "./Maskieren.jsx";

export default function DiagrammDialog({ setId, aufSchliessen }) {
  const { kartenAnlegenViele } = useDaten();
  const [bild, setBild] = useState(null);
  const [masken, setMasken] = useState(null);      // null = noch zeichnen
  const [begriffe, setBegriffe] = useState({});

  if (bild && masken === null) {
    return <Maskieren kennung={bild} anfang={[]} aufSchliessen={aufSchliessen}
      aufFertig={(liste) => setMasken(lesereihenfolge(bereinigen(liste)))} />;
  }

  const karten = bild && masken ? diagrammKarten(bild, masken, begriffe) : [];
  return (
    <Dialog titel="Diagramm beschriften" aufSchliessen={aufSchliessen} weit
      fuss={bild && masken ? <>
        <Knopf onClick={() => setMasken(null)}>Rechtecke ändern</Knopf>
        <Knopf art="voll" disabled={!karten.length}
          onClick={async () => { await kartenAnlegenViele(setId, karten); aufSchliessen(); }}>
          {karten.length === 1 ? "Eine Karte anlegen" : karten.length + " Karten anlegen"}</Knopf>
      </> : null}>
      {!bild && (
        <>
          <p className="matt erklaerung">
            Wähle ein Bild mit Beschriftungen, etwa eine Zelle oder eine Karte. Danach legst du
            Rechtecke über die Beschriftungen und trägst ein, was darunter steht. Je Beschriftung
            entsteht eine Karte: „Was steht bei 3?“
          </p>
          <label className="knopf voll oben-8">
            Bild wählen
            <input type="file" accept="image/*" hidden onChange={async (e) => {
              const datei = e.target.files?.[0];
              if (!datei) return;
              const kennung = await bildAufnehmen(datei);
              if (kennung) setBild(kennung);
            }} />
          </label>
        </>
      )}
      {bild && masken && (
        <>
          {!masken.length && <p className="matt">Noch keine Rechtecke gezogen.</p>}
          <Bild kennung={bild} masken={masken} klasse="karte-bild" />
          <div className="oben-16" style={{ display: "grid", gap: "var(--a-2)" }}>
            {masken.map((m, i) => (
              <label key={m.id} className="reihe" style={{ gap: "var(--a-2)" }}>
                <span className="tastenhilfe">{i + 1}</span>
                <input className="feld dehnen" value={begriffe[m.id] || ""}
                  placeholder="Was steht hier?"
                  onChange={(e) => setBegriffe((b) => ({ ...b, [m.id]: e.target.value }))} />
              </label>
            ))}
          </div>
        </>
      )}
    </Dialog>
  );
}
