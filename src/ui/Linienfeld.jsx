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
 */

import React, { useEffect, useMemo, useRef, useState } from "react";
import { gebuendelt, HOECHSTENS } from "../core/lote.js";
import { gesunken, karteBei } from "../core/stapelseite.js";

const RAND = 30, RAND_PC = 40;
/** So weit muss der Finger seitlich gehen, bevor er wählt: vorher könnte er scrollen. */
const SEITLICH = 5;
/* Das Sinken nach dem Abrufen: Beginn, Abstand und längste Dauer. */
const SINKEN_AB = 1300, SINKEN_JE = 420, SINKEN_HOECHSTENS = 5000;
/** So lange bleibt eine entfernte Linie, um sich nach oben zurückzuziehen. */
const GEHEN_MS = 800;

const zuletzt = new Map();

/* Wie `lote`, dazu die gerade entfernten mit Länge null an ihrer Stelle. */
function useGehende(lote) {
  const alt = useRef(lote);
  const [, neuZeichnen] = useState(0);
  const da = new Set(lote.map((l) => l.id));
  const gehen = alt.current.length <= HOECHSTENS ? alt.current.map((l, i) => ({ ...l, platz: i })).filter((l) => !da.has(l.id)) : [];
  useEffect(() => {
    if (!gehen.length) { alt.current = lote; return undefined; }
    const t = setTimeout(() => { alt.current = lote; neuZeichnen((n) => n + 1); }, GEHEN_MS);
    return () => clearTimeout(t);
  }, [lote]);
  return gehen;
}

export default function Linienfeld({ name = "Karten durchgehen", lote, wahl, setWahl, text, aufTipp, merken = null, klasse = "", beimZeigen = false }) {
  const feld = useRef(null);
  const druck = useRef(null);
  const beruehrt = useRef(false);
  const [vorher, setVorher] = useState(() => zuletzt.get(merken) || null);
  const gehen = useGehende(lote);
  const [steht, setSteht] = useState(false);
  useEffect(() => { const t = requestAnimationFrame(() => setSteht(true)); return () => cancelAnimationFrame(t); }, []);

  /* Nach dem Abrufen: erst wie zuvor, dann sinkt eine nach der anderen. */
  useEffect(() => {
    const tiefer = gesunken(vorher, lote);
    if (vorher && !tiefer.length) setVorher(null);
    const je = Math.min(SINKEN_JE, SINKEN_HOECHSTENS / Math.max(1, tiefer.length));
    const uhren = tiefer.flatMap((id, n) => [
      setTimeout(() => { if (!beruehrt.current) setWahl(id); }, SINKEN_AB + n * je - 60),
      setTimeout(() => setVorher((v) => { if (!v) return v; const w = new Map(v); w.delete(id); return w; }), SINKEN_AB + n * je),
    ]);
    return () => uhren.forEach(clearTimeout);
  }, []);
  useEffect(() => { if (merken) zuletzt.set(merken, new Map(lote.map((l) => [l.id, l.laenge]))); }, [lote, merken]);

  const n = lote.length;
  const stelle = Math.max(0, lote.findIndex((l) => l.id === wahl));
  const linien = useMemo(() => gebuendelt(lote, HOECHSTENS), [lote]);
  const viele = n > HOECHSTENS;
  const m = linien.length;
  const laenge = (l) => (!steht && !vorher ? 0 : Math.min(l.laenge, vorher?.get(l.id) ?? 1));
  /* Immer in derselben Reihenfolge im Dokument, sonst rissen die Übergänge ab,
     wenn sich nur der Platz ändert. */
  const gezeichnet = useMemo(() => {
    const alle = linien.map((l, i) => ({ ...l, platz: i, an: viele ? stelle >= l.von && stelle < l.von + l.anzahl : i === stelle }));
    return viele ? alle : [...alle, ...gehen.map((l) => ({ ...l, laenge: 0, geht: true }))].sort((a, b) => (a.id < b.id ? -1 : 1));
  }, [linien, stelle, viele, gehen.length]);

  const waehlen = (e) => {
    const b = feld.current.getBoundingClientRect();
    beruehrt.current = true;
    const rand = beimZeigen ? RAND_PC : RAND;
    setWahl(lote[karteBei((e.clientX - b.left - rand) / (b.width - 2 * rand), n)].id);
  };
  const taste = (e) => {
    const um = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10, Home: -n, End: n }[e.key];
    if (um) { e.preventDefault(); beruehrt.current = true; setWahl(lote[Math.max(0, Math.min(n - 1, stelle + um))].id); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); aufTipp?.(); }
  };
  return (
    <div ref={feld} className={"linienfeld " + klasse + (m > 60 ? " viele" : m > 30 ? " mehrere" : "") + (viele ? " buendel" : "")}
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
      {gezeichnet.map((l) => (
        <i key={l.id} className={(l.an ? "an" : "") + (l.geht ? " geht" : "")}
          style={{ "--p": m === 1 ? 0.5 : (Math.min(l.platz, m - 1) / (m - 1)).toFixed(4), "--l": laenge(l).toFixed(3) }}>
          {l.an && <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="3.7" r="2" /><path d="M12 5.7V19M8.6 9.2h6.8M5 12.2c.2 4.2 3 6.8 7 6.8s6.8-2.6 7-6.8" /></svg>}
        </i>))}
    </div>
  );
}
