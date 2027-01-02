/*
 * Anker und Wort auf „Abrufen“ in der Seitenleiste geben der Maus nach;
 * gerechnet wird in core/ankerzug.js. Gezeichnet wird an React vorbei und nur,
 * solange sich etwas bewegt: Ruht alles, läuft auch kein Bild mehr.
 */

import { useEffect, useRef } from "react";
import { NAEHE, neuerZug, zugLage, zugLauf, zugStoss, zugZiel } from "../core/ankerzug.js";
import { bewegt } from "./uebergang.js";

/** `da`: Die Leiste ist zu sehen. → { druecken, loslassen, anstossen } */
export function useAnkerzug(knopf, { blitz, da }) {
  const ich = useRef(null);
  ich.current ??= { zug: neuerZug(), bild: 0, zeit: 0 };

  const malen = () => {
    const { grad, wort, anker } = zugLage(ich.current.zug), el = (k) => knopf.current?.querySelector(k);
    const hin = ([x, y]) => (x || y ? `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)` : "");
    if (!el(".sl-haken")) return;
    el(".sl-schwung").style.transform = grad ? `rotate(${grad.toFixed(2)}deg)` : "";
    el(".sl-haken").style.transform = hin(anker);
    el(".sl-ziehwort").style.transform = hin(wort);
  };
  const lauf = (jetzt) => {
    const i = ich.current, ruht = zugLauf(i.zug, (jetzt - i.zeit) / 1000 || 0.016);
    i.zeit = jetzt;
    malen();
    i.bild = ruht ? 0 : requestAnimationFrame(lauf);
  };
  const los = () => { const i = ich.current; if (!i.bild) { i.zeit = performance.now(); i.bild = requestAnimationFrame(lauf); } };
  const still = () => { const i = ich.current; cancelAnimationFrame(i.bild); Object.assign(i, { bild: 0, zug: neuerZug(!blitz) }); malen(); };

  /** Wohin es zieht, wenn die Maus hier steht; ohne Ereignis geht alles zurück. */
  const ziehen = (e, ruck = 0) => {
    const { zug } = ich.current;
    if (!e || e.pointerType !== "mouse" || (e.buttons && !zug.fest) || !knopf.current) zugZiel(zug, null);
    else {
      const r = knopf.current.getBoundingClientRect();
      zugZiel(zug, { x: e.clientX - r.left - r.width / 2, y: e.clientY - r.top - r.height / 2, breite: r.width, hoehe: r.height }, ruck);
    }
    los();
  };

  useEffect(() => {
    /* Erst wenn die Leiste hinausgeglitten ist, steht alles still. */
    if (!da) { const uhr = setTimeout(still, 300); return () => clearTimeout(uhr); }
    still();
    let nah = false;
    const bewegung = (e) => {
      /* Die Maus ist fast immer woanders: Dann wird nicht einmal gemessen. */
      const k = knopf.current, kommt = e.pointerType === "mouse" && e.clientX < 273 + NAEHE && e.clientY > window.innerHeight - 110;
      if (!k || (!kommt && !nah && !ich.current.zug.fest)) return;
      nah = kommt;
      if (bewegt()) ziehen(e, e.movementX || 0);
    };
    const fort = () => { if (nah) { nah = false; ziehen(null); } };
    window.addEventListener("pointermove", bewegung, { passive: true });
    document.documentElement.addEventListener("pointerleave", fort);
    return () => { window.removeEventListener("pointermove", bewegung); document.documentElement.removeEventListener("pointerleave", fort); };
  }, [da, blitz]);
  useEffect(() => () => cancelAnimationFrame(ich.current.bild), []);

  return {
    /* Im Vorbeiziehen schwingt er nicht an. */
    druecken: (stoss) => { if (!bewegt()) return; ich.current.zug.fest = true; if (stoss) zugStoss(ich.current.zug, -27, true); los(); },
    /* Ohne Ereignis, etwa wenn die Auswahl aufgeht, kommt alles ruhig zurück. */
    loslassen: (e) => { const { zug } = ich.current; if (zug.fest) { zug.fest = false; ziehen(e); } },
    anstossen: () => { if (bewegt()) { zugStoss(ich.current.zug, -24); los(); } },
  };
}
