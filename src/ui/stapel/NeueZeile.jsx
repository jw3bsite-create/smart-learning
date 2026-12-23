/* Am PC: eine neue Karte direkt über der Liste. Frage, Antwort, Enter. */

import React, { useRef, useState } from "react";
import { useDaten } from "../../core/store.jsx";
import { artBeimEinlesen } from "../../core/model.js";

export default function NeueZeile({ stapel, aufNeu }) {
  const { kartenAnlegenViele } = useDaten();
  const [frage, setFrage] = useState("");
  const [antwort, setAntwort] = useState("");
  const vorn = useRef(null), hinten = useRef(null);
  const taste = async (e) => {
    if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
    e.preventDefault();
    const f = frage.trim(), a = antwort.trim();
    /* Ein Lückentext trägt seine Lösung in sich. */
    if (!f) { vorn.current.focus(); return; }
    if (!a && artBeimEinlesen(undefined, f) !== "cloze") { hinten.current.focus(); return; }
    setFrage(""); setAntwort("");
    vorn.current.focus();
    try {
      const [neue] = await kartenAnlegenViele(stapel.id, [{ term: f, definition: a }]);
      aufNeu(neue.id);
    } catch (fehler) {
      /* Nicht gespeichert: Das Getippte kommt zurück, wenn noch nichts Neues dasteht. */
      if (!vorn.current?.value && !hinten.current?.value) { setFrage(f); setAntwort(a); }
      throw fehler;
    }
  };
  return (
    <div className="neue-zeile" onKeyDown={taste}>
      <input ref={vorn} className="feld" aria-label="Neue Frage" placeholder="Neue Frage" value={frage} lang={stapel.termLang || undefined} onChange={(e) => setFrage(e.target.value)} />
      <input ref={hinten} className="feld" aria-label="Antwort" placeholder="Antwort, dann Enter" value={antwort} lang={stapel.defLang || undefined} onChange={(e) => setAntwort(e.target.value)} />
    </div>
  );
}
