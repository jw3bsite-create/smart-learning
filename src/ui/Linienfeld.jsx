/*
 * Linien nebeneinander, groß: Mit dem Finger darüber ziehen (oder mit den
 * Pfeiltasten) wählt eine; sie ist weiß und trägt einen kleinen Anker. Im
 * Stapel steht jede für eine Karte (ab 120 für mehrere), unter Fortschritt
 * für einen Tag.
 *
 *   beimZeigen  schon die Maus darüber wählt (PC)
 *   name     was man durchgeht, fürs Vorleseprogramm
 *   lote     [{ id, laenge }], Länge von 0 bis 1 (core/lote.js)
 *   stelle   die gewählte Linie (stelle.js); `ersatz` gilt, solange sie keine
 *            oder eine nennt, die es nicht mehr gibt
 *   text     (id) => was daran steht, fürs Vorleseprogramm
 *   merken   unter diesem Namen bleibt, wie tief alles zuletzt hing. Kommt
 *            man vom Abrufen zurück, sinken nacheinander genau die Linien,
 *            die man gekonnt hat.
 *
 * Alle Linien sind ein Bild (Lote.jsx), nur die gewählte liegt darüber.
 * Wandert der Finger, zeichnet `malen` unmittelbar: die alte Linie wieder
 * ein, die neue aus, und die weiße an ihren Platz. React und die Seite haben
 * damit nichts zu tun (Regel 257). Beim ersten Öffnen lässt sich das Ganze
 * einmal herab.
 */

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { gebuendelt, HOECHSTENS } from "../core/lote.js";
import { gesunken, karteBei } from "../core/stapelseite.js";
import { useStets } from "./bedienung.js";
import { Linienbild, herablassen } from "./Lote.jsx";

/** So weit muss der Finger seitlich gehen, bevor er wählt: vorher könnte er scrollen. */
const SEITLICH = 5;
/* Das Sinken nach dem Abrufen: Beginn, Abstand und längste Dauer. */
const SINKEN_AB = 1300, SINKEN_JE = 420, SINKEN_HOECHSTENS = 5000;

const zuletzt = new Map();

export default function Linienfeld({ name = "Karten durchgehen", lote, stelle, ersatz, text, aufTipp, merken = null, klasse = "", beimZeigen = false }) {
  const feld = useRef(null), alles = useRef(null), flaeche = useRef(null), marke = useRef(null);
  const druck = useRef(null), masse = useRef(null), gezeigt = useRef({});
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
      setTimeout(() => { if (!beruehrt.current) stelle.setzen(id); }, SINKEN_AB + n * abstand - 60),
      setTimeout(() => setVorher((v) => { if (!v) return v; const w = new Map(v); w.delete(id); return w; }), SINKEN_AB + n * abstand),
    ]);
    return () => uhren.forEach(clearTimeout);
  }, []);
  useEffect(() => { if (merken) zuletzt.set(merken, new Map(lote.map((l) => [l.id, l.laenge]))); }, [lote, merken]);

  const n = lote.length;
  const linien = useMemo(() => gebuendelt(vorher ? lote.map((l) => ({ ...l, laenge: Math.min(l.laenge, vorher.get(l.id) ?? 1) })) : lote, HOECHSTENS), [lote, vorher]);
  const m = linien.length;
  const nummer = () => {
    const i = lote.findIndex((l) => l.id === stelle.wert());
    return i >= 0 ? i : Math.max(0, lote.findIndex((l) => l.id === ersatz));
  };

  const malen = useStets(() => {
    const i = nummer(), platz = m === n ? i : linien.findIndex((l) => i >= l.von && i < l.von + l.anzahl);
    const l = linien[platz], g = gezeigt.current, w = marke.current, bild = flaeche.current.firstChild;
    feld.current.setAttribute("aria-valuenow", i + 1);
    feld.current.setAttribute("aria-valuetext", text(lote[i].id));
    if (g.platz === platz && g.linien === linien) return;
    for (const alt of bild.querySelectorAll("[data-weg]")) alt.removeAttribute("data-weg");
    for (const neu of [bild.children[1 + 2 * platz], bild.children[2 + 2 * platz]]) neu.setAttribute("data-weg", "");
    /* Dieselbe Linie, jetzt länger: Sie sinkt. Eine andere steht gleich da. */
    w.classList.toggle("sinkt", g.id === l.id && g.laenge !== l.laenge);
    w.style.transform = `translateX(${m === 1 ? 50 : ((100 * platz) / (m - 1)).toFixed(3)}%)`;
    w.firstChild.style.transform = `scaleY(${l.laenge.toFixed(3)})`;
    w.lastChild.style.transform = `translateY(calc(${l.laenge.toFixed(3)} * var(--tief))) scale(0.86)`;
    gezeigt.current = { platz, linien, id: l.id, laenge: l.laenge };
  });
  useLayoutEffect(malen);
  useLayoutEffect(() => stelle.hoeren(malen), [stelle]);

  const messen = () => { const b = flaeche.current.getBoundingClientRect(); masse.current = { links: b.left, breite: b.width }; };
  const waehlen = (e) => {
    if (!masse.current) messen();
    beruehrt.current = true;
    stelle.setzen(lote[karteBei((e.clientX - masse.current.links) / masse.current.breite, n)].id);
  };
  const taste = (e) => {
    const um = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10, Home: -n, End: n }[e.key];
    if (um) { e.preventDefault(); beruehrt.current = true; stelle.setzen(lote[Math.max(0, Math.min(n - 1, nummer() + um))].id); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); aufTipp?.(); }
  };
  return (
    <div ref={feld} className={"linienfeld " + klasse}
      role="slider" tabIndex={0} aria-label={name} aria-valuemin={1} aria-valuemax={n}
      onKeyDown={taste}
      onPointerEnter={messen}
      onPointerDown={(e) => {
        if (e.button) return;
        messen();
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
        <span ref={flaeche} className="linien-flaeche"><Linienbild linien={linien} einzeln /></span>
        <i ref={marke} style={{ "--sinkt": je + "ms" }}>
          <b />
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="3.7" r="2" /><path d="M12 5.7V19M8.6 9.2h6.8M5 12.2c.2 4.2 3 6.8 7 6.8s6.8-2.6 7-6.8" /></svg>
        </i>
      </span>
    </div>
  );
}
