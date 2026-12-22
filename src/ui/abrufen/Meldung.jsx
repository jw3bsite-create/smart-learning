/* Kurz nach einer Bewertung: zurücknehmen, und was man dazu wissen sollte. */

import React, { useState } from "react";
import { NOTEN_NAMEN } from "../../core/fsrs.js";
import { gehe } from "../wege.js";
import { Dialog, MenuePunkt } from "../basis.jsx";

export default function Meldung({ r, umbauen }) {
  const { meldung } = r;
  const [umbau, setUmbau] = useState(null);
  const zu = () => setUmbau(null);
  return (
    <>
      {meldung && (
        <div className="abruf-meldung" role="status">
          <span>{meldung.umbau ? "Diese Karte fällt immer wieder durch." : meldung.text || NOTEN_NAMEN[meldung.note]}</span>
          {meldung.umbau && <button type="button" className="textknopf" onClick={() => { setUmbau(meldung.umbau); r.meldungWeg(); }}>Umbauen</button>}
          <button type="button" className="textknopf" onClick={r.rueckgaengig}>Rückgängig</button>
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
