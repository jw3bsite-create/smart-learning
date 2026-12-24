/* Kurz nach einer Bewertung: zurücknehmen, und was man dazu wissen sollte. */

import React, { useRef, useState } from "react";
import { NOTEN_NAMEN } from "../../core/fsrs.js";
import { gehe } from "../wege.js";
import { useTippSchutz } from "../bedienung.js";
import { Dialog, MenuePunkt, SymbolKnopf } from "../basis.jsx";

export default function Meldung({ r, umbauen }) {
  /* Vergeht sie, bleibt ihr Platz bis zur nächsten Karte: Sonst rückte die Lösung unter dem Blick. */
  const zuletzt = useRef(null);
  if (r.meldung) zuletzt.current = { meldung: r.meldung, wo: r.wo };
  const da = Boolean(r.meldung), meldung = r.meldung || (zuletzt.current?.wo === r.wo ? zuletzt.current.meldung : null);
  /* Nach „Doch zählen“ steht dort „Rückgängig“: Ein Doppeltipp nähme sonst gleich wieder alles zurück. */
  const schutz = useTippSchutz([meldung?.zeit, meldung?.zuSchnell].join());
  const zurueck = (e) => { if (schutz.gilt(e)) r.rueckgaengig(); };
  const [umbau, setUmbau] = useState(null);
  const zu = () => setUmbau(null);
  return (
    <>
      {meldung && (
        <div className={"abruf-meldung" + (da ? "" : " weg")} inert={!da} role="status">
          <span>{meldung.zuSchnell ? "Zu schnell, zählt nicht" : meldung.umbau ? "Diese Karte fällt immer wieder durch." : meldung.text || NOTEN_NAMEN[meldung.note]}</span>
          {meldung.umbau && <button type="button" className="textknopf" onClick={() => { setUmbau(meldung.umbau); r.meldungWeg(); }}>Umbauen</button>}
          {/* Was am anderen Gerät geschah, nimmt man dort zurück. */}
          {!meldung.davor ? null : meldung.zuSchnell ? (
            <>
              <button type="button" className="textknopf" onClick={() => r.dochZaehlen(meldung.zeit)}>Doch zählen</button>
              <SymbolKnopf symbol="zurueckSetzen" titel="Rückgängig" onClick={zurueck} />
            </>
          ) : <button type="button" className="textknopf" onClick={zurueck}>Rückgängig</button>}
        </div>
      )}
      {umbau && (
        <Dialog titel="Karte umbauen" aufSchliessen={zu}>
          <p className="neben unten-8">Oft steckt zu viel in einer Karte, oder die Frage ist nicht eindeutig.</p>
          <div className="blatt-zeilen">
            <MenuePunkt symbol="teilen" onClick={() => { zu(); gehe("/stapel/" + umbau.setId + "/bearbeiten/" + umbau.id); }}>In mehrere Karten teilen</MenuePunkt>
            <MenuePunkt symbol="stift" onClick={() => { umbauen(umbau); zu(); }}>Frage schärfen</MenuePunkt>
            <MenuePunkt symbol="frage" onClick={() => { umbauen(umbau); zu(); }}>Merkhilfe ergänzen</MenuePunkt>
            <MenuePunkt symbol="uhr" onClick={zu}>Später</MenuePunkt>
          </div>
        </Dialog>
      )}
    </>
  );
}
