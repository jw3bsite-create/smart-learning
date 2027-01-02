/*
 * Was in der Seitenleiste gewählt ist und was unter der Maus liegt. Beides
 * wird an React vorbei gezeichnet, damit es gleich beim Drücken beginnt.
 *
 * Die Auswahl (Fläche, Strich auf dem Rand, Textfarbe, Punkt eines Fachs)
 * bricht beim Drücken auf, geöffnet wird beim Loslassen. Mit gedrückter Maus
 * gezogen wandert sie von Zeile zu Zeile mit; weit rechts daneben kehrt sie
 * zurück. Der Finger rollt stattdessen und setzt nie eine Hervorhebung
 * (Regel 309).
 */

import { useEffect, useLayoutEffect, useRef } from "react";
import { ABRUFEN } from "./Leiste.jsx";
import { useStets } from "./bedienung.js";

/** Ab hier gilt Gedrücktes als Zug, und so weit rechts der Leiste bricht er ab. */
const ZUG_AB = 8, ABBRUCH = 90;
const HOCH = 46, RUND = 15;
const mitMaus = (e) => e.pointerType === "mouse";

/** `anker`: die Bewegung auf „Abrufen“ (ankerzug.js). `losgelassen`: nach jedem Zug, auch dem abgebrochenen. */
export function useLeistenwahl({ nav, ort, anlass, schmal, oeffnen, anker, losgelassen }) {
  const mitte = useRef(null), flaeche = useRef(null), strich = useRef(null), schild = useRef(null);
  const ich = useRef({ ziel: ort, unter: null, zug: null, gezogen: false }).current;
  const zeile = (wer) => nav.current.querySelector(`[data-ort="${wer}"]`);
  const werVon = (el) => el.dataset.ort;
  const inMitte = (el) => mitte.current.contains(el);
  const mittig = (el) => { const r = el.getBoundingClientRect(); return r.top + r.height / 2; };
  const zuSehen = (el) => { const m = mitte.current.getBoundingClientRect(), y = mittig(el); return !inMitte(el) || (y > m.top + 12 && y < m.bottom - 12); };

  const setzen = (el, sicht, gleitet, stil) => {
    el.style.transition = gleitet && el.style.opacity === "1" ? "" : "none";
    Object.assign(el.style, stil);
    void el.offsetWidth;                       // gleich dort, nicht erst beim nächsten Mal
    el.style.transition = "";
    el.style.opacity = sicht ? 1 : 0;
  };
  const malen = (wer, gleitet) => {
    ich.ziel = wer;
    const el = zeile(wer);
    for (const z of nav.current.querySelectorAll("[data-ziel]")) if (z !== el) z.removeAttribute("data-ziel");
    if (!el) { flaeche.current.style.opacity = 0; strich.current.style.opacity = 0; return; }
    el.setAttribute("data-ziel", "");
    if (inMitte(el)) {
      const rest = (HOCH - el.offsetHeight) / 2;
      setzen(flaeche.current, true, gleitet, { transform: `translateY(${el.offsetTop - rest}px)`, clipPath: `inset(${rest}px var(--sl-weg) ${rest}px 0 round ${RUND - rest}px)` });
    } else flaeche.current.style.opacity = 0;
    setzen(strich.current, zuSehen(el), gleitet, { transform: `translateY(${mittig(el) - nav.current.getBoundingClientRect().top - 12}px)` });
  };

  /* Schmal steht der Name daneben, unter der Maus und beim Fokus. */
  const beschildern = (el) => {
    const s = schild.current, zeigen = schmal && el;
    if (zeigen) {
      s.textContent = el.dataset.schild || el.querySelector(".sl-wort")?.textContent || "";
      s.style.transform = `translateY(${mittig(el) - nav.current.getBoundingClientRect().top}px) translateY(-50%)`;
    }
    s.style.opacity = zeigen ? 1 : 0;
  };
  const ueber = (el) => {
    if (ich.unter === el) return;
    ich.unter?.removeAttribute("data-maus");
    el?.setAttribute("data-maus", "");
    ich.unter = el;
  };
  const worueber = (ziel) => ziel?.closest?.("[data-ort], [data-schild]") || null;
  const halten = (el) => {
    const k = zeile(ABRUFEN), an = el === k;
    if (k.hasAttribute("data-haelt") === an) return false;
    k.toggleAttribute("data-haelt", an);
    return true;
  };

  const steht = useRef(false);
  useLayoutEffect(() => { if (!ich.zug) malen(ort, steht.current); steht.current = true; }, [ort]);
  useLayoutEffect(() => { malen(ich.ziel, false); }, [anlass]);
  useLayoutEffect(() => { beschildern(null); }, [schmal]);
  const stets = useStets(() => malen(ich.ziel, false));
  useLayoutEffect(() => {
    const auge = new ResizeObserver(stets);
    auge.observe(mitte.current);
    auge.observe(nav.current);
    return () => auge.disconnect();
  }, []);

  /** Die Zeile, die der Maus am nächsten steht; fortgerollte zählen nicht. */
  const naechste = (y) => {
    const fern = (el) => Math.abs(mittig(el) - y) - el.offsetHeight / 2;
    return [...nav.current.querySelectorAll("[data-ort]")].filter(zuSehen).reduce((a, b) => (fern(b) < fern(a) ? b : a));
  };
  const bewegen = useStets((e) => {
    const { zug } = ich;
    if (!zug || e.pointerId !== zug.zeiger || !mitMaus(e)) return;
    if (!zug.zieht && Math.hypot(e.clientX - zug.x, e.clientY - zug.y) < ZUG_AB) return;
    const el = e.clientX > nav.current.getBoundingClientRect().right + ABBRUCH ? null : naechste(e.clientY);
    if (el === zug.el) return;
    Object.assign(zug, { el, zieht: true });
    ueber(el); beschildern(el);
    if (halten(el)) { if (el && werVon(el) === String(ABRUFEN)) anker.druecken(false); else anker.loslassen(e); }
    malen(el ? werVon(el) : ort, true);
  });
  const enden = useStets((e, gilt) => {
    const { zug } = ich;
    if (!zug || e.pointerId !== zug.zeiger) return;
    ich.zug = null;
    if (halten(null)) anker.loslassen(e);
    if (zug.zieht) {
      /* Der Klick danach gehört noch zum Zug. */
      ich.gezogen = true; setTimeout(() => { ich.gezogen = false; }, 0);
      if (gilt && zug.el) oeffnen(werVon(zug.el)); else malen(ort, true);
    } else if (!gilt || !zug.el.contains(e.target)) malen(ort, true);
    if (mitMaus(e) && !nav.current.contains(e.target)) { ueber(null); beschildern(null); }
    losgelassen();
  });
  useEffect(() => {
    const los = (e) => enden(e, true), ab = (e) => enden(e, false);
    window.addEventListener("pointermove", bewegen);
    window.addEventListener("pointerup", los);
    window.addEventListener("pointercancel", ab);
    return () => { window.removeEventListener("pointermove", bewegen); window.removeEventListener("pointerup", los); window.removeEventListener("pointercancel", ab); };
  }, []);

  return {
    mitte, flaeche, strich, schild,
    ruhe: () => { ueber(null); beschildern(null); },
    zieht: () => Boolean(ich.zug),
    /** Gedrückt gehalten ging die Auswahl der Runde auf: Der Druck ist zu Ende, geöffnet wird nichts. */
    abbrechen: () => { ich.zug = null; if (halten(null)) anker.loslassen(); malen(ort, true); },
    rollen: () => malen(ich.ziel, false),
    griffe: {
      onPointerOver: (e) => { if (!mitMaus(e) || ich.zug) return; const el = worueber(e.target); ueber(el?.dataset.ort ? el : null); beschildern(el); },
      onPointerLeave: (e) => { if (mitMaus(e) && !ich.zug) { ueber(null); beschildern(null); } },
      onPointerDown: (e) => {
        const el = e.target.closest("[data-ort]");
        if (!el || e.button || ich.zug) return;
        ich.zug = { el, x: e.clientX, y: e.clientY, zeiger: e.pointerId, zieht: false };
        if (halten(el)) anker.druecken(true); else malen(werVon(el), true);
      },
      onClickCapture: (e) => { if (ich.gezogen) { ich.gezogen = false; e.preventDefault(); e.stopPropagation(); } },
      onDragStart: (e) => e.preventDefault(),
      onFocus: (e) => { if (e.target.matches(":focus-visible")) beschildern(worueber(e.target)); },
      onBlur: () => beschildern(ich.unter),
    },
  };
}
