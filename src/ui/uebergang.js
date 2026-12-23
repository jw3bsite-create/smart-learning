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
 */

const WUNSCH_GILT = 1500;   // ms
let wunsch = null;
let lauf = null;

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

/** Wechselt die Seite: `tun` setzt die neue, die schon bereitsteht. */
export function uebergehen(art, tun) {
  if (!art || typeof document.startViewTransition !== "function" || !bewegt()) { tun(); return; }
  const wurzel = document.documentElement;
  const raeumen = () => {
    if (lauf !== dieser) return;
    lauf = null;
    wurzel.classList.remove("im-uebergang");
    delete wurzel.dataset.schub;
    art.vorbei?.();
  };
  wurzel.classList.add("im-uebergang");
  if (art.schub) wurzel.dataset.schub = art.schub; else delete wurzel.dataset.schub;
  art.vorher?.();
  const dieser = document.startViewTransition(() => { tun(); art.nachher?.(); });
  lauf = dieser;
  /* Übersprungen (etwa weil die Seite im Hintergrund lag) ist kein Fehler:
     Die neue Seite steht trotzdem, nur ohne Bewegung. */
  dieser.ready.catch(() => {});
  dieser.updateCallbackDone?.catch(() => {});
  dieser.finished.catch(() => {}).finally(raeumen);
}

/*
 * Solange ein Übergang läuft, liegen seine Bilder über der Seite, und der
 * Browser verschluckt jede Berührung. Darum endet der Übergang, sobald ein
 * Finger aufsetzt, und der Tipp geht an das, was darunter liegt.
 */
let durch = null;
if (typeof document !== "undefined") {
  document.addEventListener("pointerdown", (e) => {
    durch = null;
    if (!lauf) return;
    lauf.skipTransition();
    if (e.target === document.documentElement) durch = { x: e.clientX, y: e.clientY };
  }, true);
  document.addEventListener("click", (e) => {
    const d = durch;
    durch = null;
    if (!d || e.target !== document.documentElement) return;
    document.elementFromPoint(d.x, d.y)?.closest("button, a, [role=button], input, textarea, label")?.click();
  }, true);
}

/*
 * Was beim Wechsel vom Lernsnack ins große Abrufen mitgeht (27.11.2026).
 *
 * Vorher begann die Karte dort von vorn: Wer seine Antwort getippt und
 * aufgedeckt hatte und dann auf die Frage tippte, stand wieder bei der
 * Einschätzung, die Antwort war weg (vom Nutzer gemeldet). Jetzt übergibt
 * der Snack seinen Stand — Einschätzung, Eingabe, ob aufgedeckt, und die
 * Uhren —, und das Abrufen macht genau dort weiter.
 *
 * Neben dem Modul statt in der Adresse: Die getippte Antwort gehört nicht
 * in den Verlauf. Sie gilt nur für diese Karte und nur zwei Minuten.
 */
const UEBERGABE_GILT = 120000;
const uebergabe = { schluessel: null, zeit: 0 };

export function uebergeben(stand) {
  Object.assign(uebergabe, stand, { zeit: Date.now() });
}

/** Der übergebene Stand für diese Karte, oder null. Mehrfach lesbar (Fallstrick 75). */
export function uebernehmen(schluessel) {
  if (!schluessel || uebergabe.schluessel !== schluessel) return null;
  if (Date.now() - uebergabe.zeit > UEBERGABE_GILT) return null;
  return { ...uebergabe };
}

/** Die Karte ist bewertet — der Stand gilt nicht mehr. */
export function uebergabeErledigt(schluessel) {
  if (uebergabe.schluessel === schluessel) uebergabe.zeit = 0;
}
