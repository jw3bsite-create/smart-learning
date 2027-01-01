/*
 * Fünf Hinweise an der Leiste, in der Reihenfolge, in der eine Karte
 * entsteht und wächst. Der Ring liegt auf dem Eintrag, um ihn herum ist es
 * dunkel; nur beim Reiter „Start“ bleibt die Seite hell. Gemessen wird am
 * Bildschirm, damit es an der Leiste unten und an der Seitenleiste gleich stimmt.
 */

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { HINWEISE } from "../../core/erststart.js";
import { Knopf } from "../basis.jsx";
import { leisteAufklappen } from "../seitenlage.js";
import { anzahlOffen, auflegen, fokusZiele, naechstesZiel, obenauf } from "../dialogstapel.js";

export default function Hinweisrunde({ stand, setzen }) {
  const nr = Math.min(Math.max(0, stand.hinweis || 0), HINWEISE.length - 1);
  const h = HINWEISE[nr], letzter = nr === HINWEISE.length - 1;
  const karte = useRef(null), ich = useRef({}).current;
  const [platz, setPlatz] = useState(null);
  const zu = () => setzen({ schritt: "fertig" });
  const weiter = () => (letzter ? zu() : setzen({ hinweis: nr + 1 }));
  const zurueck = () => { if (nr) setzen({ hinweis: nr - 1 }); };

  useEffect(leisteAufklappen, []);
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    const messen = () => {
      const k = document.querySelector(`:is(.hauptleiste, .seitenleiste) [data-i="${h.reiter}"]`)?.getBoundingClientRect();
      if (k?.width) setPlatz({ x: k.left + k.width / 2, y: k.top + k.height / 2, b: k.width, h: k.height, oben: k.top, rechts: k.right });
    };
    messen();
    /* Kommt man aus einem Stapel, gleitet die Leiste erst noch herein. */
    const leiste = document.querySelector(".hauptleiste, .seitenleiste"), uhr = setInterval(messen, 120), genug = setTimeout(() => clearInterval(uhr), 1200);
    leiste?.addEventListener("transitionend", messen);
    window.addEventListener("resize", messen);
    return () => { clearInterval(uhr); clearTimeout(genug); leiste?.removeEventListener("transitionend", messen); window.removeEventListener("resize", messen); };
  }, [nr]);

  /* Liegt noch ein Blatt da, etwa „Leeren Stapel löschen?“, warten die Hinweise, bis es beantwortet ist. */
  const [frei, setFrei] = useState(false), liegt = useRef(false);
  useEffect(() => {
    const uhr = setInterval(() => setFrei(anzahlOffen() === (liegt.current ? 1 : 0)), 200);
    return () => clearInterval(uhr);
  }, []);

  /* Dahinter wartet vielleicht eine Frage: Keine Taste erreicht sie, und der Fokus gehört der Karte. */
  const tasten = useRef(null);
  tasten.current = { Escape: zu, ArrowRight: weiter, ArrowLeft: zurueck };
  useEffect(() => {
    if (!frei) return undefined;
    const ab = auflegen(ich), wurzel = document.documentElement;
    liegt.current = true;
    const taste = (e) => {
      if (!obenauf(ich)) return;
      e.stopImmediatePropagation();
      if (e.key === "Tab") {
        const ziel = naechstesZiel(fokusZiele(karte.current), document.activeElement, e.shiftKey, karte.current);
        if (ziel) { e.preventDefault(); ziel.focus(); }
      } else if (tasten.current[e.key]) { e.preventDefault(); tasten.current[e.key](); }
    };
    wurzel.classList.add("dialog-offen");
    window.addEventListener("keydown", taste, true);
    return () => { ab(); liegt.current = false; if (!anzahlOffen()) wurzel.classList.remove("dialog-offen"); window.removeEventListener("keydown", taste, true); };
  }, [frei]);
  const steht = Boolean(platz) && frei;
  useEffect(() => { if (steht) karte.current?.querySelector(".knopf.voll")?.focus({ preventScroll: true }); }, [nr, steht]);

  if (!steht) return null;
  const links = Boolean(document.documentElement.dataset.leiste);
  const stil = { "--x": platz.x + "px", "--y": platz.y + "px", "--b": platz.b + "px", "--h": platz.h + "px", "--unter": window.innerHeight - platz.oben + "px", "--rechts": platz.rechts + "px" };
  return createPortal(
    <div className={"hinweisrunde" + (links ? " links" : "") + (h.hell ? " hell" : "")} style={stil} role="dialog" aria-modal="true" aria-labelledby="hinweis-titel" aria-describedby="hinweis-text">
      <i className="hinweis-ring" aria-hidden="true" />
      <div ref={karte} className="hinweis-karte" tabIndex={-1}>
        <i className="hinweis-spitze" aria-hidden="true" />
        <div key={nr} className="hinweis-worte" aria-live="polite"><strong id="hinweis-titel">{h.titel}</strong><p id="hinweis-text">{h.text}</p></div>
        <div className="hinweis-fuss">
          <button type="button" className="textknopf" onClick={zu}>{letzter ? "" : "Überspringen"}</button>
          <span>{nr + 1} von {HINWEISE.length}</span>
          <Knopf art="voll" onClick={weiter}>{letzter ? "Fertig" : "Weiter"}</Knopf>
        </div>
      </div>
    </div>, document.body);
}
