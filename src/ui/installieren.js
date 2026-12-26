/*
 * „Als App installieren“ (Wunsch des Nutzers, 01.12.2026).
 *
 * Edge und Chrome melden mit `beforeinstallprompt`, dass sich die Seite
 * installieren lässt — und zwar früh, oft bevor React steht. Darum hört
 * diese Datei schon beim Laden zu (aus main.jsx eingebunden) und hebt das
 * Ereignis auf. Safari kennt es nicht: Dort bleibt nur der Weg über
 * Teilen → Zum Home-Bildschirm, und ui/HomeBildschirm.jsx sagt ihn an.
 */

import { useSyncExternalStore } from "react";
import { alsAppGeoeffnet, istApple } from "../core/erinnerung.js";

let aufgehoben = null;
let installiert = false;
const hoerer = new Set();
const melde = () => hoerer.forEach((f) => f());

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();             // keine eigene Leiste des Browsers, wir fragen selbst
    aufgehoben = e;
    melde();
  });
  window.addEventListener("appinstalled", () => {
    installiert = true; aufgehoben = null; melde();
  });
}

/** Was gerade geht: "app" (läuft schon als App), "frage" (Browser fragt),
    "apple" (Teilen → Zum Home-Bildschirm), "menue" (über das Browsermenü). */
export function installLage() {
  if (installiert || alsAppGeoeffnet()) return "app";
  if (aufgehoben) return "frage";
  if (istApple()) return "apple";
  return "menue";
}

/** Telefon oder Tablet, auch das iPad, das sich als Mac ausgibt. */
export const amHandy = () => istApple() || Boolean(window.matchMedia?.("(pointer: coarse)").matches);

function abonnieren(f) { hoerer.add(f); return () => hoerer.delete(f); }
export function useInstallLage() {
  return useSyncExternalStore(abonnieren, installLage, () => "menue");
}

/** Die Frage des Browsers zeigen. Ergebnis: true, wenn angenommen. */
export async function installieren() {
  const e = aufgehoben;
  if (!e) return false;
  aufgehoben = null;
  melde();
  await e.prompt();
  const wahl = await e.userChoice.catch(() => null);
  return wahl?.outcome === "accepted";
}
