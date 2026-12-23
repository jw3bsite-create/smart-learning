/*
 * Tippen, Halten und Ziehen auf der Leiste (Regel 248).
 *
 * Am Telefon sitzt die Markierung beim Ziehen genau unter dem Finger. Nahe am
 * Anker wächst ein Hals zu ihm, dann umschließt sie ihn und wird mint; er
 * hängt daran und pendelt. Gewechselt wird erst beim Loslassen; weit nach oben
 * gezogen kehrt sie zurück, und nichts geschieht. Form und Farbe rechnet
 * core/leistenform.js.
 *
 * Gezeichnet wird unmittelbar bei der Fingerbewegung, an React vorbei, und nur
 * mit Stilen, die nichts neu setzen: Umriss (`clip-path`), Farbe, `transform`.
 * Darum trägt die Leiste ihre Lage in `data-`Angaben, die React nicht kennt.
 */

import { useLayoutEffect, useRef } from "react";
import { ankerMitte, gleitetNur, leistenForm, leistenMasse, platzVon, reiterBei } from "../core/leistenform.js";
import { bewegt } from "./uebergang.js";

const HALTEN = 450;      // so lange gedrückt öffnet der Anker seine Auswahl
const AB = 7;            // ab so vielen Punkten ist es ein Zug
const HOCH = 80;         // so weit über der Leiste gilt er als abgebrochen
const ANKER = 2, LETZTER = 4;
/* Je Sechzigstel bleibt vom Abstand: beim Gleiten, beim Aufholen, und beim Aufholen je Fingerbewegung. */
const GLEITEN = 0.76, AUFHOLEN = 0.72, JE_BEWEGUNG = 0.8;
const GLEITET = 340;     // ms, danach ist vom Abstand nichts mehr zu sehen
const BILD = 1000 / 60;
const PC = "(min-width: 861px)";
const klemme = (x, von, bis) => Math.max(von, Math.min(bis, x));

export function useLeistenzug({ ort, oeffnen, halten }) {
  const leiste = useRef(null), form = useRef(null), kreis = useRef(null);
  const zug = useRef(null), bedient = useRef(0);
  /* Wo die Markierung steht (`stelle`) und hinwill (`ziel`), dazu das Pendel. */
  const lage = useRef({ m: null, stelle: 0, ziel: 0, rest: 0, tempo: 0, tief: 0, winkel: 0, schwung: 0, war: false, bild: 0, flug: null, alt: new WeakMap() });
  const dort = useRef(ort);
  dort.current = ort;

  /* -------------------------------- Zeichnen ------------------------------- */
  /* Was schon so dasteht, bekommt der Browser nicht noch einmal. */
  const setze = (el, was, wert) => {
    if (!el) return;
    const { alt } = lage.current;
    if (!alt.has(el)) alt.set(el, {});
    if (alt.get(el)[was] === wert) return;
    alt.get(el)[was] = wert;
    el.style[was] = wert;
  };
  function malen() {
    const l = lage.current, f = leistenForm(l.stelle, l.m, { tempo: l.tempo, gezogen: Boolean(zug.current?.zieht) });
    const farbe = f.mint ? `color-mix(in srgb, var(--akzent) ${(f.mint * 100).toFixed(1)}%, var(--gewaehlt))` : "var(--gewaehlt)";
    setze(form.current, "clipPath", `path("${f.umriss}")`);
    setze(form.current, "background", farbe);
    setze(kreis.current, "background", !f.ruhe ? "" : f.ruhe === 1 ? farbe : `color-mix(in srgb, ${farbe} ${(f.ruhe * 100).toFixed(1)}%, var(--ankerkreis))`);
    leiste.current.toggleAttribute("data-voll", f.mint > 0.55);
  }
  /** Der Reiter unter dem Finger hebt sich, oder keiner (`null`). */
  const heben = (i) => {
    const l = lage.current;
    if (l.unter === i) return;
    l.unter = i;
    for (const k of leiste.current.querySelectorAll(".reiter")) k.toggleAttribute("data-unter", Number(k.dataset.i) === i);
  };
  const pendel = () => {
    const l = lage.current, { senken, schwung } = zug.current.teile;
    setze(senken, "transform", `translateY(${l.tief.toFixed(2)}px)`);
    setze(schwung, "transform", `rotate(${l.winkel.toFixed(2)}deg)`);
  };

  /* -------------------------------- Bewegen -------------------------------- */
  /** Wo sie gerade zu sehen ist, auch wenn der Browser sie noch schiebt. */
  const anhalten = () => {
    const l = lage.current;
    cancelAnimationFrame(l.bild);
    l.bild = 0;
    if (!l.flug) return;
    if (l.flug.playState === "running") {
      const t = new DOMMatrixReadOnly(getComputedStyle(form.current).transform);
      l.stelle += l.m.senkrecht ? t.m42 : t.m41;
    }
    l.flug.cancel();
    l.flug = null;
  };
  function lauf(jetzt) {
    const l = lage.current, g = zug.current, zieht = Boolean(g?.zieht);
    /* Gerechnet in Sechzigsteln, damit es an schnellen Bildschirmen gleich läuft. */
    const n = klemme((jetzt - (l.zeit || jetzt - BILD)) / BILD, 0.2, zieht ? 3 : 30);
    l.zeit = jetzt;
    if (zieht) {
      l.rest = Math.abs(l.rest) < 0.3 ? 0 : l.rest * AUFHOLEN ** n;
      l.stelle = l.ziel + l.rest;
    } else l.stelle = l.ziel + (l.stelle - l.ziel) * GLEITEN ** n;
    l.tempo = g?.ruhig ? 0 : (l.stelle - l.gemalt) / n;
    l.gemalt = l.stelle;
    if (zieht) {
      const auf = !g.hoch && Math.abs(l.ziel - platzVon(ANKER, l.m)) < l.m.schritt / 2;
      if (!g.ruhig) {
        if (auf && !l.war) l.schwung += l.tempo >= 0 ? -1.1 : 1.1;
        l.schwung += (-l.winkel * 0.022 - l.schwung * 0.045 - (auf ? l.tempo * 0.09 : 0)) * n;
        l.winkel = klemme(l.winkel + l.schwung * n, -9, 9);
      }
      l.tief += ((auf ? 3.2 : 0) - l.tief) * (1 - 0.8 ** n);
      l.war = auf;
      pendel();
    } else if (Math.abs(l.ziel - l.stelle) < 0.2) { l.bild = 0; ruhen(); return; }
    /* Ist der Anker hinter ihr, schiebt der Browser den Rest allein: Das läuft weiter, während die neue Seite entsteht. */
    else if (gleitetNur(l.stelle, l.ziel, l.m)) { l.bild = 0; schieben(); return; }
    malen();
    l.bild = requestAnimationFrame(lauf);
  }
  const loslaufen = () => { const l = lage.current; l.zeit = 0; l.gemalt = l.stelle; l.bild = requestAnimationFrame(lauf); };
  const ruhen = () => { const l = lage.current; l.stelle = l.ziel; l.tempo = 0; malen(); };
  function schieben() {
    const l = lage.current, weit = l.stelle - l.ziel, achse = l.m.senkrecht ? "Y" : "X";
    ruhen();
    const n = 12;
    l.flug = form.current.animate(Array.from({ length: n + 1 }, (_, i) => ({
      transform: `translate${achse}(${(i === n ? 0 : weit * GLEITEN ** ((i / n) * (GLEITET / BILD))).toFixed(2)}px)` })), { duration: GLEITET });
  }
  function gleiten(i) {
    const l = lage.current, ziel = platzVon(i, l.m);
    if (ziel === l.ziel && !l.rest && (l.bild || l.flug?.playState === "running" || l.stelle === ziel)) return;
    anhalten();
    l.ziel = ziel; l.rest = 0;
    if (!bewegt() || Math.abs(l.stelle - ziel) < 0.5) ruhen();
    else if (gleitetNur(l.stelle, ziel, l.m)) schieben();
    else loslaufen();
  }

  /* Wie breit die Leiste ist, wird beim Einhängen und nach dem Drehen gemessen, nie im Zug. */
  useLayoutEffect(() => {
    const el = leiste.current;
    const messen = () => {
      const l = lage.current, senkrecht = window.matchMedia(PC).matches, breite = el.offsetWidth;
      if (!breite || (l.m && l.breite === breite && l.m.senkrecht === senkrecht)) return;
      anhalten();
      Object.assign(l, { breite, m: leistenMasse(breite, senkrecht), rest: 0 });
      l.ziel = platzVon(dort.current, l.m);
      const [x, y] = ankerMitte(l.m);
      Object.assign(kreis.current.style, { left: x + "px", top: y + "px" });
      ruhen();
    };
    messen();
    const auge = new ResizeObserver(messen);
    auge.observe(el);
    /* Der Finger gehört der Leiste: kein Zurückwischen vom Rand, kein
       Textmenü, kein Klick hinterher. Dafür muss der Horcher eingreifen dürfen,
       das kann React nicht zusagen. */
    const fest = (e) => { if (e.cancelable) e.preventDefault(); };
    el.addEventListener("touchstart", fest, { passive: false });
    return () => { auge.disconnect(); el.removeEventListener("touchstart", fest); anhalten(); clearTimeout(zug.current?.uhr); };
  }, []);
  useLayoutEffect(() => { if (lage.current.m && !zug.current?.zieht) gleiten(ort); }, [ort]);

  /* --------------------------------- Finger -------------------------------- */
  function beginnen(e, g) {
    const el = leiste.current, l = lage.current;
    clearTimeout(g.uhr);
    anhalten();
    Object.assign(g, { zieht: true, ruhig: !bewegt(), teile: { senken: el.querySelector(".anker-senken"), schwung: el.querySelector(".anker-schwung") } });
    Object.assign(l, { tief: 0, winkel: 0, schwung: 0, war: false, tempo: 0 });
    try { el.setPointerCapture(e.pointerId); } catch { /* schon losgelassen */ }
    el.toggleAttribute("data-zieht", true);
    loslaufen();
  }
  function folgen(e, g) {
    const l = lage.current, neu = l.ziel, hoch = e.clientY < g.oben - HOCH;
    const ziel = platzVon(0, l.m) > e.clientX - g.links ? platzVon(0, l.m) : Math.min(platzVon(LETZTER, l.m), e.clientX - g.links);
    l.ziel = hoch ? platzVon(dort.current, l.m) : ziel;
    /* Der erste Abstand, beim Aufsetzen oder beim Wegziehen nach oben, wird weich aufgeholt. */
    if (!g.folgt || g.hoch !== hoch) l.rest = g.ruhig ? 0 : l.stelle - l.ziel;
    else if (neu !== l.ziel) l.rest *= JE_BEWEGUNG;
    g.folgt = true;
    g.hoch = hoch;
    l.stelle = l.ziel + l.rest;
    malen();
    heben(hoch ? null : reiterBei(l.ziel, l.m, LETZTER));
  }

  /* Von dort, wo die Markierung gerade steht, gleitet sie zum Ziel; das Pendel übernimmt wieder das Stilblatt. */
  function enden(g, wohin) {
    zug.current = null;
    bedient.current = Date.now();
    heben(null);
    leiste.current.toggleAttribute("data-zieht", false);
    for (const el of Object.values(g.teile)) setze(el, "transform", "");
    lage.current.ziel = NaN;
    gleiten(wohin ?? dort.current);
    if (wohin !== null) oeffnen(wohin);
  }

  /* Gehalten: Bis der Finger losgelassen ist, gilt kein Tipp mehr, auch wenn
     er inzwischen über dem Blatt liegt. */
  const auswaehlen = () => {
    zug.current = null;
    bedient.current = Infinity;
    heben(null);
    const frei = () => { bedient.current = Date.now(); for (const art of ["pointerup", "pointercancel"]) window.removeEventListener(art, frei, true); };
    for (const art of ["pointerup", "pointercancel"]) window.addEventListener(art, frei, true);
    halten();
  };
  const loslassen = () => { clearTimeout(zug.current?.uhr); zug.current = null; heben(null); };

  const griffe = {
    onPointerDown: (e) => {
      if (e.button || zug.current) return;
      const knopf = e.target.closest?.(".reiter");
      if (!knopf) return;
      const i = Number(knopf.dataset.i), r = leiste.current.getBoundingClientRect();
      const g = zug.current = { zeiger: e.pointerId, x: e.clientX, y: e.clientY, i, links: r.left, oben: r.top, flach: !lage.current.m.senkrecht };
      heben(i);
      if (i === ANKER) g.uhr = setTimeout(() => { if (zug.current === g) auswaehlen(); }, HALTEN);
    },
    onPointerMove: (e) => {
      const g = zug.current;
      if (!g || g.zeiger !== e.pointerId) return;
      if (!g.zieht) {
        if (!g.flach || Math.hypot(e.clientX - g.x, e.clientY - g.y) < AB) return;
        beginnen(e, g);
      }
      folgen(e, g);
    },
    onPointerUp: (e) => {
      const g = zug.current;
      if (!g || g.zeiger !== e.pointerId) return;
      if (g.zieht) { enden(g, g.hoch ? null : reiterBei(lage.current.ziel, lage.current.m, LETZTER)); return; }
      loslassen();
      /* Die Maus bringt ihren Klick mit; der des Fingers ist oben unterbunden. */
      if (e.pointerType === "mouse") return;
      bedient.current = Date.now();
      if (Math.abs(e.clientY - g.y) < 40) oeffnen(g.i);
    },
    onPointerCancel: () => { const g = zug.current; if (g?.zieht) enden(g, null); else if (g) loslassen(); },
    onPointerLeave: (e) => { const g = zug.current; if (g && !g.zieht && e.pointerType === "mouse") loslassen(); },
    onClick: (e) => {
      const knopf = e.target.closest?.(".reiter");
      if (!knopf || bedient.current === Infinity || Date.now() - bedient.current < 600) return;
      oeffnen(Number(knopf.dataset.i));
    },
    onContextMenu: (e) => {
      e.preventDefault();
      /* Rechtsklick auf den Anker: dieselbe Auswahl wie beim Halten. */
      if (e.target.closest?.(".reiter.abruf") && !zug.current?.zieht && bedient.current !== Infinity) { loslassen(); halten(); }
    },
    onKeyDown: (e) => { if (e.key === "Enter" && e.shiftKey && e.target.closest?.(".reiter.abruf")) { e.preventDefault(); halten(); } },
  };
  return { leiste, form, kreis, griffe };
}
