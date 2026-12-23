/*
 * Linien nebeneinander, groß: Mit dem Finger darüber ziehen (oder mit den
 * Pfeiltasten) wählt eine; sie ist weiß und trägt einen kleinen Anker. Im
 * Stapel steht jede für eine Karte (ab 120 für mehrere), unter Fortschritt
 * für einen Tag.
 *
 *   beimZeigen  schon die Maus darüber wählt (PC)
 *   name     was man durchgeht, fürs Vorleseprogramm
 *   lote     [{ id, laenge }], Länge von 0 bis 1 (core/lote.js)
 *   wahl     Kennung der gewählten Linie
 *   merken   unter diesem Namen bleibt, wie tief alles zuletzt hing. Kommt
 *            man vom Abrufen zurück, sinken nacheinander genau die Linien,
 *            die man gekonnt hat.
 *
 * Alle Linien sind ein Bild (Lote.jsx), nur die gewählte liegt einzeln
 * darüber. Beim ersten Öffnen lässt sich das Ganze einmal herab.
 */

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { gebuendelt, HOECHSTENS } from "../core/lote.js";
import { gesunken, karteBei } from "../core/stapelseite.js";
import { Linienbild, herablassen } from "./Lote.jsx";

/** So weit muss der Finger seitlich gehen, bevor er wählt: vorher könnte er scrollen. */
const SEITLICH = 5;
/* Das Sinken nach dem Abrufen: Beginn, Abstand und längste Dauer. */
const SINKEN_AB = 1300, SINKEN_JE = 420, SINKEN_HOECHSTENS = 5000;

const zuletzt = new Map();

export default function Linienfeld({ name = "Karten durchgehen", lote, wahl, setWahl, text, aufTipp, merken = null, klasse = "", beimZeigen = false }) {
  const alles = useRef(null), flaeche = useRef(null);
  const druck = useRef(null);
  const beruehrt = useRef(false);
  const [vorher, setVorher] = useState(() => (merken && zuletzt.get(merken)) || null);
  const [je, setJe] = useState(SINKEN_JE);

  /* Beim ersten Öffnen lässt sich das Bild herab. Nach dem Abrufen hängt
     erst alles wie zuvor, dann sinkt eine nach der anderen. */
  useLayoutEffect(() => {
    const alt = merken && zuletzt.get(merken);
    if (!alt) { if (merken) herablassen(alles.current); setVorher(null); return undefined; }
    const tiefer = gesunken(alt, lote);
    setVorher(tiefer.length ? alt : null);
    const abstand = Math.min(SINKEN_JE, SINKEN_HOECHSTENS / Math.max(1, tiefer.length));
    setJe(abstand);
    const uhren = tiefer.flatMap((id, n) => [
      setTimeout(() => { if (!beruehrt.current) setWahl(id); }, SINKEN_AB + n * abstand - 60),
      setTimeout(() => setVorher((v) => { if (!v) return v; const w = new Map(v); w.delete(id); return w; }), SINKEN_AB + n * abstand),
    ]);
    return () => uhren.forEach(clearTimeout);
  }, []);
  useEffect(() => { if (merken) zuletzt.set(merken, new Map(lote.map((l) => [l.id, l.laenge]))); }, [lote, merken]);

  const n = lote.length;
  const stelle = Math.max(0, lote.findIndex((l) => l.id === wahl));
  const linien = useMemo(() => gebuendelt(vorher ? lote.map((l) => ({ ...l, laenge: Math.min(l.laenge, vorher.get(l.id) ?? 1) })) : lote, HOECHSTENS), [lote, vorher]);
  const m = linien.length;
  const platz = m === n ? stelle : linien.findIndex((l) => stelle >= l.von && stelle < l.von + l.anzahl);
  const gewaehlt = linien[platz];
  const ohneGewaehlte = useMemo(() => (_, i) => i === platz, [platz]);

  const waehlen = (e) => {
    const b = flaeche.current.getBoundingClientRect();
    beruehrt.current = true;
    setWahl(lote[karteBei((e.clientX - b.left) / b.width, n)].id);
  };
  const taste = (e) => {
    const um = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10, Home: -n, End: n }[e.key];
    if (um) { e.preventDefault(); beruehrt.current = true; setWahl(lote[Math.max(0, Math.min(n - 1, stelle + um))].id); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); aufTipp?.(); }
  };
  return (
    <div className={"linienfeld " + klasse}
      role="slider" tabIndex={0} aria-label={name} aria-valuemin={1} aria-valuemax={n} aria-valuenow={stelle + 1} aria-valuetext={text}
      onKeyDown={taste}
      onPointerDown={(e) => {
        if (e.button) return;
        druck.current = { x: e.clientX, y: e.clientY, zieht: e.pointerType === "mouse" };
        try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* egal */ }
        if (druck.current.zieht) waehlen(e);
      }}
      onPointerMove={(e) => {
        const d = druck.current;
        /* Am PC genügt es, mit der Maus darüberzufahren. */
        if (!d) { if (beimZeigen && e.pointerType === "mouse") waehlen(e); return; }
        if (!d.zieht && Math.abs(e.clientX - d.x) > SEITLICH) d.zieht = true;
        if (d.zieht) waehlen(e);
      }}
      onPointerUp={(e) => { if (druck.current && Math.abs(e.clientY - druck.current.y) < 12) waehlen(e); druck.current = null; }}
      onPointerCancel={() => { druck.current = null; }}>
      <span ref={alles} className="linien-alle">
        <span ref={flaeche} className="linien-flaeche"><Linienbild linien={linien} ohne={ohneGewaehlte} /></span>
        <i key={gewaehlt.id} style={{ "--p": m === 1 ? 0.5 : (platz / (m - 1)).toFixed(4), "--l": gewaehlt.laenge.toFixed(3), "--sinkt": je + "ms" }}>
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="3.7" r="2" /><path d="M12 5.7V19M8.6 9.2h6.8M5 12.2c.2 4.2 3 6.8 7 6.8s6.8-2.6 7-6.8" /></svg>
        </i>
      </span>
    </div>
  );
}
