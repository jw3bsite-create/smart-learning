/*
 * Die Fächer: was auf ihren Karten steht, wie eng sie übereinanderliegen und
 * was in den nächsten Wochen kommt. Reine Rechnung; gezeichnet wird in
 * ui/faecher/.
 */

import { fachPunkte, halbjahrZiel } from "./noten.js";
import { lernfachZu } from "./punkteseite.js";
import { dranText, heuteAnstehend, stapelKartenStand, stapelStand, faelligJeTag } from "./warteschlange.js";
import { kommendeKlausuren, naechsteKlausur, tageBis, tageText, KLAUSUR_VORLAUF_TAGE } from "./klausuren.js";
import { ruht } from "./model.js";
import { kalenderSchluessel } from "./util.js";

/** So weit reicht der Ausblick: vier Wochen. */
export const AUSBLICK_TAGE = 28;

/* ------------------------------- Die Karte ------------------------------ */

/**
 * Was auf der Karte eines Fachs steht. `sitzt` ist der Anteil der Karten,
 * die in jeder Richtung mindestens eine Woche halten — dieselbe Schwelle wie
 * beim Pensum bis zur Klausur; `null` ohne Karten. `naechste` ist der
 * nächste Termin nach heute.
 */
export function fachAngabe({ fach, stapel, kartenVon, zustaende, faecher = [fach], zeit = Date.now() }) {
  const eigene = (stapel || []).filter((s) => !s.deleted && s.subjectId === fach.id);
  const nachId = new Map(eigene.map((s) => [s.id, s]));
  const stapelVon = (id) => nachId.get(id) || null;
  const karten = eigene.flatMap((s) => kartenVon(s.id));
  let gesamt = 0, fest = 0, naechste = null;
  for (const s of eigene) {
    if (!ruht(s)) {
      const n = stapelStand(kartenVon(s.id), zustaende, s, zeit).naechste;
      if (n !== null && (naechste === null || n < naechste)) naechste = n;
    }
    const stand = stapelKartenStand(kartenVon(s.id), zustaende, s, zeit);
    gesamt += stand.gesamt;
    fest += stand.anteile[2] + stand.anteile[3];
  }
  const klausur = naechsteKlausur(fach, zeit);
  const dran = heuteAnstehend({ karten, zustaende, stapelVon, faecherVon: () => faecher, fach, zeit });
  return {
    fach, karten, stapel: eigene.length, zahl: karten.length,
    heute: dran.gesamt, faellig: dran.faellig, neu: dran.neu,
    naechste, sitzt: gesamt ? fest / gesamt : null,
    klausur, tage: klausur ? tageBis(klausur, zeit) : null,
  };
}

/** Rechts auf der geschlossenen Karte: die nahe Klausur, sonst was heute wartet. */
export function rechtsText({ tage, zahl, ...dran }) {
  if (tage !== null && tage <= KLAUSUR_VORLAUF_TAGE) return "Klausur " + tageText(tage);
  return zahl ? dranText(dran) : "Noch leer";
}

/** Die Zeile darunter: „Klausur in 23 Tagen, 3 Stapel, 64 Karten“. */
export function infoText({ tage, stapel, zahl }) {
  return [tage !== null ? "Klausur " + tageText(tage) : null,
    stapel === 0 ? "Noch kein Stapel" : stapel === 1 ? "Ein Stapel" : stapel + " Stapel",
    stapel ? (zahl === 1 ? "eine Karte" : zahl + " Karten") : null].filter(Boolean).join(", ");
}

/**
 * Punkte und Ziel eines Lernfachs im laufenden Halbjahr; stehen dort noch
 * keine, aus dem jüngsten Halbjahr davor. Das Ziel ist das des Halbjahres.
 * Zugeordnet wird wie bei den Farben: verknüpft, sonst über den Namen. Punkte,
 * die vor dem Lernfach da waren, tragen keine Verknüpfung.
 */
export function fachPunkteStand({ notenfaecher, faecher = [], fachId, halbjahr, ziele = {} }) {
  const eigene = (notenfaecher || []).filter((n) => n && !n.deleted && (n.subjectId === fachId || lernfachZu(n, faecher)?.id === fachId));
  const mit = eigene.map((n) => ({ notenfach: n, punkte: fachPunkte(n).punkte })).filter((x) => x.punkte !== null)
    .sort((a, b) => b.notenfach.halbjahr.localeCompare(a.notenfach.halbjahr));
  const hier = eigene.find((n) => n.halbjahr === halbjahr) || null;
  const treffer = mit.find((x) => x.notenfach.halbjahr === halbjahr) || mit.find((x) => x.notenfach.halbjahr < halbjahr) || mit[0];
  if (!treffer) return { punkte: null, ziel: null, notenfachId: hier?.id || null };
  return { punkte: treffer.punkte, ziel: halbjahrZiel(notenfaecher, treffer.notenfach.halbjahr, ziele).wert,
    notenfachId: (hier || treffer.notenfach).id };
}

/* ----------------------------- Die Brieftasche -------------------------- */

/** Maße der Vorlage: Abstand der Karten, wie eng er werden darf, Höhe der untersten. */
export const SCHRITT = 88;
export const SCHRITT_ENG = 58;
/** Enger wird es nicht, wenn die Zahl unter dem Namen steht. */
export const SCHRITT_ZWEIZEILIG = 61;
export const LETZTE = 92;

/**
 * Wie weit die Karten auseinanderliegen. Sie rücken zusammen, solange die
 * Namen noch lesbar sind; erst danach scrollt die Seite.
 *   platz   Punkte zwischen Überschrift und Leiste
 *   gr      Schriftstufe; größere Schrift braucht mehr Abstand
 *   unten   die Zahl steht unter dem Namen (`namenMass`)
 */
export function brieftasche({ anzahl, platz, gr = 1, unten = false }) {
  const weit = SCHRITT * gr, eng = (unten ? SCHRITT_ZWEIZEILIG : SCHRITT_ENG) * gr, letzte = LETZTE * gr;
  if (anzahl < 2) return { schritt: weit, letzte, hoehe: letzte, scrollt: letzte > platz };
  const schritt = Math.max(eng, Math.min(weit, (platz - letzte) / (anzahl - 1)));
  const hoehe = Math.round(schritt * (anzahl - 1) + letzte);
  return { schritt, letzte, hoehe, scrollt: hoehe > platz + 1 };
}

/**
 * Wie Name und Zahl auf die geschlossenen Karten passen; der Name geht vor.
 * `karten`: [{ name, zahl }], ihre Breiten in Punkten; `breite` die einer Karte.
 *   unten   neben einen Namen passt die Zahl nicht, dann steht sie bei allen darunter
 *   eng     je Karte, wie weit ein zu langer Name kleiner wird
 */
export function namenMass(karten, breite) {
  const frei = breite - 2 * 22;
  return { unten: karten.some((k) => k.zahl > 0 && k.name + 12 + k.zahl > frei), eng: karten.map((k) => Math.max(0.8, Math.min(1, frei / (k.name || 1)))) };
}

/** Ab diesem Weg bleibt eine herausgezogene Karte offen. */
export const OEFFNET_AB = 105;
/** Der Weg der Karte unter dem Finger: ab 150 Punkten wird es zäh. */
export const zugWeg = (d) => Math.max(0, d > 150 ? 150 + (d - 150) * 0.3 : d);

/* ------------------------------- Was kommt ------------------------------ */

const LANG = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];
const kartenText = (n) => (n === 0 ? "nichts" : n === 1 ? "eine Karte" : n + " Karten");

/**
 * Die nächsten Tage: je Tag die Karten, die schon einen Termin haben, und die
 * Klausuren. Heute ist dieselbe Zahl wie überall (`offen`): alles Fällige und
 * die neuen Karten bis zum Tageslimit.
 */
export function ausblick({ zustaende, faecher = [], offen = {}, tage = AUSBLICK_TAGE, zeit = Date.now() }) {
  const { eimer } = faelligJeTag(zustaende, tage, zeit);
  const jeTag = new Map();
  for (const fach of faecher) {
    for (const k of kommendeKlausuren(fach, zeit)) {
      const s = kalenderSchluessel(k.datum);
      jeTag.set(s, [...(jeTag.get(s) || []), fach.name]);
    }
  }
  const mittag = new Date(zeit); mittag.setHours(12, 0, 0, 0);
  return eimer.map((n, i) => {
    const d = new Date(mittag.getTime()); d.setDate(d.getDate() + i);
    const zahl = i === 0 ? offen.gesamt || 0 : n;
    const klausuren = jeTag.get(kalenderSchluessel(d.getTime())) || [];
    const name = i === 0 ? "Heute" : i === 1 ? "Morgen" : i < 7 ? LANG[d.getDay()]
      : LANG[d.getDay()] + ", " + d.getDate() + "." + (d.getMonth() + 1) + ".";
    return { tag: i, kurz: LANG[d.getDay()].slice(0, 2), zahl, klausuren,
      text: name + ", " + ((i === 0 && dranText(offen)) || kartenText(zahl)) + klausuren.map((f) => ", Klausur in " + f).join("") };
  });
}

/** Ein Satz zur Lage, wenn etwas liegen geblieben ist; sonst "". */
export function lageSatz({ gesamt = 0, neu = 0, ueberfaellig = 0, portion = null, heute = 0, rest = 0 } = {}) {
  if (portion && rest > 0) {
    /* Neue gibt es trotzdem, wenn nur ein Teil der Fächer zurückliegt. */
    return (heute ? "Davon genügen heute " + heute + "." : "Genug für heute.") + (neu ? "" : " Neue Karten warten, bis der Rückstand kleiner ist.");
  }
  if (ueberfaellig > 0 && ueberfaellig < gesamt) return ueberfaellig === 1 ? "Eine davon wartet schon länger." : ueberfaellig + " davon warten schon länger.";
  return "";
}
