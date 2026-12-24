/*
 * Die Wege durch die App: Sie stehen hinter dem # in der Adresse. Wohin es
 * geht, wie man zurückkommt und was der Browserverlauf davon weiß.
 */

import { fortschreiben, vorheriger, herkunftNach, reiterFuer, derselbeOrt, reiterNachAdresse } from "../core/verlauf.js";
import { umgeleitet } from "./korbprobe.js";
import { wuenschen } from "./uebergang.js";

/*
 * Wie tief eine Seite liegt: 0 die Reiter, 1 und 2 die Unterseiten. Zwischen
 * verschiedenen Tiefen schiebt sich die Seite am Handy herein oder hinaus.
 * Alles Übrige (Lernen, Fach, Stapel) hat seine eigene Bewegung oder keine.
 */
const UNTERSEITEN = new Set(["einstellungen", "hilfe", "fehler", "papierkorb", "statistik", "kalibrierung", "auswertung", "punkte", "erklaeren", "pruefung", "suche", "aehnlich"]);
function tiefeVon(weg) {
  const [a, b, c] = weg.split("/").filter(Boolean);
  if (!a || ["start", "faecher", "mehr", "ohnefach"].includes(a)) return 0;
  if (a === "stapel" && c === "bearbeiten") return 2;
  if (!UNTERSEITEN.has(a) || (a === "papierkorb" && c) || (["erklaeren", "pruefung"].includes(a) && b)) return null;
  return b && a !== "punkte" ? 2 : 1;
}
export const jetzigerWeg = () => window.location.hash.slice(1) || START;
function schieben(ziel, tun) {
  const von = tiefeVon(jetzigerWeg()), zu = tiefeVon(ziel);
  if (von !== null && zu !== null && von !== zu && window.matchMedia?.("(max-width: 860px)").matches)
    wuenschen({ schub: zu > von ? "vor" : "zurueck" });
  tun();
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
let herkunft = null;           // der Reiter, aus dem man kam (core/verlauf.js)

/* Zurück findet man die Seite dort wieder, wo man sie verlassen hat; jede
   neu geöffnete beginnt oben. Nur die Reiter der Leiste stehen immer dort,
   wo man sie verlassen hat (Regel 38). Der Browser täte das von sich aus zu
   früh, bevor die Seite steht. */
const stellen = new Map();     // Tiefe → wie weit gescrollt
const REITER = new Map([[START, 0], ["/faecher", 0], ["/", 0], ["/mehr", 0]]);
let letzterWeg = null, gezeigt = null;
let ziel = 0;
try { window.history.scrollRestoration = "manual"; } catch (e) { /* egal */ }

/** Dorthin scrollen, wo der jetzige Weg beginnen soll. */
export function rolleSetzen() { gezeigt = letzterWeg; window.scrollTo(0, ziel); }

/** Ein neuer Lerntag: Die Reiter beginnen wieder oben. */
export function reiterVonVorn() { for (const weg of REITER.keys()) REITER.set(weg, 0); }

/** Der Weg hat gewechselt: Tiefe, Verlauf und Scrollstelle nachführen. → der neue Weg */
export function stelleFest() {
  const weg = jetzigerWeg();
  const zustand = window.history.state;
  let tiefe;
  let neu = false;
  if (zustand && Number.isFinite(zustand.slTiefe)) {
    tiefe = zustand.slTiefe;                       // zurueck, vor, neu geladen
    herkunft = zustand.slReiter ?? herkunftNach(weg);
  } else {
    tiefe = letzteTiefe === null ? 0 : ersetzend ? letzteTiefe : letzteTiefe + 1;
    neu = letzteTiefe !== null && !ersetzend;
    herkunft = herkunftNach(weg, herkunft);
    try { window.history.replaceState({ ...(zustand || {}), slTiefe: tiefe, slReiter: herkunft }, ""); } catch (e) { /* egal */ }
  }
  /* Wer weitertippt, bevor die Seite zu sehen war, hat sie nicht gescrollt. */
  const war = gezeigt === letzterWeg;
  if (war && letzteTiefe !== null && letzteTiefe !== tiefe) stellen.set(letzteTiefe, window.scrollY);
  if (war && letzterWeg !== weg && REITER.has(letzterWeg)) REITER.set(letzterWeg, window.scrollY);
  ziel = letzteTiefe !== null && tiefe < letzteTiefe && !neu ? stellen.get(tiefe) || 0 : REITER.get(weg) || 0;
  letzterWeg = weg;
  ersetzend = false;
  letzteTiefe = tiefe;
  wege = fortschreiben(wege, tiefe, weg, { neu });
  try { sessionStorage.setItem(VERLAUF, JSON.stringify(wege)); } catch (e) { /* egal */ }
  return weg;
}

/** Welcher Reiter der Leiste bei `weg` leuchtet. Passt der Eintrag nicht zum Weg, gilt die Adresse. */
export const reiterVon = (weg) => reiterFuer(weg, derselbeOrt(weg, jetzigerWeg()) ? window.history.state?.slReiter : reiterNachAdresse(weg));

/** Der Weg vor dem jetzigen, oder null. */
export function vorigerWeg() {
  return vorheriger(wege, window.history.state?.slTiefe);
}

/** Wohin `zurueck(ersatz)` jetzt führte. */
export const zurueckFuehrtNach = (ersatz) => (window.history.state?.slTiefe > 0 && vorigerWeg()) || ersatz;
/** Wie weit die Seite `weg` gescrollt sein wird, wenn es zu ihr zurückgeht. */
export const stelleBei = (weg) => (vorigerWeg() === weg ? stellen.get(window.history.state.slTiefe - 1) : REITER.get(weg)) || 0;

/** Den jetzigen Eintrag ersetzen, statt einen neuen anzulegen. */
export function ersetze(weg) {
  if (jetzigerWeg() === weg) return;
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
