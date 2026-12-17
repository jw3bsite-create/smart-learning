/*
 * Alte und neue Fassung nebeneinander (17.12.2026, Wunsch des Nutzers).
 *
 * Die Fassung vor der Neugestaltung „Tiefe“ liegt unter `alt/` neben der
 * App (gebaut von `werkzeug/alte-fassung.sh`). Gleiche Adresse heißt gleiche
 * Datenbank: Beide Fassungen sehen dieselben Karten und denselben Lernstand.
 * Der Wechsel nimmt die Seite mit, auf der man gerade ist.
 */

import React from "react";
import { HilfeLink } from "./basis.jsx";

/** Zur anderen Fassung, an dieselbe Stelle. */
export function zurFassung(ziel) {
  const basis = new URL(ziel === "alt" ? "./alt/" : "../", window.location.href.split("#")[0]);
  window.location.href = basis.href + window.location.hash;
}

export default function FassungWahl() {
  return (
    <section className="abschnitt">
      <h2 className="abschnitt-titel unten-8">Fassung</h2>
      <div className="halbjahr-reihe" style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }} role="group" aria-label="Fassung">
        <button type="button" className="halbjahr-zelle gewaehlt" aria-pressed="true">
          <strong>Neu</strong><span className="klein blass">seit 17. Dezember</span>
        </button>
        <button type="button" className="halbjahr-zelle" aria-pressed="false" onClick={() => zurFassung("alt")}>
          <strong>Alt</strong><span className="klein blass">zum Vergleich</span>
        </button>
      </div>
      <p className="klein blass oben-8">
        Beide Fassungen arbeiten mit denselben Daten. Was du in der einen lernst, steht auch in der anderen.
        <HilfeLink frage="fassung" titel="Was ist die alte Fassung?" />
      </p>
    </section>
  );
}
