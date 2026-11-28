/*
 * Wischen auf einer Karte, wie bei Quizlet.
 *
 * Die Karte folgt dem Finger. Weit oder schnell genug nach rechts heißt „Weiß
 * ich“, nach links „Noch üben“; dann fliegt sie hinaus und die nächste kommt.
 * Sonst federt sie zurück. Tippen dreht sie um, senkrecht blättert die Seite.
 * Mit der Maus geht es genauso.
 *
 * Nur für die Übungsmodi gedacht. Im Abrufen wird nicht gewischt: Dort steht
 * vor jeder Bewertung das Aufdecken, und ein Wisch wäre eine Note im
 * Vorbeigehen.
 *
 * Während des Ziehens wird **nicht** neu gezeichnet: Die Verschiebung geht
 * unmittelbar an das Element. Früher lief jede Fingerbewegung durch React —
 * mit Formelsatz und allem —, und das Wischen ruckelte (Nutzer, 28.11.2026).
 */

import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { flushSync } from "react-dom";
import { ANLAUF, wischAchse, wischRichtung, wischTempo } from "../core/wisch.js";

const SCHWELLE = 80;    // Punkte, ab denen ein langsamer Wisch zählt
const FLUG = 180;       // Millisekunden, bis die Karte draußen ist

/**
 * Der Zug zur Seite: erkennt Tippen, waagrechtes Ziehen und Scrollen.
 *
 * `ref` und `griffe` gehören an ein Element, das beim Ziehen stehen bleibt
 * (nicht an die Karte, die sich bewegt oder ausgetauscht wird), mit
 * `touch-action: pan-y`. `ziehen(x)` bekommt den Weg seit dem Erkennen,
 * `losgelassen(weg, tempo)` den ganzen Weg.
 */
export function useQuerzug(handlungen) {
  const ruf = useRef(handlungen);
  ruf.current = handlungen;
  const zug = useRef(null);
  const gewischt = useRef(false);
  const ab = useRef(null);

  /*
   * `touch-action: pan-y` allein genügt auf dem iPhone nicht: Beginnt ein
   * Wisch etwas schräg, übernimmt der Browser ihn zum Blättern und die Karte
   * federt zurück. Darum wird das Blättern abgewehrt, sobald der Zug eher
   * waagrecht ist — das geht nur mit einem Horcher, der nicht „passiv“ ist
   * (die von React sind es).
   */
  const ref = useCallback((el) => {
    ab.current?.();
    ab.current = null;
    if (!el) return;
    const sperren = (e) => {
      const s = zug.current;
      const t = e.touches[0];
      if (!s || !t || e.touches.length > 1 || !e.cancelable) return;
      const x = t.clientX - s.x, y = t.clientY - s.y;
      if (s.achse === true || (s.achse === null && Math.abs(x) >= 3 && Math.abs(x) >= Math.abs(y))) {
        e.preventDefault();
      }
    };
    el.addEventListener("touchmove", sperren, { passive: false });
    ab.current = () => el.removeEventListener("touchmove", sperren);
  }, []);

  const eigener = (e) => zug.current && zug.current.id === e.pointerId;

  const griffe = {
    onPointerDown: (e) => {
      gewischt.current = false;       // auch wenn der Tipp gleich einem Knopf gilt
      if (e.isPrimary === false || e.button > 0) return;
      // In Feldern und Tonreglern gehört der Zug ihnen selbst.
      if (e.target.closest("input, textarea, select, audio")) { zug.current = null; return; }
      if (ruf.current.beginnt?.() === false) return;
      /* Auch auf Knöpfen darf ein Wisch beginnen: Der Vorlese-Knopf sitzt
         mitten auf der Karte, genau unter dem Daumen. Ein Tipp bleibt seiner
         (kein Umdrehen), nach einem Wisch zählt sein Klick nicht. */
      zug.current = { id: e.pointerId, x: e.clientX, y: e.clientY, achse: null, versatz: 0,
        knopf: Boolean(e.target.closest("button, a, [role='button']")),
        proben: [{ x: e.clientX, t: e.timeStamp }] };
    },
    onPointerMove: (e) => {
      if (!eigener(e)) return;
      const s = zug.current;
      const x = e.clientX - s.x;
      if (s.achse === null) {
        s.achse = wischAchse(x, e.clientY - s.y);
        if (s.achse === null) return;
        if (!s.achse) { zug.current = null; return; }
        /* Ab hier zählt der Weg von der jetzigen Stelle, damit die Karte
           nicht um den Anlauf springt. */
        s.versatz = Math.sign(x) * Math.min(Math.abs(x), ANLAUF);
        e.currentTarget.setPointerCapture?.(e.pointerId);
        gewischt.current = true;
        ruf.current.erkannt?.();
      }
      s.proben.push({ x: e.clientX, t: e.timeStamp });
      if (s.proben.length > 12) s.proben.shift();
      ruf.current.ziehen(x - s.versatz);
    },
    onPointerUp: (e) => {
      if (!eigener(e)) return;
      const s = zug.current;
      zug.current = null;
      if (s.achse === null) { if (!s.knopf) ruf.current.tippen?.(); return; }
      s.proben.push({ x: e.clientX, t: e.timeStamp });
      ruf.current.losgelassen(e.clientX - s.x, wischTempo(s.proben, e.timeStamp));
      /* Kommt kein Klick hinterher, darf der Merker nicht liegen bleiben. */
      setTimeout(() => { gewischt.current = false; }, 350);
    },
    onPointerCancel: (e) => {
      if (!eigener(e)) return;
      const s = zug.current;
      zug.current = null;
      if (s.achse) ruf.current.abbruch?.();
    },
    // Auf einen Wisch folgt ein Klick; der darf die Karte nicht umdrehen.
    onClickCapture: (e) => {
      if (!gewischt.current) return;
      gewischt.current = false;
      e.stopPropagation(); e.preventDefault();
    },
    // Bilder ließen sich mit der Maus wegziehen, statt die Karte zu wischen.
    onDragStart: (e) => e.preventDefault(),
  };

  return { ref, griffe };
}

/**
 * Eine Karte, die man nach links oder rechts hinauswischt. `ref`/`griffe`
 * gehören an die Bühne, `karte` an das Element, das mitläuft; darin zeigen
 * `.wisch-marke.gut` und `.wisch-marke.ueben`, wohin es geht. `schluessel`
 * nennt die gezeigte Karte.
 */
export function useWischen({ links, rechts, aktiv = true, schluessel }) {
  const karte = useRef(null);
  const flug = useRef(null);
  const ruf = useRef(null);
  ruf.current = { links, rechts, schluessel };

  const zeichne = (dx, gleitend) => {
    const el = karte.current;
    if (!el) return;
    el.style.transition = gleitend ? `transform ${FLUG}ms ease-out, opacity ${FLUG}ms ease-out` : "none";
    el.style.transform = dx ? `translate3d(${dx}px, 0, 0) rotate(${dx / 24}deg)` : "";
    el.style.willChange = dx && !gleitend ? "transform" : "";
    const anteil = Math.max(-1, Math.min(1, dx / SCHWELLE));
    for (const [wahl, wert] of [[".wisch-marke.gut", anteil], [".wisch-marke.ueben", -anteil]]) {
      const marke = el.querySelector(wahl);
      if (marke) marke.style.opacity = Math.max(0, Math.min(1, wert * 1.4));
    }
  };

  /* Zurück an den Platz, ohne Gleiten: Dort steht jetzt die nächste Karte, und
     die soll erscheinen, nicht von der Seite hereinrutschen. */
  const ruhe = () => {
    if (flug.current) { clearTimeout(flug.current.uhr); flug.current = null; }
    zeichne(0, false);
    if (karte.current) { karte.current.style.opacity = ""; karte.current.style.pointerEvents = ""; }
  };

  const vollenden = () => {
    const f = flug.current;
    if (!f) return;
    clearTimeout(f.uhr);
    flug.current = null;
    /* Nur, wenn noch dieselbe Karte da ist — wer während des Flugs einen Knopf
       drückt, soll nicht die nächste gleich mit bewerten. */
    if (f.schluessel === ruf.current.schluessel) {
      flushSync(() => (f.richtung > 0 ? ruf.current.rechts : ruf.current.links)());
    }
    ruhe();
  };

  const { ref, griffe } = useQuerzug({
    beginnt: () => {
      vollenden();          // der nächste Wisch wartet nicht auf den Flug
      return aktiv && Boolean(karte.current);
    },
    ziehen: (dx) => zeichne(dx, false),
    losgelassen: (weg, tempo) => {
      const richtung = wischRichtung(weg, tempo, SCHWELLE);
      if (!richtung || !karte.current) { zeichne(0, true); return; }
      const el = karte.current;
      el.style.transition = `transform ${FLUG}ms ease-out, opacity ${FLUG}ms ease-out`;
      el.style.transform = `translate3d(${richtung * 130}%, 0, 0) rotate(${richtung * 14}deg)`;
      el.style.opacity = "0";
      /* Während sie fliegt, geht der Finger durch sie hindurch zur Bühne —
         die bleibt, wenn die Karte ausgetauscht wird. */
      el.style.pointerEvents = "none";
      flug.current = { richtung, schluessel: ruf.current.schluessel, uhr: setTimeout(vollenden, FLUG) };
    },
    abbruch: () => zeichne(0, true),
  });

  useLayoutEffect(() => { ruhe(); }, [schluessel]);
  useEffect(() => () => clearTimeout(flug.current?.uhr), []);

  return { ref, griffe, karte };
}
