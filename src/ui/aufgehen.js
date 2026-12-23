/*
 * Ein Stapel geht auf: Seine Karte wächst zur Seite, und beim Zurück
 * schrumpft die Seite wieder in sie hinein. Den Übergang zeichnet der Browser
 * (uebergang.js); die Karte in der Liste und der farbige Kopf der Seite tragen
 * dafür denselben Namen, `seite`, und nur, solange er läuft: Ein Name darf
 * auf der Seite nur einmal vorkommen, sonst fällt der Übergang aus.
 */

import { gehe } from "./wege.js";
import { wuenschen } from "./uebergang.js";

let offen = null;     // { weg, el }: die Karte, die zuletzt aufging
let benannt = null;

function benennen(el) {
  if (benannt) benannt.style.viewTransitionName = "";
  benannt = el || null;
  if (benannt) benannt.style.viewTransitionName = "seite";
}
const vorbei = () => benennen(null);
const imBild = (el) => {
  const r = el?.isConnected ? el.getBoundingClientRect() : null;
  return Boolean(r && r.height && r.bottom > 0 && r.top < window.innerHeight);
};
const kopf = () => [...document.querySelectorAll(".stapel-kopf")].find(imBild);

/** Die Karte `el` geht zur Seite `weg` auf. */
export function aufgehen(el, weg) {
  offen = { weg, el };
  if (el) wuenschen({ vorher: () => benennen(el), nachher: () => benennen(kopf()), vorbei });
  gehe(weg);
}

/** Zurück; war die Seite aus einer Karte aufgegangen, geht sie dorthin zu. */
export function zugehen(weg, tun) {
  if (offen?.weg === weg) {
    const { el } = offen;
    wuenschen({ vorher: () => benennen(kopf()), vorbei,
      nachher: () => benennen(imBild(el) ? el : [...document.querySelectorAll('[data-auf="' + weg + '"]')].find(imBild)) });
  }
  tun();
}
