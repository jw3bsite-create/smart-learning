/*
 * Fächer ins nächste Halbjahr mitnehmen: welches Halbjahr das vorige ist, was
 * davon fehlt und was schon beantwortet wurde. Reine Rechnung; nichts hier
 * trägt etwas ein, das tut erst ein Tipp auf der Punkte-Seite.
 *
 * Antworten liegen als Stellen im Bestand (core/stellen.js), je Halbjahr und
 * je Fach ein eigener Eintrag. Stünden sie zusammen in einem, gewönne beim
 * Abgleich der jüngere Stand als Ganzes, und die Antwort des anderen Geräts
 * wäre weg.
 */

import { HALBJAHR_IDS, faecherIm, uebernahmeVorschlaege, zaehltMit } from "./noten.js";

const schluessel = (name) => String(name || "").trim().toLowerCase();

/** „Fächer aus 12.1 übernehmen?“ wurde für dieses Halbjahr schon gefragt. */
export const gefragtKennung = (halbjahr) => "halbjahr:" + halbjahr;
/** Das Fach gehört in diesem Halbjahr nicht dazu. */
export const ohneKennung = (halbjahr, fach) => "halbjahr:" + halbjahr + ":" + schluessel(fach);

/** Das nächste frühere Halbjahr, in dem Fächer stehen, oder null. */
export const vorigesHalbjahr = (alle, halbjahr) =>
  HALBJAHR_IDS.slice(0, Math.max(0, HALBJAHR_IDS.indexOf(halbjahr))).reverse().find((h) => faecherIm(alle, h).length) || null;

/* „Inf“ und „Informatik“, oder zwei Namen für dasselbe Lernfach: Ob das eines
   ist, weiß nur der Mensch. Es wird gezeigt, aber nie vorausgewählt. */
function aehnliches(fach, hier) {
  const a = schluessel(fach.fach);
  return hier.find((n) => {
    const b = schluessel(n.fach);
    return (fach.subjectId && n.subjectId === fach.subjectId) || (Math.min(a.length, b.length) > 1 && (a.startsWith(b) || b.startsWith(a)));
  })?.fach || null;
}

/**
 * Was es im vorigen Halbjahr gab und hier nicht steht, als Vorlagen zum
 * Übernehmen (`uebernahmeVorschlaege`), dazu `aehnlich`: das Fach hier, das
 * vielleicht dasselbe ist, und `zaehlt`: ob es dort im Schnitt steht.
 */
export function ausVorigem(alle, halbjahr, lernfaecher = []) {
  const vor = vorigesHalbjahr(alle, halbjahr);
  if (!vor) return [];
  const dort = faecherIm(alle, vor), hier = faecherIm(alle, halbjahr);
  return uebernahmeVorschlaege([...dort, ...hier], halbjahr, lernfaecher).filter((v) => v.herkunft === vor)
    .map((v) => ({ ...v, aehnlich: aehnliches(v, hier), zaehlt: dort.some((n) => zaehltMit(n) && schluessel(n.fach) === schluessel(v.fach)) }));
}

/** Was in einem begonnenen Halbjahr fehlt und noch keine Antwort hat. `beantwortet`: Kennung → Eintrag. */
export const fehlendeFaecher = (alle, halbjahr, lernfaecher = [], beantwortet = {}) =>
  (faecherIm(alle, halbjahr).length ? ausVorigem(alle, halbjahr, lernfaecher).filter((v) => !beantwortet[ohneKennung(halbjahr, v.fach)]) : []);

/** „Chemie und Ethik“, „Chemie, Ethik und Sport“, „Chemie, Ethik und 3 weitere“. */
export function aufzaehlung(namen, hoechstens = 3) {
  if (namen.length < 2) return namen[0] || "";
  const zuViele = namen.length > hoechstens;
  const vorn = zuViele ? namen.slice(0, hoechstens - 1) : namen.slice(0, -1);
  return vorn.join(", ") + " und " + (zuViele ? namen.length - vorn.length + " weitere" : namen[namen.length - 1]);
}

/** Neben der Hochrechnung: „Ohne Chemie und Ethik gerechnet.“; "" wenn nichts fehlt, was zählt. */
export function ohneSatz(alle, beantwortet = {}) {
  const namen = new Map();
  for (const h of HALBJAHR_IDS) for (const v of fehlendeFaecher(alle, h, [], beantwortet)) if (v.zaehlt) namen.set(schluessel(v.fach), v.fach);
  if (!namen.size) return "";
  return "Ohne " + (namen.size > 2 ? namen.size + " Fächer" : aufzaehlung([...namen.values()])) + " gerechnet.";
}
