/*
 * Das Wasser neben dem ersten Start (Maße und Bewegung: core/ankerfeld.js).
 * Schnur und Anker hängen als ein Pendel am oberen Rand; die Welt dahinter
 * fährt vorbei. Bewegt werden nur Ebenen, und nur, solange etwas unterwegs ist.
 */

import React, { useLayoutEffect, useRef } from "react";
import { BLASEN, LINIEN, TIERE, WASSER_HOCH, WASSER_OBEN, WASSER_VERLAUF, ruck, ruht, steht, stufeVon, treibt, weiter, zielVon } from "../../core/ankerfeld.js";
import { WASSER } from "../../core/tauchgang.js";
import { AnkerForm } from "../Lote.jsx";
import { bewegt } from "../uebergang.js";

const HANDY = "(max-width: 860px)";
const FARBEN = { "--linie-wasser": WASSER.linie, "--anker-wasser": WASSER.anker, "--wasser-oben": WASSER_OBEN };

/** Führt die Bewegung. Ein neues Ziel lenkt sie um, von wo sie gerade ist. */
function lenker(feld) {
  const teil = (name) => feld.querySelector(".af-" + name);
  const wasser = teil("wasser"), licht = teil("licht"), welt = teil("welt"), lot = teil("lot"), anker = teil("anker");
  const linien = [...feld.querySelectorAll(".af-linie")].map((el, i) => ({ el, neigt: LINIEN[i].neigt })).filter((l) => l.neigt);
  const blasen = [...feld.querySelectorAll(".af-blase")];
  let ziel = null, z = null, bild = 0, zuletzt = 0, hoch = 0, laufend = [];
  const malen = () => {
    const f = (n) => (n * hoch).toFixed(2);
    lot.style.transform = `rotate(${z.w.toFixed(3)}deg) translateY(${f(z.y)}px)`;
    anker.style.transform = `rotate(${(z.a - z.w).toFixed(3)}deg)`;
    welt.style.transform = `translateY(${f(-z.k)}px)`;
    wasser.style.transform = `translateY(${f(-z.k * 0.95)}px)`;
    licht.style.transform = `translateY(${f(-z.k * 0.5)}px)`;
    for (const { el, neigt } of linien) el.style.transform = `rotate(${(z.w * neigt).toFixed(3)}deg)`;
  };
  const stellen = () => { cancelAnimationFrame(bild); bild = 0; z = steht(ziel); if (hoch) malen(); };
  const schritt = (t) => {
    z = weiter(z, ziel, Math.max(0.001, (t - zuletzt) / 1000));
    zuletzt = t;
    if (ruht(z, ziel) || (ziel.faellt && z.y > ziel.y)) { stellen(); return; }
    malen();
    bild = requestAnimationFrame(schritt);
  };
  const blasenLos = () => {
    laufend.forEach((a) => a.cancel());
    laufend = blasen.map((el, n) => {
      const b = BLASEN[n], oben = (z.y * hoch).toFixed(1);
      return el.animate([{ transform: `translate(${b.x}px, ${Number(oben) + 40}px)`, opacity: 0 }, { opacity: 0.75, offset: 0.18 },
        { transform: `translate(${b.x + b.seit}px, ${Number(oben) + 40 - b.hoch}px)`, opacity: 0 }], { duration: b.dauer, delay: b.warten, easing: "ease-out" });
    });
  };
  const messen = new ResizeObserver(() => {
    const neu = feld.clientHeight;
    if (!neu || neu === hoch) return;                  // verborgen
    hoch = neu;
    malen();
  });
  messen.observe(feld);
  hoch = feld.clientHeight;
  return {
    /** `sinkt`: mit Ruck, Pendeln und Blasen. Zurück fährt es einfach wieder hinauf. */
    hin(neu, { sinkt = false } = {}) {
      const erst = !ziel;
      ziel = neu;
      if (erst || !bewegt()) { stellen(); return; }
      if (sinkt) { z = ruck(z); blasenLos(); }
      if (!bild) { zuletzt = performance.now(); bild = requestAnimationFrame(schritt); }
    },
    ende() { cancelAnimationFrame(bild); messen.disconnect(); laufend.forEach((a) => a.cancel()); },
  };
}

const Tier = React.memo(function Tier({ t, an }) {
  return (
    <span className={"af-tier" + (an ? " treibt" : "")} style={{ left: t.x + "%", top: t.oben * 100 + "%", width: t.breite + "%", "--dx": t.dx + "px", "--d": t.dauer + "s" }}>
      <svg viewBox={t.feld} width="100%" fill={t.farbe || undefined} color={t.farbe || undefined} dangerouslySetInnerHTML={{ __html: t.bild }} /></span>);
});

export default React.memo(function Ankerfeld({ schritt }) {
  const feld = useRef(null), fahrt = useRef(null), vorher = useRef(null);
  const stufe = stufeVon(schritt);
  useLayoutEffect(() => { fahrt.current = lenker(feld.current); return () => { fahrt.current.ende(); fahrt.current = null; vorher.current = null; }; }, []);
  useLayoutEffect(() => {
    const setzen = () => {
      const fort = window.matchMedia(HANDY).matches && schritt !== "willkommen", alt = vorher.current;
      vorher.current = { stufe, fort };
      if (alt?.stufe === stufe && alt.fort === fort) return;
      fahrt.current.hin(zielVon(stufe, fort), { sinkt: Boolean(alt) && !fort && !alt.fort && stufe > alt.stufe });
    };
    setzen();
    const breite = window.matchMedia(HANDY);
    breite.addEventListener("change", setzen);
    return () => breite.removeEventListener("change", setzen);
  }, [stufe, schritt]);
  return (
    <div ref={feld} className="ankerfeld" aria-hidden="true" style={FARBEN}>
      <i className="af-wasser" style={{ height: WASSER_HOCH * 100 + "%", background: WASSER_VERLAUF }} />
      <i className="af-licht" />
      <div className="af-welt">
        {LINIEN.map((l) => <i key={l.x} className={"af-linie" + (l.fern ? " fern" : "") + (l.neigt ? " neigt" : "")} style={{ left: l.x + "%", height: l.laenge * 100 + "%" }} />)}
        {TIERE.map((t, i) => <Tier key={t.art} t={t} an={treibt(i, stufe)} />)}
      </div>
      {BLASEN.map((b, i) => <i key={i} className="af-blase" style={{ width: b.gross, height: b.gross }} />)}
      <div className="af-lot"><i />
        <svg className="af-anker" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round"><g transform="translate(12 1.7)"><AnkerForm w={1.6} faden={0.6} /></g></svg></div>
    </div>
  );
});
