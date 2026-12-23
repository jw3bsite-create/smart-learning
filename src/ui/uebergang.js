/*
 * Seiten gehen ineinander über: Eine Karte wächst zur Seite (aufgehen.js),
 * Unterseiten schieben sich am Handy von rechts herein.
 *
 * Bewegen tut der Browser. `startViewTransition` fotografiert die Seite vorher
 * und nachher; was beidseits denselben `view-transition-name` trägt, geht
 * ineinander über. Eigene Bewegungen davor hakten, weil der Browser in jedem
 * Bild die ganze Seite neu setzte.
 *
 * Zwischen den Fotos steht das Bild still. Darum beginnt der Übergang erst,
 * wenn die neue Seite fertig gezeichnet bereitsteht (Buehne.jsx): Bis dahin
 * bleibt die alte stehen und lässt sich bedienen. Wer eine Seite öffnet, sagt
 * hier nur, wie gewechselt werden soll (`wuenschen`).
 *
 * Geht eine Karte gerade auf und tippt man schon auf Zurück, kehrt sie dort um,
 * wo sie ist (`umkehren`, Regel 263). Umdrehen kann der Browser einen Übergang
 * nicht, seine Bewegungen lassen sich aber anhalten und zurückstellen. Solange
 * steht im Dokument schon die neue Seite; die alte kommt, wenn ihr Bild wieder
 * ganz zu sehen ist.
 */

import { FEDER, feder, federlauf, federrest, kurve } from "../core/feder.js";

const WUNSCH_GILT = 1500;   // ms
let wunsch = null;
let lauf = null;            // { uebergang, art, von, rueck, schwung }
/* Dieselbe Kurve wie bei `seite` in stapel.css. */
const GANG = kurve(0.3, 0, 0.1, 1);
const GRUPPE = "::view-transition-group(seite)";

/** Wie der nächste Wechsel aussehen soll: `{ schub: "vor" | "zurueck" }` oder `{ vorher, nachher }` (aufgehen.js). */
export function wuenschen(art) { wunsch = { ...art, zeit: Date.now() }; }
/** Der Wunsch zum gerade begonnenen Wechsel. Ohne Wunsch (Wischen, Tasten des Browsers) bewegt sich nichts. */
export function wunschNehmen() {
  const w = wunsch;
  wunsch = null;
  return w && Date.now() - w.zeit < WUNSCH_GILT ? w : null;
}

/** Sollen Bewegungen laufen? „Ruhige Oberfläche“ setzt `--wechsel` auf 0. */
export function bewegt() {
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return false;
  const w = getComputedStyle(document.documentElement).getPropertyValue("--wechsel");
  return parseFloat(w) > 0;
}

/** Was der Browser im Übergang gerade bewegt. Kennt er das nicht, bleibt es leer und es geht wie sonst. */
const bewegungen = () => (document.getAnimations?.() || []).filter((a) => a.effect?.pseudoElement?.startsWith("::view-transition"));

/**
 * Aufs Blatt gelegt und losgelassen: Es läuft mit dem Schwung des Fingers an seinen Platz statt neu
 * anzufahren. Diese Bewegung gehört uns: Bliebe sie stehen, hinge sie auch am nächsten Übergang.
 */
function mitSchwung(l, tempo) {
  const alt = bewegungen().find((a) => a.effect.pseudoElement === GRUPPE), wurzel = document.documentElement;
  if (!alt) return;
  const lage = () => { const c = getComputedStyle(wurzel, GRUPPE), m = new DOMMatrix(c.transform); return { x: m.e, y: m.f, b: parseFloat(c.width), h: parseFloat(c.height) }; };
  alt.pause();
  alt.currentTime = 0;
  const von = lage();
  alt.currentTime = alt.effect.getComputedTiming().endTime - 0.01;
  const nach = lage();
  if (![...Object.values(von), ...Object.values(nach)].every(Number.isFinite)) { alt.currentTime = 0; alt.play(); return; }
  const { orte, dauer } = federlauf(von.y, nach.y, tempo, FEDER.landen), rest = federrest(FEDER.landen, orte.length);
  const zwischen = (k, i) => nach[k] + (von[k] - nach[k]) * rest[i];
  l.schwung = wurzel.animate(orte.map((y, i) => ({ transform: `translate(${zwischen("x", i)}px, ${y}px)`, width: zwischen("b", i) + "px", height: zwischen("h", i) + "px" })),
    { duration: dauer, fill: "both", pseudoElement: GRUPPE });
  alt.cancel();
}

/**
 * Zurück nach `weg`, während die Seite von dort noch aufgeht: Der Übergang
 * läuft rückwärts. → `landen(tun)`, das die alte Seite setzt, sobald er
 * angekommen ist, oder `null`, wenn es nichts umzudrehen gibt.
 */
export function umkehren(weg) {
  const l = lauf;
  if (!l || !l.art.umkehrbar || l.von !== weg || l.rueck) return null;
  const alle = bewegungen(), gruppe = alle.find((a) => a.effect.pseudoElement === GRUPPE);
  if (!gruppe || !Number.isFinite(gruppe.currentTime)) return null;
  const dauer = gruppe.effect.getComputedTiming().endTime, t0 = Math.min(gruppe.currentTime, dauer);
  const wo = GANG.bei(t0 / dauer), tempo = (GANG.bei(t0 / dauer + 0.01) - GANG.bei(t0 / dauer - 0.01)) / (0.02 * dauer);
  const f = feder(wo, 0, tempo, FEDER.zu), enden = alle.map((a) => a.effect.getComputedTiming().endTime);
  const stellen = (t) => alle.forEach((a, i) => { a.currentTime = Math.min(t, enden[i]); });
  for (const a of alle) a.pause();
  l.rueck = { da: false, tun: null };
  const fertig = () => {
    if (!l.rueck.tun || lauf !== l) return;
    const { tun } = l.rueck;
    l.rueck.tun = null;
    tun();
    l.uebergang.skipTransition();
  };
  let beginn = null;
  const bild = (jetzt) => {
    if (lauf !== l || l.rueck.da) return;
    beginn ??= jetzt - 1000 / 60;
    const p = Math.min(1, f(jetzt - beginn).ort);
    if (p > 0.002) { stellen(GANG.zurueck(p) * dauer); requestAnimationFrame(bild); return; }
    stellen(0);
    l.rueck.da = true;
    fertig();
  };
  requestAnimationFrame(bild);
  l.rueck.sofort = () => { l.rueck.da = true; fertig(); };
  return (tun) => {
    if (lauf !== l) { tun(); return; }
    l.rueck.tun = tun;
    if (l.rueck.da) fertig();
  };
}

/** Wechselt die Seite: `tun` setzt die neue, die schon bereitsteht. `von` ist der Weg der alten. */
export function uebergehen(art, tun, von = null) {
  if (!art || typeof document.startViewTransition !== "function" || !bewegt()) { tun(); return; }
  const wurzel = document.documentElement;
  const raeumen = () => {
    dieses.schwung?.cancel();
    if (lauf !== dieses) return;
    lauf = null;
    wurzel.classList.remove("im-uebergang");
    delete wurzel.dataset.schub;
    art.vorbei?.();
  };
  wurzel.classList.add("im-uebergang");
  if (art.schub) wurzel.dataset.schub = art.schub; else delete wurzel.dataset.schub;
  art.vorher?.();
  const dieser = document.startViewTransition(() => { tun(); art.nachher?.(); });
  const dieses = lauf = { uebergang: dieser, art, von, rueck: null, schwung: null };
  if (art.tempo) dieser.ready.then(() => { if (lauf === dieses) mitSchwung(dieses, art.tempo()); }).catch(() => {});
  /* Übersprungen (etwa weil die Seite im Hintergrund lag) ist kein Fehler:
     Die neue Seite steht trotzdem, nur ohne Bewegung. */
  dieser.ready.catch(() => {});
  dieser.updateCallbackDone?.catch(() => {});
  dieser.finished.catch(() => {}).finally(raeumen);
}

/*
 * Solange ein Übergang läuft, liegen seine Bilder über der Seite, und der
 * Browser verschluckt jede Berührung. Darum endet der Übergang, sobald ein
 * Finger aufsetzt, und der Tipp geht an das, was darunter liegt. Nur der Tipp
 * auf Zurück beendet ihn nicht: Er dreht ihn um.
 */
let durch = null;
const pfeilBei = (x, y) => [...document.querySelectorAll('.kopf button[aria-label="Zurück"]')].find((k) => {
  const r = k.getBoundingClientRect();
  return r.width && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
}) || null;
if (typeof document !== "undefined") {
  document.addEventListener("pointerdown", (e) => {
    durch = null;
    if (!lauf) return;
    const drauf = e.target === document.documentElement, pfeil = drauf && lauf.art.umkehrbar && !lauf.rueck ? pfeilBei(e.clientX, e.clientY) : null;
    if (drauf) durch = { x: e.clientX, y: e.clientY, pfeil };
    if (pfeil) return;
    if (lauf.rueck) lauf.rueck.sofort(); else lauf.uebergang.skipTransition();
  }, true);
  document.addEventListener("click", (e) => {
    const d = durch;
    durch = null;
    if (!d || e.target !== document.documentElement) return;
    if (d.pfeil) { d.pfeil.click(); return; }
    document.elementFromPoint(d.x, d.y)?.closest("button, a, [role=button], input, textarea, label")?.click();
  }, true);
}
