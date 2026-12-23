/*
 * Zuziehen mit dem Finger (Regel 258): Steht etwas ganz oben, folgt es dem
 * Finger nach unten, seine Ecken werden rund, dahinter liegt, wohin es
 * zurückgeht. Losgelassen läuft es mit dem Tempo des Fingers weiter, zu oder
 * zurück (Regel 263).
 *
 *   useZuziehen        der Zug selbst, für Fach (Brieftasche.jsx) und Blätter (basis.jsx)
 *   useSeiteZuziehen   eine ganze Seite samt der dahinter (Stapelseite.jsx)
 *
 * Gezeichnet wird unmittelbar bei der Fingerbewegung (Regel 257). Der Horcher
 * hängt von Anfang an am Fenster und ist nicht „passiv“: Sonst übernähme das
 * iPhone die Bewegung zum Scrollen und ließe sie nicht mehr her.
 */

import { useEffect, useLayoutEffect, useRef } from "react";
import { ecken, gehtZu, tempoAmEnde, zugAuf, zugFolgt } from "../core/zuziehen.js";
import { FEDER, federlauf, gummi } from "../core/feder.js";
import { jetzigerWeg, stelleBei, zurueckFuehrtNach } from "./wege.js";
import { landeplatz, zugehen } from "./aufgehen.js";
import { anzahlOffen } from "./dialogstapel.js";
import { bewegt } from "./uebergang.js";

/* Hier gehört der Finger dem, was er berührt. */
const EIGENES = "textarea, select, input[type=range], input:focus, [contenteditable=true], math-field, [data-griff]";
const VERFLIEGT = 140;         // ms: So schnell verfliegt der Schwung, während die nächste Seite entsteht

const amHandy = () => window.matchMedia("(max-width: 860px)").matches;
const um = (weg) => `translateY(${weg.toFixed(1)}px)`;

/** Darf der Zug unter dem Finger beginnen? Nicht, wo etwas gescrollt ist oder selbst gezogen wird. */
function frei(ziel, wurzel) {
  if (ziel.closest(EIGENES) || window.getSelection()?.type === "Range") return false;
  for (let el = ziel; el && el !== wurzel.parentElement; el = el.parentElement)
    if (el.scrollTop > 0 || getComputedStyle(el).touchAction === "none") return false;
  return true;
}

/**
 * `wurzel()` nennt das Element, in dem der Finger aufsetzen muss; `darf(ziel)`
 * fragt vorher, `hinauf()`, ob der obere Rand nachgeben soll, `hoch()` nennt
 * die Höhe. Dazu `folgen(weg)`, `schliessen(tempo)` und `zurueck(tempo)`.
 * `beginnt()` sagt, wie weit unten das Ganze gerade noch steht, wenn man es
 * beim Zurückfedern wieder fasst.
 */
export function useZuziehen({ an, ...handlungen }) {
  const ruf = useRef(null);
  ruf.current = handlungen;
  useEffect(() => {
    if (!an) return undefined;
    let z = null, zeiger = null;
    const zeigerAb = (e) => { zeiger = e.pointerId; };
    const ab = (e) => {
      const lief = z;
      z = null;
      if (lief?.zieht) ruf.current.zurueck(0);         // ein zweiter Finger
      const w = ruf.current.wurzel();
      if (e.touches.length !== 1 || !w || !amHandy() || ruf.current.darf?.(e.target) === false) return;
      /* Unter kurzem Inhalt liegt nur noch der Grund, der die Seite umgibt. */
      if (!(w.contains(e.target) ? frei(e.target, w) : ruf.current.auchDaneben && e.target.contains(w))) return;
      z = zugAuf(e.touches[0].clientX, e.touches[0].clientY, e.timeStamp, Boolean(ruf.current.hinauf?.()));
    };
    const folgt = (e) => {
      if (!z) return;
      const { clientX: x, clientY: y } = e.touches[0], zog = z.zieht, dy = y - z.y;
      /* Eine Karte wird umgeordnet, eine Säule ist gehoben: Das geht vor. */
      if (!zog && e.defaultPrevented) { z = null; return; }
      const was = zugFolgt(z, x, y, e.timeStamp);
      if (was === "nein" || !e.cancelable) { z = null; if (zog) ruf.current.zurueck(0); return; }
      if (was === "zieht" || ((z.hinauf ? Math.abs(dy) : dy) >= 3 && Math.abs(dy) >= Math.abs(x - z.x))) e.preventDefault();
      if (was !== "zieht") return;
      if (!zog) {
        const noch = ruf.current.beginnt() || 0;
        z.y -= noch; z.weg += noch;
        /* Was darunter liegt, soll nicht weiter mitlesen: kein Halten, keine Linie, kein Tipp. */
        e.target.dispatchEvent(new PointerEvent("pointercancel", { bubbles: true, pointerId: zeiger, pointerType: "touch" }));
      }
      ruf.current.folgen(z.weg);
    };
    const los = (e) => {
      const war = z;
      z = null;
      if (!war?.zieht) return;
      if (e.cancelable) e.preventDefault();                     // kein Klick hinterher
      const tempo = tempoAmEnde(war, e.timeStamp), hoch = ruf.current.hoch?.() || window.innerHeight;
      if (e.type === "touchend" && gehtZu(war, e.timeStamp, hoch)) ruf.current.schliessen(tempo); else ruf.current.zurueck(tempo);
    };
    window.addEventListener("pointerdown", zeigerAb, true);
    window.addEventListener("touchstart", ab, { passive: true });
    window.addEventListener("touchmove", folgt, { passive: false });
    window.addEventListener("touchend", los, { passive: false });
    window.addEventListener("touchcancel", los);
    return () => {
      window.removeEventListener("pointerdown", zeigerAb, true);
      window.removeEventListener("touchstart", ab);
      window.removeEventListener("touchmove", folgt);
      window.removeEventListener("touchend", los);
      window.removeEventListener("touchcancel", los);
    };
  }, [an]);
}

/**
 * Ein Zug an `teile` (alles, was dem Finger folgt); `runde` davon bekommen
 * Ecken, `tuch` wird mit dem Weg durchsichtig, `nachgiebig` ist es auch nach
 * oben. `folgen(weg)` setzt sie, `federn(danach, tempo)` lässt sie an ihren
 * Platz zurück, `hinaus(danach, tempo)` unten hinaus, `lassen()` nimmt alles
 * wieder weg.
 */
export function zugAn(teile, { runde = [], tuch = null, nachgiebig = false } = {}) {
  const hoch = teile[0].offsetHeight;
  let weg = 0, laeufe = [], gilt = 0;
  const hell = (d) => Math.min(1, Math.max(0, 1 - d / hoch));
  const setzen = (d) => {
    for (const el of teile) el.style.transform = d === null ? "" : um(d);
    for (const el of runde) el.style.borderTopLeftRadius = el.style.borderTopRightRadius = d === null ? "" : ecken(d) + "px";
    if (tuch) tuch.style.opacity = d === null ? "" : hell(d).toFixed(3);
  };
  const halten = () => { gilt += 1; laeufe.forEach((l) => l.cancel()); laeufe = []; };
  const laufen = (danach, { orte, dauer }, bleibt) => {
    if (!bewegt()) { danach(); return; }
    const art = { duration: dauer, fill: bleibt ? "forwards" : "none" };
    laeufe = [...teile.map((el) => el.animate({ transform: orte.map(um) }, art)),
      ...(tuch ? [tuch.animate({ opacity: orte.map(hell) }, art)] : []),
      ...runde.map((el) => { const r = orte.map((d) => ecken(d) + "px"); return el.animate({ borderTopLeftRadius: r, borderTopRightRadius: r }, art); })];
    const dieser = gilt += 1;
    laeufe[0].finished.then(() => { if (gilt === dieser) danach(); }).catch(() => {});
  };
  return {
    folgen: (d) => { weg = d >= 0 ? d : nachgiebig ? -gummi(-d, hoch) : 0; setzen(weg); },
    federn: (danach, tempo = 0) => {
      const lauf = federlauf(weg, 0, tempo, nachgiebig && Math.abs(tempo) > 0.3 ? FEDER.schwingt : FEDER.zurueck);
      /* Eine ganze Seite hat unter sich nichts, was über den Rand hinaus zu sehen sein dürfte. */
      if (!nachgiebig) lauf.orte = lauf.orte.map((d) => Math.max(0, d));
      setzen(null);
      laufen(() => { halten(); danach?.(); }, lauf);
    },
    hinaus: (danach, tempo = 0) => laufen(danach,
      federlauf(weg, Math.max(weg + 1, window.innerHeight - teile[0].getBoundingClientRect().top + weg), tempo, FEDER.zu, { hinaus: true }), true),
    /** Läuft mit seinem Schwung aus, solange die nächste Seite nicht bereitsteht. → wie schnell es gerade noch ist */
    weiter: (tempo) => {
      const v = Math.max(0.15, tempo), orte = Array.from({ length: 41 }, (_, i) => weg + v * VERFLIEGT * (1 - Math.exp((-i * 15) / VERFLIEGT)));
      const seit = performance.now();
      laufen(() => {}, { orte, dauer: 600 }, true);
      return () => v * Math.exp((seit - performance.now()) / VERFLIEGT);
    },
    /** Wie weit unten es gerade steht. */
    steht: () => new DOMMatrix(getComputedStyle(teile[0]).transform).m42,
    lassen: () => { halten(); setzen(null); },
  };
}

/**
 * Eine ganze Seite. Dahinter liegt die, zu der es zurückgeht: Die Hauptseiten
 * stehen noch im Speicher der Bühne, verborgen, und werden dafür hervorgeholt.
 * `inhalt` liegt in der Seite, `ersatz` und `zu` wie beim Pfeil oben.
 */
export function useSeiteZuziehen({ an, inhalt, weg, ersatz, zu }) {
  const lage = useRef(null);                       // { blatt, hinten, tuch, zug }
  const raeumen = () => {
    const l = lage.current;
    lage.current = null;
    if (!l) return;
    l.zug.lassen();
    delete l.blatt.dataset.zu;
    if (!l.hinten) return;
    delete l.hinten.dataset.hinten;
    l.tuch.remove();
    l.hinten.inert = false;
    /* Ist sie inzwischen selbst dran, zeigt sie die Bühne. */
    if (l.hinten.dataset.weg !== jetzigerWeg()) l.hinten.style.setProperty("display", "none", "important");
  };
  useLayoutEffect(() => raeumen, []);
  useZuziehen({
    an, auchDaneben: true,
    wurzel: () => inhalt.current?.closest("main"),
    darf: () => window.scrollY <= 0 && !anzahlOffen(),
    beginnt: () => {
      const noch = lage.current?.zug.steht() || 0;
      raeumen();
      const blatt = inhalt.current.closest("main"), ziel = zurueckFuehrtNach(ersatz);
      const hinten = [...document.querySelectorAll("main[data-weg]")].find((m) => m !== blatt && m.dataset.weg === ziel) || null;
      /* Ein Fach und sein Stapel haben dieselbe Farbe: Abgedunkelt hebt sich das Blatt davon ab. */
      const tuch = document.createElement("i");
      tuch.className = "schleier-tuch hinten-tuch";
      lage.current = { blatt, hinten, tuch, zug: zugAn([blatt], { runde: [blatt], tuch }) };
      blatt.dataset.zu = "";
      if (hinten) {
        hinten.dataset.hinten = "";
        hinten.inert = true;
        hinten.style.setProperty("display", "block", "important");
        hinten.append(tuch);
        hinten.scrollTop = stelleBei(ziel);
      }
      return noch;
    },
    folgen: (d) => lage.current.zug.folgen(d),
    zurueck: (tempo) => lage.current?.zug.federn(raeumen, tempo),
    schliessen: (tempo) => {
      const { hinten, zug } = lage.current, platz = hinten && landeplatz(weg, hinten);
      if (platz && bewegt() && typeof document.startViewTransition === "function") zugehen(weg, zu, platz, zug.weiter(tempo));
      else zug.hinaus(zu, tempo);
    },
  });
}
