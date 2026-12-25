/*
 * Lernvorschläge: höchstens drei Hinweise auf der Startseite, welcher Weg
 * gerade lohnt.
 *
 * Mit `wegtippen` lässt sich ein Eintrag für immer ablegen (ui/vorschlaege.js).
 *
 * Die Vorschläge nennen nie einzelne Karten oder Themen: Was wiederholt wird,
 * entscheidet weiter der Plan (Regel 7). Sie zeigen nur auf Wege, die es
 * schon gibt — Endspurt, Fehlerheft, Erklären, Einschätzung, Fächer, Schnellrunde.
 */

import { fehlerListe, heftListe, nurVorhandene, sicherVorEinerWoche } from "./fehler.js";
import { kalibrierung } from "./kalibrierung.js";
import { PAUSE_SATZ } from "./neuedosis.js";
import { pruefenText } from "./neuekarten.js";
import { CRAM_AB_TAGEN, tageBisPruefung } from "./warteschlange.js";
import { rundenOrt } from "./runde.js";
import { anzahl } from "./util.js";

const TAG = 86400000;

/** Wie viele Tage vor einer Klausur der Endspurt vorgeschlagen wird. */
export const ENDSPURT_TAGE = CRAM_AB_TAGEN;
/** Ab so vielen Fehlern in sieben Tagen lohnt das Fehlerheft. */
export const FEHLER_AB = 5;
/** Ab so vielen „Nochmal“ in 30 Tagen gilt eine Abfrage als Dauerfehler. */
export const DAUERFEHLER_AB = 3;
/** Kalibrierung: so viele „sicher“-Antworten in 30 Tagen, bevor etwas gesagt wird … */
export const KALIBRIERUNG_MINDEST = 20;
/** … und ab diesem Anteil falscher „sicher“-Antworten. */
export const UEBERSCHAETZT_AB = 0.25;

/**
 * Höchstens `hoechstens` Vorschläge, das Dringendste zuerst:
 * { id, titel, text, weg, wegtippen? }. `dosis`: ein Tageslimit, wenn keines
 * gilt und viel Neues wartet (core/neuedosis.js); `doppelt`: Stapel, die es
 * zweimal gibt (core/aehnlich.js).
 */
export function lernvorschlaege({
  reviews = [], karten = [], faecher = [], stapel = [], offen = 0, neu = 0, dosis = null, doppelt = null, heftWeg = null, nachpruefung = true,
  jetzt = Date.now(), hoechstens = 3,
} = {}) {
  const liste = [];

  // 1. Eine Klausur steht vor der Tür: Endspurt im Fach (im Abrufen).
  const nah = faecher
    .map((f) => ({ f, tage: tageBisPruefung(f, jetzt) }))
    .filter((x) => x.tage !== null && x.tage >= 0 && x.tage <= ENDSPURT_TAGE)
    .sort((a, b) => a.tage - b.tage)[0];
  if (nah) {
    const wann = nah.tage === 0 ? "heute" : nah.tage === 1 ? "morgen" : "in " + nah.tage + " Tagen";
    const name = nah.f.naechsteKlausur?.name || "Prüfung";
    liste.push({
      id: "endspurt", titel: "Endspurt " + (nah.f.name || ""),
      text: name + " " + wann + ". Geh den ganzen Stoff einmal durch.",
      weg: rundenOrt({ fachId: nah.f.id, endspurt: true }).weg,
    });
  }

  // 2. Eingelesenes wartet: Es kommt sonst nie dran.
  if (neu) liste.push({ id: "neu", titel: pruefenText(neu), text: "Vorher " + (neu === 1 ? "kommt sie" : "kommen sie") + " nicht dran.", weg: "/neu" });

  // 3. Vor einer Woche sicher, aber falsch: Das gilt nur heute.
  const damals = nachpruefung ? sicherVorEinerWoche(reviews, { zeit: jetzt, karten, weg: heftWeg }).length : 0;
  if (damals) {
    liste.push({
      id: "nachpruefung", titel: "Vor einer Woche warst du dir sicher",
      text: anzahl(damals, "Antwort war", "Antworten waren") + " trotzdem falsch. Sitzt es jetzt?",
      weg: "/fragen/nachpruefung",
    });
  }

  // 4. Kein Limit für neue Karten, und viele warten: Es käme alles auf einmal.
  if (dosis) liste.push({ id: "neuedosis", titel: "Neue Karten verteilen", text: dosis.satz + (dosis.rueckstau ? PAUSE_SATZ : ""), weg: "/einstellungen/lernen/neu", wegtippen: true });

  // 5. Dasselbe Blatt zweimal eingelesen: Es käme alles doppelt.
  if (doppelt) liste.push({ id: "doppelt", titel: doppelt.titel, text: doppelt.text, weg: doppelt.weg, wegtippen: true, merken: doppelt.merken });

  // 6. Viele Fehler in dieser Woche: Fehlerheft.
  const woche = heftListe(reviews, { zeitraum: "woche", karten, weg: heftWeg, zeit: jetzt });
  if (woche.length >= FEHLER_AB) {
    liste.push({
      id: "fehlerheft", titel: "Ins Fehlerheft schauen",
      text: anzahl(woche.length, "Antwort war", "Antworten waren") + " diese Woche falsch.",
      weg: "/fehler",
    });
  }

  // 7. Dieselben Abfragen fallen immer wieder durch: verstehen statt pauken.
  const dauer = nurVorhandene(fehlerListe(reviews, { seit: jetzt - 30 * TAG }), karten)
    .filter((e) => e.fehler >= DAUERFEHLER_AB);
  const karten30 = new Set(dauer.map((e) => e.cardId)).size;
  if (dauer.length) {
    liste.push({
      id: "erklaeren", titel: "Erklär es mal selbst",
      text: anzahl(karten30, "Karte fällt", "Karten fallen") + " immer wieder durch.",
      weg: "/erklaeren",
    });
  }

  // 8. „Sicher“ gesagt und doch oft falsch: Einschätzung ansehen.
  const k = kalibrierung((reviews || []).filter((r) => r && r.zeit >= jetzt - 30 * TAG));
  const sicher = k.stufen[1];
  if (sicher.anzahl >= KALIBRIERUNG_MINDEST && k.ueberschaetzung >= UEBERSCHAETZT_AB) {
    liste.push({
      id: "kalibrierung", titel: "Wie gut schätzt du dich ein?",
      text: "Warst du dir sicher, lagst du zu " + Math.round(k.ueberschaetzung * 100) + " % falsch.",
      weg: "/kalibrierung",
    });
  }

  // 9. Stapel ohne Fach kommen im Abrufen nie dran.
  const ohne = stapel.filter((s) => s && !s.deleted && !s.subjectId).length;
  if (ohne) {
    liste.push({
      id: "ohnefach", titel: "Stapel einem Fach zuordnen",
      text: (ohne === 1 ? "Einer hat noch kein Fach und kommt" : ohne + " haben noch kein Fach und kommen") + " nie dran.",
      weg: "/ohnefach",
    });
  }

  // 10. Alles erledigt: weiterüben ohne Wirkung auf den Plan.
  if (offen === 0) {
    liste.push({
      id: "fragen", titel: "Noch etwas üben",
      text: "Eine Schnellrunde quer durch. Deine Termine bleiben, wie sie sind.",
      weg: "/fragen",
    });
  }

  return liste.slice(0, hoechstens);
}
