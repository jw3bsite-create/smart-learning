/*
 * Was die Seitenleiste am PC rechnet (ui/Seitenleiste.jsx): welche Fächer
 * unter „Zuletzt gelernt“ stehen und wie weit ihre kleine Linie hängt.
 */

import { fachZaehlung } from "./warteschlange.js";

export const FAECHER_HOECHSTENS = 5;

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

const WORTE = ["das meiste noch ungesehen", "das meiste im Aufbau", "das meiste vertraut", "das meiste fest"];
/** Dasselbe in Worten, fürs Vorleseprogramm. Bei Gleichstand zählt die schwächere Stufe. */
export const fachStandText = (stufen) => (stufen?.some(Boolean) ? WORTE[stufen.indexOf(Math.max(...stufen))] : "");
