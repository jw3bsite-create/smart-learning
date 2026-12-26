/*
 * Der Wechsel zwischen den Schritten des ersten Starts. Am Telefon bleibt die
 * alte Seite stehen, bis sie nicht mehr zu sehen ist: Vom Willkommen fährt die
 * Kamera hinunter (core/abtauchen.js), sonst geht erst die alte, dann kommt die
 * neue. Am PC wechselt die Seite wie immer sofort, dort fährt das Wasser daneben.
 *
 * Die Fahrt bewegt das Blatt, das Ein- und Ausblenden seinen Inhalt. So
 * vertragen sich beide, wenn jemand unterwegs weitertippt. Bewegen tut der
 * Browser; in Ruhe trägt kein Teil eine Bewegung.
 */

import { useCallback, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { DA_MS, FAHRT_KURVE, FAHRT_MS, UMGELENKT_KURVE, WEG_MS, bahnen } from "../../core/abtauchen.js";
import { bewegt } from "../uebergang.js";

const OBEN = "willkommen";
const SCHMAL = "(max-width: 860px)";
const horchen = (fn) => { const m = window.matchMedia(SCHMAL); m.addEventListener("change", fn); return () => m.removeEventListener("change", fn); };
/** Dieselbe Grenze wie im Stilblatt, gleich ob mit Finger oder Maus. */
export const useSchmal = () => useSyncExternalStore(horchen, () => window.matchMedia(SCHMAL).matches);

const inhalt = (blatt) => blatt.firstElementChild;
const deckung = (el) => Number(getComputedStyle(el).opacity);

/** Führt die Bewegungen einer Hülle. `entfernen(bild)` nimmt ein altes Blatt aus dem Dokument. */
function fuehrung(huelle, entfernen) {
  let fahrt = null;                              // { von, nach, teile } solange die Kamera unterwegs ist
  let ort = 0, wartet = 0;
  const blenden = new Map(), gesehen = new WeakSet();
  const feld = () => huelle.querySelector(".tauchfeld");
  const jetzt = () => { if (!fahrt) return ort; const p = fahrt.teile[0].effect.getComputedTiming().progress ?? 1; return fahrt.von + (fahrt.nach - fahrt.von) * p; };

  const blende = (blatt, von, nach, dauer, delay, danach) => {
    blenden.get(blatt)?.cancel();
    const a = inhalt(blatt).animate([{ opacity: von }, { opacity: nach }], { duration: dauer, delay, easing: "ease-out", fill: "both" });
    blenden.set(blatt, a);
    a.onfinish = () => { if (danach) danach(); else { a.cancel(); blenden.delete(blatt); } };
  };
  /* Was noch nicht zu sehen ist, nimmt keinen Tipp an: Sonst träfe ein doppelter Tipp auf „Weiter“ blind die neue Seite. */
  const blind = (blatt, ms) => {
    clearTimeout(wartet);
    blatt.style.pointerEvents = "none";
    wartet = setTimeout(() => { blatt.style.pointerEvents = ""; }, ms);
  };
  const fahren = (blaetter, nach) => {
    const von = jetzt(), alt = fahrt, el = feld();
    el.style.display = "";                       // erst zeigen, dann messen
    const b = bahnen(von, nach, el.clientHeight);
    const zeit = { duration: FAHRT_MS, easing: alt ? UMGELENKT_KURVE : FAHRT_KURVE, fill: "both" };
    const teile = [[el.querySelector(".tf-welt"), b.welt], [el.querySelector(".tf-lot"), b.lot], [el.querySelector(".tf-nebel"), b.nebel],
      ...blaetter.map((x) => [x, x.dataset.bild === OBEN ? b.oben : b.unten])].map(([x, bilder]) => x.animate(bilder, zeit));
    alt?.teile.forEach((a) => a.cancel());
    const diese = fahrt = { von, nach, teile };
    teile[0].onfinish = () => {
      if (fahrt !== diese) return;
      ort = nach;
      fahrt = null;
      if (nach) el.style.display = "none";
      /* Die alte Seite behält ihr letztes Bild, bis sie weg ist: Sonst stünde sie einen Augenblick über der neuen. */
      teile.forEach((a) => { const x = a.effect.target; if (!x.dataset.bild || (x.dataset.bild === OBEN) === !nach) a.cancel(); });
      [...huelle.children].forEach((x) => { if (x.dataset.bild && (x.dataset.bild === OBEN) === Boolean(nach)) entfernen(x.dataset.bild); });
    };
  };

  return {
    /** Sofort an Ort und Stelle: beim Öffnen, am PC und wenn sich nichts bewegen soll. */
    stellen(bild) {
      clearTimeout(wartet);
      fahrt?.teile.forEach((a) => a.cancel());
      blenden.forEach((a) => a.cancel());
      blenden.clear();
      fahrt = null;
      ort = bild === OBEN ? 0 : 1;
      if (feld()) feld().style.display = ort ? "none" : "";
      for (const x of huelle.children) {
        if (!x.dataset.bild) continue;
        x.style.top = x.style.pointerEvents = "";
        gesehen.add(x);
        if (x.dataset.bild !== bild) entfernen(x.dataset.bild);
      }
    },
    /** Zum Blatt `bild`; `rollte` ist, wie weit die alte Seite gerollt war. */
    hin(bild, rollte) {
      const blaetter = [...huelle.children].filter((x) => x.dataset.bild), neu = blaetter.find((x) => x.dataset.bild === bild);
      const kennt = gesehen.has(neu), nach = bild === OBEN ? 0 : 1, taucht = nach !== (fahrt ? fahrt.nach : ort);
      const unterwegs = Boolean(fahrt), war = kennt ? deckung(inhalt(neu)) : 0;
      gesehen.add(neu);
      /* Die neue Seite beginnt oben, die alte bleibt stehen, wo sie war. Kehrt eine um, die noch zu sehen ist, dann an ihre Stelle. */
      const zurueck = war > 0 ? Math.max(0, -(parseFloat(neu.style.top) || 0)) : 0;
      neu.style.top = "";
      for (const x of blaetter) if (x !== neu) x.style.top = (parseFloat(x.style.top) || 0) - rollte + zurueck + "px";
      window.scrollTo(0, zurueck);

      const da = [];
      for (const x of blaetter) {
        if (x === neu || x.dataset.bild === OBEN) continue;
        if (deckung(inhalt(x)) * deckung(x) > 0.01) da.push(x); else entfernen(x.dataset.bild);
      }
      if (nach) {
        for (const x of da) blende(x, deckung(inhalt(x)), 0, WEG_MS, 0, () => entfernen(x.dataset.bild));
        if (da.length) blende(neu, 0, 1, DA_MS, WEG_MS);
        else if (kennt || !taucht) blende(neu, war, 1, DA_MS, 0);
      }
      if (taucht) fahren([neu, ...da.filter(() => !nach), ...blaetter.filter((x) => x !== neu && x.dataset.bild === OBEN)], nach);
      blind(neu, unterwegs ? 0 : taucht ? FAHRT_MS * 0.55 : da.length ? WEG_MS + 40 : 0);
    },
    ende() { clearTimeout(wartet); fahrt?.teile.forEach((a) => a.cancel()); blenden.forEach((a) => a.cancel()); },
  };
}

/** Welche Seiten im Dokument stehen, die jetzige und was noch vergeht: `[{ bild, stand }]`. Eine alte behält den Stand, mit dem sie zuletzt dran war. */
export function useBlaetter(bild, stand, schmal) {
  const huelle = useRef(null), lenkt = useRef(null), gerollt = useRef(0), dran = useRef(bild), vorher = useRef(null);
  const [liste, setListe] = useState([{ bild, stand }]);
  /* Vor dem Zeichnen gemerkt: Danach hätte der Browser schon auf die neue Höhe gekürzt. */
  if (dran.current !== bild) { gerollt.current = window.scrollY; dran.current = bild; }
  const eines = liste.find((b) => b.bild === bild);
  if (eines?.stand !== stand || (!schmal && liste.length > 1)) {
        const neu = { bild, stand };
    setListe(!schmal ? [neu] : eines ? liste.map((b) => (b === eines ? neu : b)) : [...liste, neu]);
  }
  const entfernen = useCallback((alt) => setListe((l) => (alt === dran.current ? l : l.filter((b) => b.bild !== alt))), []);
  useLayoutEffect(() => { lenkt.current = fuehrung(huelle.current, entfernen); return () => { lenkt.current.ende(); lenkt.current = null; vorher.current = null; }; }, []);
  useLayoutEffect(() => {
    const alt = vorher.current, wechselt = alt && alt.bild !== bild;
    vorher.current = { bild, schmal };
    if (wechselt && schmal && alt.schmal && bewegt()) lenkt.current.hin(bild, gerollt.current);
    else { lenkt.current.stellen(bild); if (wechselt || !alt) window.scrollTo(0, 0); }
    if (!wechselt || !schmal) return;
    /* Der Fokus geht mit, sonst läge er in der alten, stillgelegten Seite. */
    const blatt = huelle.current.querySelector(`[data-bild="${bild}"]`), ziel = blatt.querySelector("h1") || blatt;
    if (blatt.contains(document.activeElement)) return;
    ziel.tabIndex = -1;
    ziel.focus({ preventScroll: true });
  }, [bild, schmal]);
  return { huelle, liste };
}
