/*
 * Was die Seitenleiste am PC rechnet (ui/Seitenleiste.jsx): welcher Eintrag
 * gilt, welche Fächer unter „Zuletzt gelernt“ stehen, wie weit ihre kleine
 * Linie hängt und wo der Rand beim Ziehen einrastet.
 */

import { fachZaehlung } from "./warteschlange.js";
import { reiterNachAdresse } from "./verlauf.js";

export const FAECHER_HOECHSTENS = 5;

/**
 * Welcher Eintrag bei `weg` (Teile der Adresse) gilt: immer der Ort, der zu
 * sehen ist, nicht wie am Handy der, von dem man kam. Ein Fach aus der Liste
 * ist selbst gemeint, jedes andere gehört zu „Fächer“.
 * → Platz in der Leiste unten, „punkte“, „fehler“ oder die Kennung eines Fachs
 */
export function leistenOrt(weg, fachIds) {
  if (weg[0] === "punkte" || weg[0] === "fehler") return weg[0];
  if (weg[0] === "fach") return fachIds.includes(weg[1]) ? weg[1] : 1;
  return reiterNachAdresse("/" + weg.join("/"));
}

/** Die drei Stufen: breit, nur Zeichen, ganz weg. */
export const STUFEN = ["auf", "schmal", "zu"];
/** Wo der Rand einrastet, wenn er bis `x` gezogen ist. */
export const stufeBei = (x) => (x > 170 ? "auf" : x > 38 ? "schmal" : "zu");

/** Die Fächer zu den zuletzt geöffneten Stapeln (`zuletztGeoeffnet`), jedes einmal, das jüngste zuerst. → Kennungen */
export function zuletztFaecher(zuletzt, hoechstens = FAECHER_HOECHSTENS) {
  const reihe = new Set();
  for (const { s } of zuletzt) {
    if (s.subjectId) reihe.add(s.subjectId);
    if (reihe.size === hoechstens) break;
  }
  return [...reihe];
}

/** Wie `neu`, aber was schon dasteht, bleibt an seinem Platz: Unter der Maus rückt nichts. */
export const reiheErgaenzen = (alt, neu, hoechstens = FAECHER_HOECHSTENS) =>
  [...alt, ...neu.filter((id) => !alt.includes(id))].slice(0, hoechstens);

/** Je Fach die vier Stufen aus „Was sitzt“. → Map Fach → [ungesehen, im Aufbau, vertraut, fest] */
export function fachStufen(karten, zustaende, stapelVon, fachIds) {
  const je = new Map(fachIds.map((id) => [id, []]));
  for (const k of karten) je.get(stapelVon(k.setId)?.subjectId)?.push(k);
  return new Map([...je].map(([id, seine]) => [id, fachZaehlung(seine, zustaende, stapelVon, id).stufen]));
}

/** Wie weit die Linie hängt: 0, solange nichts gesehen ist, 1, wenn alles fest sitzt. */
export function fachTiefe(stufen) {
  const gesamt = stufen ? stufen.reduce((a, b) => a + b, 0) : 0;
  return gesamt ? stufen.reduce((summe, n, i) => summe + n * i, 0) / (gesamt * 3) : 0;
}

/** Bis wohin die Linie reicht, in Punkten. Die Wurzel, weil anfangs fast alles ungesehen ist: So sieht man schon kleine Unterschiede. */
export const linienEnde = (stufen) => 8 + 14 * Math.sqrt(fachTiefe(stufen));

const WORTE = ["das meiste noch ungesehen", "das meiste im Aufbau", "das meiste vertraut", "das meiste fest"];
/** Dasselbe in Worten, fürs Vorleseprogramm. Bei Gleichstand zählt die schwächere Stufe. */
export const fachStandText = (stufen) => (stufen?.some(Boolean) ? WORTE[stufen.indexOf(Math.max(...stufen))] : "");
