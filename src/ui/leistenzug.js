/*
 * Tippen, Halten und Ziehen auf der Leiste (Regel 248).
 *
 * Am Telefon folgt die Markierung dem Finger, sobald er sich bewegt. Über
 * Abrufen zieht sie sich zum Kreis zusammen, und der Anker hängt daran und
 * pendelt. Gewechselt wird erst beim Loslassen; weit nach oben gezogen kehrt
 * sie zurück, und nichts geschieht.
 *
 * Solange gezogen wird, stehen die Lagen unmittelbar an den Elementen, ein
 * Bild nach dem anderen. Danach übernimmt wieder das Stilblatt: Dessen
 * Bewegungen laufen auch weiter, während die neue Seite entsteht.
 */

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { bewegt } from "./uebergang.js";

const HALTEN = 450;      // so lange gedrückt öffnet der Anker seine Auswahl
const AB = 7;            // ab so vielen Punkten ist es ein Zug
const HOCH = 80;         // so weit über der Leiste gilt er als abgebrochen
const ANKER = 2, LETZTER = 4;
const klemme = (x, von, bis) => Math.max(von, Math.min(bis, x));
const mische = (a, b, t) => a + (b - a) * t;

export function useLeistenzug({ ort, oeffnen, halten }) {
  const leiste = useRef(null), schiene = useRef(null);
  const [unter, setUnter] = useState(null);
  const [zieht, setZieht] = useState(false);
  const zug = useRef(null), bild = useRef(0), bedient = useRef(0);

  /* Der Finger gehört der Leiste: kein Zurückwischen vom Rand, kein
     Textmenü, kein Klick hinterher. Dafür muss der Horcher eingreifen dürfen,
     das kann React nicht zusagen. */
  useEffect(() => {
    const el = leiste.current;
    const fest = (e) => { if (e.cancelable) e.preventDefault(); };
    el.addEventListener("touchstart", fest, { passive: false });
    return () => { el.removeEventListener("touchstart", fest); cancelAnimationFrame(bild.current); clearTimeout(zug.current?.uhr); };
  }, []);

  const teile = () => {
    const el = leiste.current;
    return { schiene: schiene.current, marke: el.querySelector(".reiter-marke"), kreis: el.querySelector(".marke-kreis"),
      anker: el.querySelector(".reiter.abruf"), senken: el.querySelector(".anker-senken"), schwung: el.querySelector(".anker-schwung") };
  };

  function zeichnen(z, tempo) {
    const { t, breite } = z, d = Math.abs(z.u - ANKER);
    const k = 1 - klemme((d - 0.12) / 0.5, 0, 1), kk = k * k * (3 - 2 * k);
    const dehnung = z.ruhig ? 0 : Math.min(0.12, Math.abs(tempo) * 0.006) * (1 - kk);
    t.schiene.style.transform = `translateX(${(z.u * 100).toFixed(2)}%)`;
    t.marke.style.transform = `translateY(${(-10 * kk).toFixed(2)}px) scale(${(mische(1, 36 / breite, kk) * (1 + dehnung) * (1 + 0.03 * (1 - kk))).toFixed(4)}, ${(mische(1, 36 / 58, kk) * (1 - dehnung / 2) * (1 + 0.03 * (1 - kk))).toFixed(4)})`;
    t.marke.style.opacity = (1 - kk).toFixed(3);
    t.kreis.style.transform = `scale(${mische(1.5, 1, kk).toFixed(4)})`;
    t.kreis.style.opacity = kk.toFixed(3);
    t.anker.classList.toggle("voll", kk > 0.55);
    if (t.senken) t.senken.style.transform = `translateY(${z.tief.toFixed(2)}px)`;
    if (t.schwung) t.schwung.style.transform = `rotate(${z.winkel.toFixed(2)}deg)`;
  }

  function lauf(jetzt) {
    const z = zug.current;
    if (!z?.zieht) return;
    /* Gerechnet in Sechzigsteln, damit es an schnellen Bildschirmen gleich läuft. */
    const n = klemme((jetzt - (z.zuletzt || jetzt - 16.7)) / 16.7, 0.2, 3);
    z.zuletzt = jetzt;
    const vorher = z.u;
    z.u = z.ruhig ? z.ziel : z.u + (z.ziel - z.u) * (1 - Math.pow(0.58, n));
    const tempo = ((z.u - vorher) * z.breite) / n;
    const auf = !z.hoch && Math.abs(z.u - ANKER) < 0.5;
    if (auf && !z.war && !z.ruhig) z.schwung += tempo > 0 ? -1.1 : 1.1;
    z.war = auf;
    z.tief += ((auf ? 3.2 : 0) - z.tief) * (1 - Math.pow(0.8, n));
    if (!z.ruhig) {
      z.schwung += (-z.winkel * 0.022 - z.schwung * 0.045 - (auf ? tempo * 0.09 : 0)) * n;
      z.winkel = klemme(z.winkel + z.schwung * n, -9, 9);
    }
    zeichnen(z, tempo);
    bild.current = requestAnimationFrame(lauf);
  }

  function beginnen(e, g) {
    const el = leiste.current, r = el.getBoundingClientRect(), t = teile();
    clearTimeout(g.uhr);
    const breite = (r.width - 10) / 5;
    Object.assign(g, { zieht: true, t, breite, links: r.left + 5, oben: r.top, u: ort, ziel: ort, tief: 0, winkel: 0, schwung: 0, ruhig: !bewegt() });
    try { el.setPointerCapture(e.pointerId); } catch { /* schon losgelassen */ }
    setZieht(true);
    bild.current = requestAnimationFrame(lauf);
  }

  /* Das Stilblatt übernimmt: von dort, wo die Marke gerade steht, zum Ziel. */
  function enden(g, wohin) {
    cancelAnimationFrame(bild.current);
    zug.current = null;
    bedient.current = Date.now();
    flushSync(() => { setUnter(null); setZieht(false); if (wohin !== null) oeffnen(wohin); });
    for (const el of [g.t.schiene, g.t.marke, g.t.kreis, g.t.senken, g.t.schwung]) if (el) { el.style.transform = ""; el.style.opacity = ""; }
    g.t.anker.classList.remove("voll");
  }

  /* Gehalten: Bis der Finger losgelassen ist, gilt kein Tipp mehr, auch wenn
     er inzwischen über dem Blatt liegt. */
  const auswaehlen = () => {
    zug.current = null;
    bedient.current = Infinity;
    setUnter(null);
    const frei = () => { bedient.current = Date.now(); for (const art of ["pointerup", "pointercancel"]) window.removeEventListener(art, frei, true); };
    for (const art of ["pointerup", "pointercancel"]) window.addEventListener(art, frei, true);
    halten();
  };

  const griffe = {
    onPointerDown: (e) => {
      if (e.button || zug.current) return;
      const knopf = e.target.closest?.(".reiter");
      if (!knopf) return;
      const i = Number(knopf.dataset.i);
      const g = zug.current = { zeiger: e.pointerId, x: e.clientX, y: e.clientY, i, flach: !window.matchMedia("(min-width: 861px)").matches };
      setUnter(i);
      if (i === ANKER) g.uhr = setTimeout(() => { if (zug.current === g) auswaehlen(); }, HALTEN);
    },
    onPointerMove: (e) => {
      const g = zug.current;
      if (!g || g.zeiger !== e.pointerId) return;
      if (!g.zieht) {
        if (Math.hypot(e.clientX - g.x, e.clientY - g.y) < AB) return;
        if (!g.flach) return;
        beginnen(e, g);
      }
      g.hoch = e.clientY < g.oben - HOCH;
      g.ziel = g.hoch ? ort : klemme((e.clientX - g.links) / g.breite - 0.5, 0, LETZTER);
      setUnter(g.hoch ? null : Math.round(g.ziel));
    },
    onPointerUp: (e) => {
      const g = zug.current;
      if (!g || g.zeiger !== e.pointerId) return;
      if (g.zieht) { enden(g, g.hoch ? null : Math.round(g.ziel)); return; }
      clearTimeout(g.uhr);
      zug.current = null;
      setUnter(null);
      /* Die Maus bringt ihren Klick mit; der des Fingers ist oben unterbunden. */
      if (e.pointerType === "mouse") return;
      bedient.current = Date.now();
      if (Math.abs(e.clientY - g.y) < 40) oeffnen(g.i);
    },
    onPointerCancel: () => {
      const g = zug.current;
      if (!g) return;
      clearTimeout(g.uhr);
      if (g.zieht) enden(g, null); else { zug.current = null; setUnter(null); }
    },
    onPointerLeave: (e) => { const g = zug.current; if (g && !g.zieht && e.pointerType === "mouse") { clearTimeout(g.uhr); zug.current = null; setUnter(null); } },
    onClick: (e) => {
      const knopf = e.target.closest?.(".reiter");
      if (!knopf || bedient.current === Infinity || Date.now() - bedient.current < 600) return;
      oeffnen(Number(knopf.dataset.i));
    },
    onContextMenu: (e) => {
      e.preventDefault();
      /* Rechtsklick auf den Anker: dieselbe Auswahl wie beim Halten. */
      if (e.target.closest?.(".reiter.abruf") && !zug.current?.zieht && bedient.current !== Infinity) { clearTimeout(zug.current?.uhr); zug.current = null; setUnter(null); halten(); }
    },
    onKeyDown: (e) => { if (e.key === "Enter" && e.shiftKey && e.target.closest?.(".reiter.abruf")) { e.preventDefault(); halten(); } },
  };
  return { leiste, schiene, griffe, unter, zieht };
}
