/*
 * Die Wege durch die App: Sie stehen hinter dem # in der Adresse. Wohin es
 * geht, wie man zurückkommt und was der Browserverlauf davon weiß.
 */

import { useEffect, useLayoutEffect, useState } from "react";
import { fortschreiben, vorheriger } from "../core/verlauf.js";
import { umgeleitet } from "./korbprobe.js";
import { wachsend, wegGesetzt } from "./uebergang.js";

/*
 * Wie tief eine Seite liegt: 0 die Reiter, 1 und 2 die Unterseiten. Zwischen
 * verschiedenen Tiefen schiebt sich die Seite am Handy herein oder hinaus.
 * Alles Übrige (Lernen, Fach, Stapel) hat seine eigene Bewegung oder keine.
 */
const UNTERSEITEN = new Set(["einstellungen", "hilfe", "fehler", "papierkorb", "statistik", "kalibrierung", "auswertung", "punkte", "erklaeren", "pruefung", "suche"]);
function tiefeVon(weg) {
  const [a, b, c] = weg.split("/").filter(Boolean);
  if (!a || ["start", "faecher", "mehr", "ohnefach"].includes(a)) return 0;
  if (a === "stapel" && c === "bearbeiten") return 2;
  if (!UNTERSEITEN.has(a) || (a === "papierkorb" && c) || (["erklaeren", "pruefung"].includes(a) && b)) return null;
  return b && a !== "punkte" ? 2 : 1;
}
const jetzigerWeg = () => window.location.hash.slice(1) || START;
function schieben(ziel, tun) {
  const von = tiefeVon(jetzigerWeg()), zu = tiefeVon(ziel);
  if (von === null || zu === null || von === zu || !window.matchMedia?.("(max-width: 860px)").matches) tun();
  else wachsend(tun, zu > von ? "vor" : "zurueck");
}

export function gehe(weg) { schieben(weg, () => { window.location.hash = umgeleitet(weg); }); }

/* Ohne Weg in der Adresse (frisch geoeffnet, vom Startbildschirm) beginnt
   die App auf der Startseite. "#/" bleibt "Alle Stapel". */
export const START = "/start";

/** Öffnet das Erstellen-Blatt (Plus bei Fächern, Stapeln und im Fach, Alt+E);
    mit `neu` für einen neuen Stapel, auch wenn gerade einer offen ist. */
export function erstellenOeffnen(wie) { window.dispatchEvent(new CustomEvent("anchor:erstellen", { detail: { neu: wie?.neu === true } })); }

/*
 * Der Verlauf, siehe core/verlauf.js.
 *
 * Jeder Eintrag im Browserverlauf bekommt seine Tiefe angeheftet. So weiss
 * „Zurueck", ob es einen Schritt zurueck gibt und wohin er fuehrt — auch
 * nach einem Neuladen, denn der Browser bewahrt die angehefteten Angaben,
 * und die Wege liegen in der Sitzung.
 */
const VERLAUF = "sl:wege";
let wege = (() => {
  try { return JSON.parse(sessionStorage.getItem(VERLAUF)) || []; } catch (e) { return []; }
})();
let letzteTiefe = null;
let ersetzend = false;

/* Zurück findet man die Seite dort wieder, wo man sie verlassen hat; jede
   neu geöffnete beginnt oben. Der Browser täte das von sich aus zu früh,
   bevor die Seite steht. */
const stellen = new Map();     // Tiefe → wie weit gescrollt
let ziel = 0;
try { window.history.scrollRestoration = "manual"; } catch (e) { /* egal */ }

/** Dorthin scrollen, wo der jetzige Weg beginnen soll. */
export function rolleSetzen() { window.scrollTo(0, ziel); }

function stelleFest() {
  const weg = window.location.hash.slice(1) || START;
  const zustand = window.history.state;
  let tiefe;
  let neu = false;
  if (zustand && Number.isFinite(zustand.slTiefe)) {
    tiefe = zustand.slTiefe;                       // zurueck, vor, neu geladen
  } else {
    tiefe = letzteTiefe === null ? 0 : ersetzend ? letzteTiefe : letzteTiefe + 1;
    neu = letzteTiefe !== null && !ersetzend;
    try { window.history.replaceState({ ...(zustand || {}), slTiefe: tiefe }, ""); } catch (e) { /* egal */ }
  }
  if (letzteTiefe !== null && letzteTiefe !== tiefe) stellen.set(letzteTiefe, window.scrollY);
  ziel = letzteTiefe !== null && tiefe < letzteTiefe && !neu ? stellen.get(tiefe) || 0 : 0;
  ersetzend = false;
  letzteTiefe = tiefe;
  wege = fortschreiben(wege, tiefe, weg, { neu });
  try { sessionStorage.setItem(VERLAUF, JSON.stringify(wege)); } catch (e) { /* egal */ }
}

/** Der Weg vor dem jetzigen, oder null. */
export function vorigerWeg() {
  return vorheriger(wege, window.history.state?.slTiefe);
}

/** Den jetzigen Eintrag ersetzen, statt einen neuen anzulegen. */
export function ersetze(weg) {
  if ((window.location.hash.slice(1) || START) === weg) return;
  ersetzend = true;
  window.location.replace("#" + weg);
}

/** Einen Schritt zurück, wo es einen gibt; sonst zum Ersatz. */
export function zurueck(ersatz) {
  const tiefe = window.history.state?.slTiefe;
  if (Number.isFinite(tiefe) && tiefe > 0) schieben(vorigerWeg() || ersatz, () => window.history.back());
  else schieben(ersatz, () => ersetze(ersatz));
}

/*
 * Zurück zu einem bestimmten Ort — etwa vom Bearbeiten zum Stapel. Kam man
 * genau von dort, ist das ein Schritt im Verlauf; sonst wird der jetzige
 * Eintrag ersetzt. So entsteht nie „Stapel, Bearbeiten, Stapel", und das
 * nächste Zurück führt dorthin, wo man vor dem Stapel war.
 */
export function zurueckZu(ziel) {
  schieben(ziel, () => { if (vorigerWeg() === ziel) window.history.back(); else ersetze(ziel); });
}

/** Der jetzige Weg; zeichnet neu, wenn er wechselt. */
export function useWeg() {
  const [weg, setWeg] = useState(() => { stelleFest(); return window.location.hash.slice(1) || START; });
  useEffect(() => {
    const f = () => { stelleFest(); setWeg(window.location.hash.slice(1) || START); };
    window.addEventListener("hashchange", f);
    return () => window.removeEventListener("hashchange", f);
  }, []);
  useLayoutEffect(rolleSetzen, [weg]);
  /* Läuft gerade ein Übergang (ui/uebergang.js), wartet er genau hierauf:
     Die neue Seite steht, es darf fotografiert werden. */
  useEffect(() => { wegGesetzt(); }, [weg]);
  return weg;
}
