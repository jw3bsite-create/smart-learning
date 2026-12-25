/*
 * Was sich im Tauchgang bewegt: die Fahrt hinab, danach der Finger, das
 * Mausrad und die Pfeiltasten, dazu der Fisch.
 *
 * `ort` sagt in Punkten, wie tief die Ansicht steht: 0 ganz oben, `ziel` beim
 * Anker. Linien, Hintergrund und Fisch hängen alle daran, der Text darunter
 * fährt nur einmal mit herauf und bleibt dann stehen. Bewegt wird nur
 * `transform`, dann braucht der Browser dafür nicht zu rechnen.
 */

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ACHT, FAHRT, HINTEN, RUNDE_AB_MS, RUNDE_MS, STILL, amEnde, auslauf, wachAb } from "../../core/tauchgang.js";
import { FEDER, federlauf } from "../../core/feder.js";
import { tempoAmEnde, zugAuf, zugFolgt } from "../../core/zuziehen.js";
import { useTastatur } from "../basis.jsx";
import { bewegt } from "../uebergang.js";

const BEDIENBAR = "button, a, input, select, textarea, label, [role=button], [role=dialog], .schleier";
const RASTE = 50;              // so weit springt ein Mausrad mit Rasten mindestens, ein Tastfeld nicht
const SCHRITT = 130;
const PENDEL = { bilder: [[0, 0], [0.18, 12], [0.42, -8], [0.65, 4], [0.84, -2], [1, 0]], dauer: 1400, ab: 0.62 };

const hoch = (y) => `translateY(${y.toFixed(2)}px)`;
const TEILE = ["welt", "hinten", "gast"];
const lagen = (ort, ziel) => ({ welt: hoch(-ort), hinten: hoch(-ort * HINTEN), gast: hoch(ziel - ort) });
const klammer = (x, bis) => Math.min(bis, Math.max(0, x));

/**
 * `refs`: wurzel, welt, hinten, gast, zug, fuss. `bild` ist `null`, bis gemessen
 * ist, dann { f, ziel, dauer }. → Millisekunden seit dem Aufwachen des Fisches,
 * unter 0 schläft er noch.
 */
export function useTauchfahrt(refs, bild, { nacht, aufAnkunft }) {
  const [seit, setSeit] = useState(() => (nacht && bewegt() ? -1 : Infinity));
  const wach = seit === Infinity;
  const ruf = useRef(null);
  const z = useRef({ ort: 0, ziel: 0, laeufe: [], orte: null, faehrt: false, fuss: null, pendel: null, kreis: null, bild: 0, da: false }).current;
  ruf.current = { bild, aufAnkunft };

  /* ------------------------------- Stellen ------------------------------- */
  const weg = () => { z.laeufe.forEach((a) => a.cancel()); z.laeufe = []; z.orte = null; };
  const stellen = (ort) => {
    z.ort = ort;
    const l = lagen(ort, z.ziel);
    for (const t of TEILE) refs[t].current.style.transform = l[t];
    weg();
  };
  /* Unterwegs weiß nur der Browser, wo es gerade steht. */
  const jetzt = () => (z.laeufe.length ? -new DOMMatrix(getComputedStyle(refs.welt.current).transform).m42 : z.ort);
  const gleiten = ({ orte, dauer }) => {
    weg();
    if (orte.length < 3 || !bewegt()) { stellen(orte.at(-1)); return; }
    const alle = orte.map((o) => lagen(o, z.ziel));
    z.orte = orte;
    z.ort = orte.at(-1);
    z.laeufe = TEILE.map((t) => refs[t].current.animate(alle.map((l) => ({ transform: l[t] })), { duration: dauer, fill: "both" }));
    const [erster] = z.laeufe;
    erster.onfinish = () => { if (z.laeufe[0] === erster) stellen(z.ort); };
  };
  const tempoJetzt = () => {
    const i = Math.floor((z.laeufe[0]?.currentTime ?? 0) / (1000 / 60));
    return z.orte?.[i + 1] === undefined ? 0 : (z.orte[i + 1] - z.orte[i]) / (1000 / 60);
  };

  /* ------------------------------- Die Fahrt ----------------------------- */
  const fahrtBilder = () => {
    /* Der Text kommt von unter dem Rand und nie langsamer als nötig, sonst zöge er vor dem Fisch vorbei. */
    const a = lagen(0, z.ziel), b = lagen(z.ziel, z.ziel), { f } = ruf.current.bild, weit = Math.max(300 * f, refs.fuss.current.offsetHeight + 50 * f);
    return { ...Object.fromEntries(TEILE.map((t) => [t, [{ transform: a[t] }, { transform: b[t] }]])),
      fuss: [{ transform: hoch(Math.min(weit, Math.max(150 * f, z.ziel))) }, { transform: hoch(0) }] };
  };
  const angekommen = () => {
    if (z.da) return;
    z.da = true;
    cancelAnimationFrame(z.bild);
    if (z.faehrt) { z.faehrt = false; stellen(z.ziel); }
    z.fuss?.cancel();
    z.fuss = null;
    /* Wer die Fahrt übersprang, sieht ihn trotzdem noch auspendeln. */
    if (z.pendel && z.pendel.currentTime < z.pendel.effect.getTiming().delay) z.pendel.currentTime = z.pendel.effect.getTiming().delay;
    setSeit(Infinity);
    ruf.current.aufAnkunft?.();
  };
  const losfahren = () => {
    const { dauer } = ruf.current.bild, bilder = fahrtBilder(), zeit = { duration: dauer, fill: "both", ...FAHRT };
    z.faehrt = true;
    z.laeufe = TEILE.map((t) => refs[t].current.animate(bilder[t], zeit));
    z.fuss = refs.fuss.current.animate(bilder.fuss, zeit);
    z.fuss.onfinish = angekommen;
    z.pendel = refs.welt.current.querySelector(".tauch-pendel").animate(PENDEL.bilder.map(([offset, grad]) => ({ offset, transform: `rotate(${grad}deg)`, easing: "ease-out" })),
      { duration: PENDEL.dauer, delay: dauer * PENDEL.ab, fill: "backwards" });
    if (!nacht) return;
    /* Eine Uhr für alles: Steht die Fahrt, schläft er weiter. */
    const ab = wachAb(dauer), schritt = () => {
      if (!z.fuss) return;
      const t = z.fuss.currentTime - ab;
      if (t >= 0) setSeit(t);
      z.bild = requestAnimationFrame(schritt);
    };
    z.bild = requestAnimationFrame(schritt);
  };

  const ziel = bild ? bild.ziel : null, f = bild?.f;
  useLayoutEffect(() => {
    if (ziel === null) return;
    const vorher = z.ziel, erstes = !z.begonnen;
    z.ziel = ziel;
    if (erstes) {
      z.begonnen = true;
      if (bewegt()) losfahren(); else { z.faehrt = true; angekommen(); }
      return;
    }
    /* Der Text darunter wurde länger, das Handy gedreht oder eine Bewertung geändert. */
    if (z.faehrt) {
      const bilder = fahrtBilder();
      TEILE.forEach((t, i) => z.laeufe[i].effect.setKeyframes(bilder[t]));
      z.fuss.effect.setKeyframes(bilder.fuss);
    } else if (z.ort >= vorher - 1) {
      const ort = jetzt();
      stellen(ort);
      gleiten(federlauf(ort, ziel, 0, FEDER.landen));
    } else stellen(klammer(jetzt(), ziel));
  }, [ziel, f]);

  /* Der Fisch zieht seine Runde vom ersten Augenblick an, nur schlafend nicht. */
  useLayoutEffect(() => {
    if (!f) return undefined;
    const zug = refs.zug.current;
    const lage = (s) => `translate(${(s.x * f).toFixed(2)}px, ${(s.y * f).toFixed(2)}px) scaleX(${s.wende.toFixed(3)}) rotate(${s.neigung.toFixed(2)}deg)`;
    zug.style.transform = lage(STILL);
    if (!bewegt()) return undefined;
    const kreis = zug.animate(ACHT.map((s) => ({ transform: lage(s) })), { duration: RUNDE_MS, iterations: Infinity });
    kreis.currentTime = z.kreisZeit ?? RUNDE_AB_MS;
    z.kreis = kreis;
    return () => { z.kreisZeit = kreis.currentTime; kreis.cancel(); };
  }, [f]);
  useLayoutEffect(() => { if (z.kreis) { if (wach) z.kreis.play(); else z.kreis.pause(); } }, [wach, f]);

  /* „Weniger Bewegung“, mitten in der Fahrt gewählt: gleich ans Ziel, und der Fisch steht. */
  useEffect(() => {
    const wunsch = window.matchMedia("(prefers-reduced-motion: reduce)");
    const halt = () => { if (z.begonnen && !bewegt()) { angekommen(); stellen(z.ort); z.kreis?.cancel(); z.kreis = null; z.pendel?.cancel(); } };
    wunsch.addEventListener("change", halt);
    return () => wunsch.removeEventListener("change", halt);
  }, []);

  /* Nicht zu sehen: Alles steht still, auch die Uhr der Fahrt. */
  useEffect(() => {
    if (!f) return undefined;
    let steht = [];
    const sicht = () => {
      if (document.hidden) {
        steht = refs.wurzel.current.getAnimations({ subtree: true }).filter((a) => a.playState === "running");
        steht.forEach((a) => a.pause());
      } else { steht.forEach((a) => a.play()); steht = []; }
    };
    if (document.hidden) sicht();
    document.addEventListener("visibilitychange", sicht);
    return () => document.removeEventListener("visibilitychange", sicht);
  }, [Boolean(f)]);

  useEffect(() => () => { cancelAnimationFrame(z.bild); weg(); z.fuss?.cancel(); z.pendel?.cancel(); Object.assign(z, { fuss: null, begonnen: false, da: false }); }, []);

  /* --------------------------- Finger, Rad, Tasten ----------------------- */
  const rollen = (um) => {
    if (z.fuss) { angekommen(); return; }
    const ort = jetzt(), tempo = tempoJetzt(), nach = klammer(z.ort + um, z.ziel);
    if (Math.abs(um) < RASTE) { stellen(klammer(ort + um, z.ziel)); return; }
    gleiten(federlauf(ort, nach, tempo, FEDER.zu));
  };
  useEffect(() => {
    const w = refs.wurzel.current;
    let zug = null, von = 0, haelt = null;
    const imText = (el) => refs.fuss.current.classList.contains("rollt") && refs.fuss.current.contains(el);
    const weiter = () => { if (!document.hidden) haelt?.forEach((a) => { if (a.playState === "paused") a.play(); }); haelt = null; };
    const ab = (e) => {
      if (!e.isPrimary || e.button || !z.begonnen) return;
      /* Ein Knopf unter dem Finger bleibt stehen, sonst führe er beim Tippen darunter weg. */
      if (e.target.closest(BEDIENBAR)) {
        if (z.fuss) { haelt = [...z.laeufe, z.fuss]; haelt.forEach((a) => a.pause()); }
        return;
      }
      zug = zugAuf(e.clientX, e.clientY, e.timeStamp, true);
      if (!z.fuss) stellen(jetzt());
    };
    const folgt = (e) => {
      if (!zug || !e.isPrimary) return;
      const zog = zug.zieht;
      if (!zog && imText(e.target)) return;
      const was = zugFolgt(zug, e.clientX, e.clientY, e.timeStamp);
      if (was === "nein") { zug = null; return; }
      if (was !== "zieht") return;
      if (!zog) {
        von = jetzt();
        z.faehrt = false;
        w.setPointerCapture(e.pointerId);
      }
      stellen(amEnde(von - zug.weg, z.ziel));
    };
    const los = (e) => {
      if (!e.isPrimary) return;
      if (haelt) { weiter(); return; }
      const war = zug;
      zug = null;
      if (!war) return;
      if (!war.zieht && z.fuss) { if (e.type === "pointerup") angekommen(); return; }
      const schwung = war.zieht && e.type === "pointerup" && bewegt() ? -tempoAmEnde(war, e.timeStamp) : 0;
      if (war.zieht || z.ort < 0 || z.ort > z.ziel) gleiten(auslauf(z.ort, schwung, z.ziel));
    };
    const rad = (e) => {
      if (e.ctrlKey || imText(e.target) || !z.begonnen) return;
      rollen(e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? w.clientHeight : 1));
    };
    w.addEventListener("pointerdown", ab);
    w.addEventListener("pointermove", folgt);
    window.addEventListener("pointerup", los);
    window.addEventListener("pointercancel", los);
    w.addEventListener("wheel", rad, { passive: true });
    return () => {
      w.removeEventListener("pointerdown", ab);
      w.removeEventListener("pointermove", folgt);
      window.removeEventListener("pointerup", los);
      window.removeEventListener("pointercancel", los);
      w.removeEventListener("wheel", rad);
    };
  }, []);
  useTastatur({
    ArrowUp: () => rollen(-SCHRITT), ArrowDown: () => rollen(SCHRITT),
    PageUp: () => rollen(-3 * SCHRITT), PageDown: () => rollen(3 * SCHRITT),
    Home: () => rollen(-1e5), End: () => rollen(1e5),
  });

  return seit;
}

/**
 * Wacht er auf oder wird er heller, wird er Bild für Bild neu gezeichnet. Anker
 * und Flosse schwingen dabei weiter, statt jedes Mal von vorn zu beginnen.
 */
export function useImTakt(zug, bild) {
  const takt = useRef(null);
  useLayoutEffect(() => {
    takt.current ??= document.timeline.currentTime;
    for (const a of zug.current.getAnimations({ subtree: true })) if (a.effect.target !== zug.current && a.playState === "running") a.startTime = takt.current;
  }, bild);
}
