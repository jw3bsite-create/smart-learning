/*
 * Wann das Abitur beginnt und wie viele Tage bis dahin bleiben.
 *
 * Gezählt wird bis zum ersten schriftlichen Prüfungstag, in Kalendertagen.
 * Bekannt sind die Termine der nächsten zwei Jahrgänge; danach steht „etwa“
 * davor, bis man den Tag selbst einträgt. Es ist ein Countdown, mehr nicht:
 * Auf Termine und Runden wirkt er nicht.
 *
 * Gespeichert wird `{ jahr, tag, zeit }` unter der Kennung `abitur` in der
 * Ablage `stellen` (core/stellen.js). Sie geht mit in die Sicherung und in den
 * Abgleich. `jahr: null` heißt: gefragt, aber kein Countdown gewünscht.
 */

import { kalenderSchluessel } from "./util.js";

/** Erster schriftlicher Prüfungstag, Baden-Württemberg. */
const TERMINE = { 2027: "2027-04-16", 2028: "2028-04-25" };
const UNGEFAEHR = "-04-20";
const JAHRE = 4;

/** Mittags: weit weg von jeder Tagesgrenze und von der Zeitumstellung. */
const mittag = (tag) => { const [j, m, t] = tag.split("-").map(Number); return new Date(j, m - 1, t, 12); };
const gueltig = (tag) => typeof tag === "string" && /^20\d\d-\d\d-\d\d$/.test(tag) && kalenderSchluessel(mittag(tag).getTime()) === tag;

/** Was aus einer Datei oder vom anderen Gerät kommt, in Form gebracht; null, wenn es nichts ist. */
export function abiInForm(x) {
  if (!x || typeof x !== "object") return null;
  const tag = gueltig(x.tag) ? x.tag : null;
  const jahr = tag ? Number(tag.slice(0, 4)) : Number.isInteger(x.jahr) && x.jahr >= 2020 && x.jahr < 2100 ? x.jahr : null;
  return { jahr, tag, zeit: Number.isFinite(x.zeit) ? x.zeit : 0 };
}

/** `{ tag, etwa }` oder null, wenn kein Jahr gewählt ist. */
export function abiTermin(abi) {
  if (!abi?.jahr) return null;
  if (abi.tag) return { tag: abi.tag, etwa: false };
  return TERMINE[abi.jahr] ? { tag: TERMINE[abi.jahr], etwa: false } : { tag: abi.jahr + UNGEFAEHR, etwa: true };
}

/** Kalendertage bis dahin; negativ, wenn es vorbei ist, null ohne Termin. */
export function abiTage(abi, zeit = Date.now()) {
  const termin = abiTermin(abi);
  return termin && Math.round((mittag(termin.tag) - mittag(kalenderSchluessel(zeit))) / 86400000);
}

/** „noch 489 Tage“, „noch etwa 850 Tage“, „heute“; leer ohne Termin und danach. */
export function abiRest(abi, zeit = Date.now()) {
  const tage = abiTage(abi, zeit);
  if (tage === null || tage < 0) return "";
  if (tage === 0) return "heute";
  return "noch " + (abiTermin(abi).etwa ? "etwa " : "") + tage + (tage === 1 ? " Tag" : " Tage");
}

/** „25. April 2028“ oder „etwa April 2029“. */
export function abiDatum(abi) {
  const termin = abiTermin(abi);
  if (!termin) return "";
  return termin.etwa ? "etwa April " + abi.jahr : mittag(termin.tag).toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" });
}

/** Die Jahrgänge zur Wahl: der nächste, dessen Prüfungen noch kommen, und drei danach. */
export function abiJahre(zeit = Date.now()) {
  const erstes = new Date(zeit).getFullYear();
  const ab = abiTage({ jahr: erstes }, zeit) < 0 ? erstes + 1 : erstes;
  return Array.from({ length: JAHRE }, (_, i) => ab + i);
}
