/*
 * Ein Stapel oder Fach geht auf: Seine Karte wächst zur Seite, und beim
 * Zurück schrumpft die Seite wieder in sie hinein. Den Übergang zeichnet der
 * Browser (uebergang.js); beide Seiten tragen dafür denselben Namen,
 * `seite` — die Karte in der Liste und der farbige Kopf der Seite.
 */

import { gehe } from "./wege.js";
import { wachsend } from "./uebergang.js";

let offen = null;     // der Weg, dessen Karte zuletzt aufging

/* Ein Name darf nur einmal vorkommen, sonst fällt der Übergang aus. */
function namenLoesen() {
  for (const el of document.querySelectorAll('[style*="view-transition-name"]')) el.style.viewTransitionName = "";
}

/** Die Karte `el` geht zur Seite `weg` auf. */
export function aufgehen(el, weg) {
  namenLoesen();
  offen = weg;
  if (!el) { gehe(weg); return; }
  el.style.viewTransitionName = "seite";
  wachsend(() => gehe(weg));
}

/** Zurück; war die Seite aus einer Karte aufgegangen, geht sie dorthin zu. */
export function zugehen(weg, tun) {
  namenLoesen();
  if (offen === weg) wachsend(tun); else tun();
}

/** Schrumpft die Seite gerade in diese Karte zurück? */
export const istAufgegangen = (weg) => offen === weg && document.documentElement.classList.contains("im-uebergang");

