/*
 * Seiten gehen ineinander über: Eine Karte wächst zur Seite (aufgehen.js),
 * Unterseiten schieben sich am Handy von rechts herein.
 *
 * Bewegen tut der Browser. `startViewTransition` fotografiert die Seite vorher
 * und nachher; was beidseits denselben `view-transition-name` trägt, geht
 * ineinander über. Eigene Bewegungen davor hakten, weil der Browser in jedem
 * Bild die ganze Seite neu setzte.
 *
 * Dazwischen steht das Bild still, darum muss das Warten kurz sein:
 * `wegGesetzt` meldet, sobald die neue Seite steht, erst dann wird
 * fotografiert. Bleibt der Wegwechsel aus, greift die Notbremse. Kennt der
 * Browser das nicht oder sind Bewegungen abgestellt, geht es ohne weiter.
 */

const NOTBREMSE = 500;   // ms
let wartet = null;

/** Aus der App: Der neue Weg gilt. Eine Seite, die noch lädt, steht erst danach. */
export function wegGesetzt() {
  const fertig = wartet;
  wartet = null;
  if (!fertig) return;
  const sehen = () => (document.querySelector(".seite-laedt") ? setTimeout(sehen, 16) : fertig());
  sehen();
}

/** Sollen Bewegungen laufen? „Ruhige Oberfläche“ setzt `--wechsel` auf 0. */
export function bewegt() {
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return false;
  const w = getComputedStyle(document.documentElement).getPropertyValue("--wechsel");
  return parseFloat(w) > 0;
}

/** `weiter` führt auf die neue Seite. `schub`: "vor" | "zurueck" schiebt sie ganz. */
export function wachsend(weiter, schub = null) {
  if (typeof document.startViewTransition !== "function" || !bewegt()) { weiter(); return; }
  const wurzel = document.documentElement;
  const weg = () => { wurzel.classList.remove("im-uebergang"); delete wurzel.dataset.schub; };
  wurzel.classList.add("im-uebergang");
  if (schub) wurzel.dataset.schub = schub;
  const ab = setTimeout(weg, 2000);
  const lauf = document.startViewTransition(() => new Promise((fertig) => {
    wartet = fertig;
    setTimeout(fertig, NOTBREMSE);      // zweimal eingelöst schadet nicht
    weiter();
  }));
  /* Übersprungen (etwa weil die Seite im Hintergrund lag) ist kein Fehler:
     Die neue Seite steht trotzdem, nur ohne Bewegung. */
  lauf.ready.catch(() => {});
  lauf.finished.catch(() => {}).finally(() => { clearTimeout(ab); weg(); });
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
