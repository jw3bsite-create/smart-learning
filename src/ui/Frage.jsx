/*
 * Eine Frage oder Lösung, die immer in ihren Platz passt.
 *
 * Die Schrift beginnt groß und wird kleiner, bis der Text hineinpasst; unter
 * der kleinsten Größe lässt sich der Platz scrollen. Abgeschnitten wird nie.
 * Gemessen wird vor dem Zeichnen, damit nichts springt, und noch einmal,
 * wenn Bilder oder Formeln nachkommen.
 */

import React, { useLayoutEffect, useRef } from "react";
import { kernpunkte, ohneKernpunkte } from "../core/kernpunkte.js";
import { Bild } from "./basis.jsx";
import Formel from "./Formel.jsx";

export function Passend({ gross = 40, klein = 22, className = "", children, ...rest }) {
  const platz = useRef(null);
  const text = useRef(null);
  const zuletzt = useRef("");       // bleibt: Beim Wiederkommen muss nichts neu gemessen werden
  useLayoutEffect(() => {
    const p = platz.current, t = text.current;
    if (!p || !t) return undefined;
    const passen = () => {
      const lage = p.clientWidth + "x" + p.clientHeight + ":" + gross + "/" + klein + ":" + t.querySelectorAll(".katex, img").length + ":" + t.textContent;
      if (lage === zuletzt.current) return;
      zuletzt.current = lage;
      const s = getComputedStyle(p);
      const hoehe = p.clientHeight - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom);
      /* Halbieren statt abzählen: höchstens fünf Messungen. */
      let unten = klein, oben = gross;
      /* Erst soll kein Wort zerbrechen; nur was auch ganz klein nicht passt,
         wird getrennt. */
      t.classList.add("misst");
      const passt = (g) => { t.style.setProperty("--g", g); return t.offsetHeight <= hoehe && t.scrollWidth <= t.clientWidth + 1; };
      if (!passt(oben)) {
        while (oben - unten > 1) {
          const mitte = Math.floor((unten + oben) / 2);
          /* Die Größe nach dem Aufdecken ist selten ganz (abrufen/wandern.js): Zwischen 22 und 23,5 käme sonst ewig die 22. */
          if (mitte <= unten) break;
          if (passt(mitte)) unten = mitte; else oben = mitte;
        }
        passt(unten);
      }
      t.classList.remove("misst");
    };
    passen();
    if (typeof ResizeObserver === "undefined") return undefined;
    const auge = new ResizeObserver(passen);
    auge.observe(p); auge.observe(t);
    /* Bilder und Formeln kommen später. */
    const nach = new MutationObserver(passen);
    nach.observe(t, { childList: true, subtree: true });
    return () => { auge.disconnect(); nach.disconnect(); };
  });
  return (
    <div ref={platz} className={"passend " + className} {...rest}>
      <div ref={text} className="passend-text" style={{ "--g": gross }}>{children}</div>
    </div>
  );
}

/** Wo der Text in einem Passend steht und wie groß; für die Wanderung beim Aufdecken. */
export function textStelle(wurzel) {
  const el = wurzel?.querySelector(".passend-text");
  if (!el) return null;
  const { left, top, width, height } = el.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2, breite: width, schrift: Number(el.style.getPropertyValue("--g")) };
}

/** Lückentext: die gesuchte Lücke verdeckt, die übrigen offen. */
function Luecken({ stuecke, luecke, aufgedeckt, eingabe }) {
  return stuecke.map((s, i) => {
    if (s.art === "text" || s.nummer !== luecke) return <Formel key={i} text={s.text} />;
    return (
      <span key={i} className={"luecke" + (aufgedeckt ? " offen" : "")}>
        {aufgedeckt ? <Formel text={s.text} /> : eingabe ? <Formel text={eingabe} /> : <span className="nur-vorlesen">Lücke</span>}
      </span>);
  });
}

/** Die Frageseite einer Aufgabe (core/aufgabenteile.js): Bild, Text oder Lückentext. */
export function FrageInhalt({ teile, aufgedeckt = false, eingabe = "", bild = {} }) {
  return (
    <>
      {teile.frageBild && <Bild kennung={teile.frageBild} aufgedeckt={aufgedeckt} {...bild} />}
      {teile.stuecke
        ? <div className="frage"><Luecken stuecke={teile.stuecke} luecke={teile.luecke} aufgedeckt={aufgedeckt} eingabe={eingabe} /></div>
        : teile.frage ? <div className="frage"><Formel text={teile.frage} /></div> : null}
    </>
  );
}

/** Eine Rückseite zum Lesen; Zeilen mit „•“ werden eine Liste. */
export function AntwortText({ text }) {
  const punkte = kernpunkte(text);
  if (!punkte.length) return text ? <div className="frage"><Formel text={text} /></div> : null;
  const rest = ohneKernpunkte(text);
  return (
    <>
      {rest && <div className="frage"><Formel text={rest} /></div>}
      <ul className="punkte-liste">{punkte.map((t, i) => <li key={i}><Formel text={t} /></li>)}</ul>
    </>
  );
}
