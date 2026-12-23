/*
 * Seiten und Blätter, die nicht im ersten Block der App liegen: Der Start
 * bleibt klein. Geladen werden sie trotzdem, bevor sie jemand braucht: kurz
 * nach dem Start, eine nach der anderen, wenn gerade nichts zu tun ist.
 * Ist ein Teil da, steht er beim Öffnen sofort, ohne Wartebild.
 */

import { createElement, lazy, useState } from "react";

const alle = [];

/** Wie `lazy`, nur ohne Umweg, sobald der Teil geladen ist. */
export function spaeter(laden) {
  let Da = null;
  const holen = () => laden().then((m) => { Da = m.default; return m; });
  const Faul = lazy(holen);
  alle.push(holen);
  /* Einmal gewählt, bleibt es dabei: Ein Wechsel mittendrin finge die Seite neu an. */
  return function Spaeter(angaben) {
    const [Teil] = useState(() => Da || Faul);
    return createElement(Teil, angaben);
  };
}

/** Wenn gerade nichts zu tun ist (Safari kennt das erst seit Kurzem). */
export const inRuhe = (fn, hoechstens = 2000) => (window.requestIdleCallback
  ? window.requestIdleCallback(fn, { timeout: hoechstens }) : setTimeout(fn, 120));

let begonnen = false;
export function vorladen() {
  if (begonnen) return;
  begonnen = true;
  const naechste = () => {
    const holen = alle.shift();
    /* Ohne Netz bleibt es beim Laden auf Zuruf. */
    if (holen) holen().catch(() => {}).then(() => inRuhe(naechste));
  };
  inRuhe(naechste);
}
