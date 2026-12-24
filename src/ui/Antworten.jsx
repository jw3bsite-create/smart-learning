/*
 * Antworten in einer Pille: „Wie sicher bist du?“, „Wie gut wusstest du es?“
 * und die der Übungen (Regel 256).
 *
 * Schalter gleiten, Antworten nicht: Ein Schalter hat immer einen Stand und
 * zeigt ihn. Eine Antwort hat keinen, bevor sie gegeben ist, und eine
 * hervorgehobene wäre ein Vorschlag. Darum erscheint die Markierung erst
 * unter dem aufgelegten Finger und folgt ihm. Loslassen wählt, Wegziehen
 * bricht ab.
 *
 *   wahl      [{ wert, inhalt, gesperrt, blass }]
 *             blass: gerade nicht wählbar, behält aber seinen Platz. Keine Markierung;
 *             `waehlen` bekommt den Wert trotzdem und sagt, warum es nicht geht.
 *   waehlen   bekommt den Wert
 *   schutz    aus useTippSchutz: Ein Tipp gleich nach dem Erscheinen gilt nicht
 */

import React, { useEffect, useRef } from "react";

const WEG = 34;         // so weit darüber oder darunter gilt es nicht mehr
const RAND = 30;        // so nah am Bildschirmrand wischt das iPhone zurück

export default function Antworten({ label, klasse = "", wahl, waehlen, schutz = null }) {
  const pille = useRef(null), marke = useRef(null);
  const druck = useRef(null), bedient = useRef(0);

  /* Am Bildschirmrand holte sich das iPhone den Finger zum Zurückwischen. */
  useEffect(() => {
    const el = pille.current;
    const fest = (e) => { const x = e.touches[0]?.clientX; if ((x < RAND || x > window.innerWidth - RAND) && e.cancelable) e.preventDefault(); };
    el.addEventListener("touchstart", fest, { passive: false });
    return () => el.removeEventListener("touchstart", fest);
  }, []);

  /** Über welcher Antwort der Finger liegt, oder −1. */
  const wo = (e) => {
    const { oben, unten, plaetze } = druck.current;
    if (e.clientY < oben - WEG || e.clientY > unten + WEG) return -1;
    const i = plaetze.findIndex((p) => e.clientX < p.rechts), j = i < 0 ? plaetze.length - 1 : i;
    return wahl[j]?.gesperrt ? -1 : j;
  };
  const zeigen = (i) => {
    const d = druck.current, m = marke.current;
    if (wahl[i]?.blass) i = -1;
    if (d.i === i) return;
    const p = d.plaetze[i];
    if (p) {
      /* Sie erscheint an ihrem Platz und gleitet erst von da an. */
      m.classList.toggle("neu", d.i === -1);
      m.style.clipPath = `inset(0 ${(d.breite - p.nach).toFixed(1)}px 0 ${p.von.toFixed(1)}px round var(--ar, 31px))`;
    }
    m.classList.toggle("da", Boolean(p));
    d.i = i;
  };
  const weg = () => { druck.current = null; marke.current?.classList.remove("da"); };
  const antworten = (i) => {
    const knopf = pille.current.querySelectorAll("button")[i];
    if (!wahl[i] || wahl[i].gesperrt || (schutz && !schutz.gilt({ currentTarget: knopf }))) return;
    waehlen(wahl[i].wert);
  };

  return (
    <div ref={pille} className={"antwortpille " + klasse} role="group" aria-label={label}
      onPointerDown={(e) => {
        if (e.button || !e.isPrimary || druck.current) return;
        const r = pille.current.getBoundingClientRect(), m = marke.current.getBoundingClientRect();
        druck.current = { zeiger: e.pointerId, i: -1, oben: r.top, unten: r.bottom, breite: m.width,
          plaetze: [...pille.current.querySelectorAll("button")].map((k) => { const b = k.getBoundingClientRect(); return { rechts: b.right, von: b.left - m.left, nach: b.right - m.left }; }) };
        /* Der Klick, der auf das Loslassen folgt, träfe schon den nächsten Knopf am selben Platz. */
        if (e.pointerType === "touch") e.target.addEventListener("touchend", (t) => { if (t.cancelable) t.preventDefault(); }, { once: true, passive: false });
        try { pille.current.setPointerCapture(e.pointerId); } catch { /* schon losgelassen */ }
        zeigen(wo(e));
      }}
      onPointerMove={(e) => { if (druck.current?.zeiger === e.pointerId) zeigen(wo(e)); }}
      onPointerUp={(e) => {
        if (druck.current?.zeiger !== e.pointerId) return;
        const i = wo(e);
        weg();
        bedient.current = Date.now();
        if (i >= 0) antworten(i);
      }}
      onPointerCancel={weg}
      onContextMenu={(e) => { if (druck.current) e.preventDefault(); }}
      /* Tastatur und Vorleseprogramm bringen nur den Klick. */
      onClick={(e) => {
        const knopf = e.target.closest?.("button");
        if (knopf && Date.now() - bedient.current > 400) antworten([...pille.current.querySelectorAll("button")].indexOf(knopf));
      }}>
      <i ref={marke} className="antwort-marke" aria-hidden="true" />
      {wahl.map((w) => <button key={w.wert} type="button" disabled={w.gesperrt} aria-disabled={w.blass || undefined}>{w.inhalt}</button>)}
    </div>
  );
}
