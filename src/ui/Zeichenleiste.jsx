/*
 * Die Zeichenleiste: mathematische Zeichen zum Antippen.
 *
 * Sie schreibt in das Feld, in dem zuletzt geschrieben wurde. Damit das
 * klappt, darf ein Druck auf die Leiste dem Feld den Fokus nicht nehmen —
 * sonst wüsste niemand mehr, wo die Schreibmarke stand, und auf dem Telefon
 * klappte bei jedem Zeichen die Tastatur zu und wieder auf.
 */

import React, { useEffect, useRef, useState } from "react";
import { ZEICHEN, anzeige, einfuegen } from "../core/zeichen.js";
import { useMerker } from "./basis.jsx";
import FormelEditor from "./FormelEditor.jsx";

const IST_FELD = (el) => el && (el.tagName === "TEXTAREA"
  || (el.tagName === "INPUT" && /^(text|search|)$/i.test(el.type || "")));

/*
 * Ein Feld, das React steuert, nimmt einen neuen Wert nur über ein
 * input-Ereignis an. Einfach `value` zu setzen, würde beim nächsten Zeichnen
 * wieder überschrieben — das Zeichen erschiene und verschwände sofort.
 */
function schreibeIn(feld, zeichen) {
  const { text, marke } = einfuegen(feld.value, feld.selectionStart, feld.selectionEnd, zeichen);
  const setzer = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(feld), "value").set;
  setzer.call(feld, text);
  feld.dispatchEvent(new Event("input", { bubbles: true }));
  feld.focus();
  try { feld.setSelectionRange(marke, marke); } catch (e) { /* nicht jedes Feld kann das */ }
}

/*
 * `feld` (eine Referenz) ist das Feld, in das geschrieben wird, solange noch
 * keines benutzt wurde, etwa das Antwortfeld beim Abrufen.
 */
export default function Zeichenleiste({ feld: vorgabe }) {
  const letztes = useRef(null);
  const wurzel = useRef(null);
  const [editor, setEditor] = useState(false);
  const [gruppe, setGruppe] = useMerker("zeichenGruppe", ZEICHEN[0].gruppe);

  /* Merkt sich das zuletzt benutzte Schreibfeld, auch beim Tippen: Wer schon im
     Feld stand, als die Leiste aufging, hat keinen Fokuswechsel ausgelöst. */
  useEffect(() => {
    const merken = (e) => { if (IST_FELD(e.target) && !wurzel.current?.contains(e.target)) letztes.current = e.target; };
    merken({ target: document.activeElement });
    document.addEventListener("focusin", merken);
    document.addEventListener("input", merken, true);
    return () => { document.removeEventListener("focusin", merken); document.removeEventListener("input", merken, true); };
  }, []);

  /* Der Fokus bleibt im Feld. Im Formel-Editor (einem Dialog über allem)
     nichts festhalten, sonst käme sein Formelfeld nie an den Fokus. */
  const halten = (e) => { if (!e.target.closest?.("input, textarea, select, .schleier")) e.preventDefault(); };
  const ziel = () => (document.contains(letztes.current) ? letztes.current : vorgabe?.current);
  const setzen = (zeichen) => { const f = ziel(); if (f) schreibeIn(f, zeichen); };
  const jetzt = ZEICHEN.find((g) => g.gruppe === gruppe) || ZEICHEN[0];

  return (
    <div className="zeichenleiste" ref={wurzel} onMouseDown={halten} onPointerDown={halten}>
      <div className="zeichen-gruppen">
        <button type="button" className="knopf klein weiss" onClick={() => setEditor(true)}>Formel …</button>
        {ZEICHEN.map((g) => (
          <button key={g.gruppe} type="button" className="zeichen-gruppe" aria-pressed={g === jetzt} onClick={() => setGruppe(g.gruppe)}>{g.gruppe}</button>))}
      </div>
      <ZeichenTasten zeichen={jetzt.zeichen.map((z) => [z, z])} setzen={setzen} />
      {editor && (
        <FormelEditor aufAbbrechen={() => { setEditor(false); ziel()?.focus(); }}
          aufFertig={(latex) => { setEditor(false); if (latex) setzen("$" + latex + "$"); }} />)}
    </div>
  );
}

/** Die Tasten einer Gruppe: [was darauf steht, was eingesetzt wird]. */
export function ZeichenTasten({ zeichen, setzen }) {
  return (
    <div className="zeichen-tasten">
      {zeichen.map(([z, was]) => (
        <button key={z} type="button" aria-label={z === "\u20d7" ? "Vektorpfeil über dem Zeichen davor" : undefined} onClick={() => setzen(was)}>{anzeige(z)}</button>))}
    </div>
  );
}
