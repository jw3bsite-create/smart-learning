/*
 * Eine Frage oder Lösung, die immer in ihren Platz passt.
 *
 * Die Schrift beginnt groß und wird kleiner, bis der Text hineinpasst; unter
 * der kleinsten Größe lässt sich der Platz scrollen. Abgeschnitten wird nie.
 * Gemessen wird vor dem Zeichnen, damit nichts springt, und noch einmal,
 * wenn Bilder oder Formeln nachkommen.
 *
 * Mittig liest sich nur Kurzes gut. Mit `lang` steht ein Text ab vier
 * gezeichneten Zeilen linksbündig und etwas kleiner, als Block weiter in der
 * Mitte. Gezählt wird am jeweiligen Gerät, ebenfalls vor dem Zeichnen.
 */

import React, { useLayoutEffect, useRef } from "react";
import { gliederung } from "../core/kernpunkte.js";
import { Bild } from "./basis.jsx";
import Formel from "./Formel.jsx";

const AB_ZEILEN = 4;
/** Für Lösungen: gezählt in der Größe, in der der Text dastünde. */
export const LANGE_ANTWORT = { faktor: 0.8 };
/**
 * Für Fragen: gezählt in der Größe einer Lösung, denn groß gesetzt hat fast jede Frage vier Zeilen. So steht sie
 * auch klein über der Lösung noch genauso da, `auf` ist sie dort schon klein genug.
 */
export const langeFrage = (breit, auf = false) => ({ bei: breit ? 46 : 30, faktor: auf && !breit ? 1 : 0.8 });

/** Wie viele Zeilen Kartentext gezeichnet sind. Gesetzte Formeln zählen nicht, ein hoher Bruch ist eine Zeile. */
function zeilenZahl(wurzel) {
  const lagen = [];
  for (const el of wurzel.querySelectorAll(".frage, .punkte-liste")) {
    const gang = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), bereich = document.createRange();
    while (gang.nextNode()) {
      const n = gang.currentNode;
      if (!n.data.trim() || n.parentElement.closest(".formel, .nur-vorlesen")) continue;
      bereich.selectNodeContents(n);
      for (const r of bereich.getClientRects()) if (r.width) lagen.push([r.top, r.bottom]);
    }
  }
  let zahl = 0, unten = -Infinity;
  for (const [o, u] of lagen.sort((a, b) => a[0] - b[0])) if ((o + u) / 2 > unten) { zahl += 1; unten = u; }
  return zahl;
}

export function Passend({ gross = 40, klein = 22, lang = null, className = "", children, ...rest }) {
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
      const groesste = () => {
        if (passt(oben)) return oben;
        while (oben - unten > 1) {
          const mitte = Math.floor((unten + oben) / 2);
          /* Die Größe nach dem Aufdecken ist selten ganz (abrufen/wandern.js): Zwischen 22 und 23,5 käme sonst ewig die 22. */
          if (mitte <= unten) break;
          if (passt(mitte)) unten = mitte; else oben = mitte;
        }
        passt(unten);
        return unten;
      };
      t.classList.remove("lang");
      const g = groesste();
      if (lang) {
        /* In voller Breite: Beim Aufdecken schrumpft sie mit der Schrift. */
        if (lang.bei) { t.style.width = "100%"; t.style.setProperty("--g", lang.bei); }
        const istLang = zeilenZahl(t) >= AB_ZEILEN;
        t.style.width = "";
        t.style.setProperty("--g", g);
        if (istLang) {
          t.classList.add("lang");
          unten = Math.min(klein, g); oben = Math.max(unten, Math.min(g, Math.round(gross * lang.faktor)));
          groesste();
        }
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
  const { left, top: ganzOben, bottom, width } = el.getBoundingClientRect();
  /* Was klein über der Frage steht, wandert nicht mit. */
  const klein = [...el.children].filter((x) => x.matches(".herkunft, .abruf-lage, .tagesfrage-stelle")).pop();
  const top = klein ? klein.getBoundingClientRect().bottom + parseFloat(getComputedStyle(klein).marginBottom) : ganzOben;
  return { x: left + width / 2, y: (top + bottom) / 2, breite: width, schrift: Number(el.style.getPropertyValue("--g")) };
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

/** Kartentext, wie ihn core/kernpunkte.js gliedert: Absätze und Listen in ihrer Reihenfolge. `frage` ist die andere Seite, `liste` zeichnet sie anders. */
export function AntwortText({ text, art, frage = null, liste = null }) {
  let vorher = 0;
  return gliederung(text, art, frage).map((t, i) => {
    if (!t.liste) return <div key={i} className="frage"><Formel text={t.absatz} /></div>;
    const ab = vorher;
    vorher += t.liste.length;
    return liste ? <React.Fragment key={i}>{liste(t.liste, ab)}</React.Fragment>
      : <ul key={i} className="punkte-liste">{t.liste.map((x, j) => <li key={j}><Formel text={x} /></li>)}</ul>;
  });
}

/** Die Frageseite einer Aufgabe (core/aufgabenteile.js): Bild, Text oder Lückentext. `ganz`: Sie steht für sich, eine Liste darin als Liste. */
export function FrageInhalt({ teile, aufgedeckt = false, eingabe = "", bild = {}, ganz = false }) {
  return (
    <>
      {teile.frageBild && <Bild kennung={teile.frageBild} aufgedeckt={aufgedeckt} {...bild} />}
      {teile.stuecke
        ? <div className="frage"><Luecken stuecke={teile.stuecke} luecke={teile.luecke} aufgedeckt={aufgedeckt} eingabe={eingabe} /></div>
        : ganz ? <AntwortText text={teile.frage} art={teile.art} />
          : teile.frage ? <div className="frage"><Formel text={teile.frage} /></div> : null}
    </>
  );
}
