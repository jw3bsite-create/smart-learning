/*
 * Eins von wenigen wählen. Die helle Markierung gleitet zum Gewählten und
 * lässt sich ziehen; gewählt wird beim Loslassen (Regel 249).
 *
 * `art="marken"` ist die Reihe, die seitlich scrollt (Stapel, Fach beim
 * Eintragen). Dort gehört der Finger dem Scrollen, die Markierung gleitet nur.
 *
 * Unter der Markierung steht die ganze Reihe noch einmal in heller Fassung,
 * so wechselt die Farbe genau an der Kante. Gezeigt wird davon ein Ausschnitt:
 * Das erste Fenster schneidet links ab, das zweite darin rechts, und die Reihe
 * selbst schiebt sich um beides zurück. So bewegt sich nur `transform`, und
 * beim Ziehen steht es unmittelbar nach der Fingerbewegung da: Die Markierung
 * sitzt genau unter dem Finger, nur der erste Abstand wird weich aufgeholt.
 */

import React, { startTransition, useEffect, useLayoutEffect, useRef, useState } from "react";
import { bewegt } from "./uebergang.js";

const AB = 6;           // ab so vielen Punkten ist es ein Zug
const RAND = 30;        // so nah am Bildschirmrand wischt das iPhone zurück
const WARTET = 700;     // ms, bis die Markierung zurückkehrt, wenn die Wahl nicht galt
/* Je Sechzigstel und je Fingerbewegung bleibt vom ersten Abstand. */
const AUFHOLEN = 0.72, JE_BEWEGUNG = 0.8;
const klemme = (x, von, bis) => Math.max(von, Math.min(bis, x));

export default function Pillen({ wahl, wert, setzen, label, className = "", art = "pillen", gesperrt = false }) {
  const reihe = useRef(null), marke = useRef(null), abbild = useRef(null);
  const zug = useRef(null), bild = useRef(0), bedient = useRef(0);
  const [hin, setHin] = useState(null);           // gewählt, aber noch nicht angekommen
  const gilt = wahl.findIndex((w) => w.wert === wert);
  const stelle = hin ?? gilt;
  const namen = wahl.map((w) => w.name).join("|");

  const plaetze = () => [...reihe.current.querySelectorAll("button")].map((k) => ({ x: k.offsetLeft, b: k.offsetWidth }));
  const breite = useRef(0);
  const legen = ({ x, b }) => {
    const links = marke.current.firstChild, rechts = links.firstChild, w = breite.current;
    links.style.transform = `translateX(${x.toFixed(2)}px)`;
    rechts.style.transform = `translateX(${(b - w).toFixed(2)}px)`;
    abbild.current.style.transform = `translateX(${(w - b - x).toFixed(2)}px)`;
  };
  const hinstellen = (i, gleiten = true) => {
    const m = marke.current, alle = plaetze(), p = alle[i];
    if (!p?.b) { m.style.display = "none"; return; }
    /* Was eben noch nicht zu sehen war, erscheint am Platz, statt hinzugleiten. */
    if (!gleiten) { m.style.display = "none"; void m.offsetWidth; }
    breite.current = reihe.current.scrollWidth;
    m.style.width = breite.current + "px";
    legen(p);
    alle.forEach((q, j) => Object.assign(abbild.current.children[j].style, { left: q.x + "px", width: q.b + "px" }));
    m.style.display = "block";
  };
  const jetzt = useRef(null);
  jetzt.current = stelle;

  useLayoutEffect(() => { if (!zug.current?.zieht) hinstellen(stelle, marke.current.style.display === "block"); }, [stelle, namen]);
  useEffect(() => { setHin(null); }, [wert]);
  useEffect(() => {
    if (hin === null) return undefined;
    const uhr = setTimeout(() => setHin(null), WARTET);
    return () => clearTimeout(uhr);
  }, [hin]);
  /* Neue Breite (gedreht, größere Schrift, Seite wieder da): an den Platz, ohne zu gleiten. */
  useEffect(() => {
    const el = reihe.current;
    let breit = el.offsetWidth;
    const waechter = new ResizeObserver(() => {
      if (el.offsetWidth === breit) return;
      breit = el.offsetWidth;
      el.classList.toggle("rollt", el.scrollWidth > el.clientWidth + 1);
      if (breit && !zug.current?.zieht) hinstellen(jetzt.current, false);
    });
    waechter.observe(el);
    el.classList.toggle("rollt", el.scrollWidth > el.clientWidth + 1);
    /* Am Bildschirmrand holte sich das iPhone den Finger zum Zurückwischen. */
    const fest = (e) => {
      const x = e.touches[0]?.clientX;
      if (!zug.current || (x > RAND && x < window.innerWidth - RAND) || !e.cancelable) return;
      e.preventDefault();
      zug.current.fest = true;
    };
    el.addEventListener("touchstart", fest, { passive: false });
    return () => { waechter.disconnect(); el.removeEventListener("touchstart", fest); cancelAnimationFrame(bild.current); };
  }, []);

  const waehlen = (i) => {
    if (gesperrt || !wahl[i]) return;
    /* Blass: gerade nicht wählbar. Die Markierung bleibt, `setzen` sagt, warum. */
    if (wahl[i].blass) { hinstellen(stelle); setzen(wahl[i].wert); return; }
    hinstellen(i);
    if (i === stelle) return;
    setHin(i);
    startTransition(() => setzen(wahl[i].wert));
  };

  function malen(z) {
    const m = klemme(z.ziel + z.rest, z.mitten[0], z.mitten[z.mitten.length - 1]);
    let i = 0;
    while (i < z.mitten.length - 2 && m > z.mitten[i + 1]) i += 1;
    const t = z.mitten.length < 2 ? 0 : klemme((m - z.mitten[i]) / (z.mitten[i + 1] - z.mitten[i]), 0, 1);
    const b = z.p[i].b + ((z.p[i + 1] ?? z.p[i]).b - z.p[i].b) * t;
    legen({ x: m - b / 2, b });
  }
  /* Hält der Finger still, holt sie den Rest auf; danach zeichnet nur noch der Finger. */
  function lauf(zeit) {
    const z = zug.current;
    if (!z?.zieht || !z.rest) return;
    const n = klemme((zeit - (z.zuletzt || zeit - 16.7)) / 16.7, 0.2, 3);
    z.zuletzt = zeit;
    z.rest = Math.abs(z.rest) < 0.3 ? 0 : z.rest * AUFHOLEN ** n;
    malen(z);
    bild.current = requestAnimationFrame(lauf);
  }
  const naechste = (z) => z.mitten.reduce((best, m, i) => (Math.abs(m - z.ziel) < Math.abs(z.mitten[best] - z.ziel) ? i : best), 0);

  function enden(waehlt) {
    const z = zug.current;
    zug.current = null;
    if (!z?.zieht) return;
    cancelAnimationFrame(bild.current);
    reihe.current.classList.remove("im-zug");
    void marke.current.offsetWidth;                // von hier aus gleitet sie weiter
    bedient.current = Date.now();
    if (waehlt) waehlen(naechste(z)); else hinstellen(stelle);
  }

  const griffe = art !== "pillen" || gesperrt ? {} : {
    onPointerDown: (e) => {
      const el = reihe.current;
      if (e.button || !e.isPrimary || el.scrollWidth > el.clientWidth + 1) return;
      zug.current = { zeiger: e.pointerId, x: e.clientX, y: e.clientY, i: [...el.querySelectorAll("button")].indexOf(e.target.closest?.("button")) };
    },
    onPointerMove: (e) => {
      const z = zug.current;
      if (!z || z.zeiger !== e.pointerId) return;
      if (!z.zieht) {
        const dx = Math.abs(e.clientX - z.x);
        if (dx < AB || dx < Math.abs(e.clientY - z.y)) return;
        const el = reihe.current, p = plaetze(), mitten = p.map((q) => q.x + q.b / 2);
        Object.assign(z, { zieht: true, p, mitten, links: el.getBoundingClientRect().left });
        const soll = klemme(e.clientX - z.links, mitten[0], mitten[mitten.length - 1]);
        z.rest = bewegt() ? mitten[Math.max(0, stelle)] - soll : 0;
        el.classList.add("im-zug");
        marke.current.style.display = "block";
        try { el.setPointerCapture(e.pointerId); } catch { /* schon losgelassen */ }
        bild.current = requestAnimationFrame(lauf);
      } else z.rest *= JE_BEWEGUNG;
      z.ziel = klemme(e.clientX - z.links, z.mitten[0], z.mitten[z.mitten.length - 1]);
      malen(z);
    },
    onPointerUp: () => {
      const z = zug.current;
      /* Am Rand ist der Klick unterbunden, dort zählt das Loslassen. */
      if (z && !z.zieht && z.fest && z.i >= 0) { zug.current = null; bedient.current = Date.now(); waehlen(z.i); return; }
      enden(true);
    },
    onPointerCancel: () => enden(false),
    onContextMenu: (e) => { if (zug.current) e.preventDefault(); },
  };

  return (
    <div ref={reihe} className={(art === "pillen" ? "pillen " : "marken ") + className} role="group" aria-label={label} {...griffe}>
      <span ref={marke} className="wahl-marke" aria-hidden="true"><span><span><span ref={abbild}>
        {wahl.map((w) => <i key={String(w.wert)} data-name={w.name} />)}
      </span></span></span></span>
      {wahl.map((w, i) => (
        <button key={String(w.wert)} type="button" className={art === "pillen" ? "pille" : "marke-wahl"} aria-pressed={i === stelle} disabled={gesperrt} aria-disabled={w.blass || undefined}
          onClick={() => { if (Date.now() - bedient.current > 400) waehlen(i); }}>{w.name}</button>
      ))}
    </div>
  );
}
