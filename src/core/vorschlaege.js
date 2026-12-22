/*
 * Was die Startseite unten zusätzlich zeigt (Wunsch des Nutzers, 01.12.2026):
 *
 * - Das Wochenbild: die letzten sieben Lerntage, je Tag Lernzeit und Abrufe.
 * - Lernvorschläge: höchstens drei Hinweise, welcher *Modus* gerade lohnt.
 *
 * Die Vorschläge nennen nie einzelne Karten oder Themen: Was wiederholt wird,
 * entscheidet weiter der Plan (Regel 7). Sie zeigen nur auf Wege, die es
 * schon gibt — Endspurt, Fehlerheft, Erklären, Kalibrierung, Fächer, Fragen.
 */

import { verlauf } from "./lernzeit.js";
import { fehlerListe, heftListe, nurVorhandene, sicherVorEinerWoche } from "./fehler.js";
import { kalibrierung } from "./kalibrierung.js";
import { tageBisPruefung } from "./warteschlange.js";
import { anzahl } from "./util.js";

const TAG = 86400000;

/** Wie viele Tage vor einer Klausur der Endspurt vorgeschlagen wird. */
export const ENDSPURT_TAGE = 7;
/** Ab so vielen Fehlern in sieben Tagen lohnt das Fehlerheft. */
export const FEHLER_AB = 5;
/** Ab so vielen „Nochmal“ in 30 Tagen gilt eine Abfrage als Dauerfehler. */
export const DAUERFEHLER_AB = 3;
/** Kalibrierung: so viele „sicher“-Antworten in 30 Tagen, bevor etwas gesagt wird … */
export const KALIBRIERUNG_MINDEST = 20;
/** … und ab diesem Anteil falscher „sicher“-Antworten. */
export const UEBERSCHAETZT_AB = 0.25;

/**
 * Die letzten sieben Lerntage, der älteste zuerst: { kurz, lang, beginn,
 * sekunden, abrufe }. Lernzeit aus den Zeitblöcken (Lernen und Erstellen),
 * Abrufe nur aus dem Abrufweg (`flag: "normal"`), nicht aus den Übungsmodi —
 * wie überall, wo „Abrufe“ steht. Zurückgenommene Antworten tragen
 * `deleted` und zählen nicht.
 */
export function wochenbild(bloecke, reviews, jetzt = Date.now()) {
  const tage = verlauf(bloecke || [], "tag", 7, jetzt).map((t) => ({
    kurz: t.kurz.split(" ")[0], lang: t.lang, beginn: t.beginn, ende: t.ende,
    sekunden: (t.lernen || 0) + (t.erstellen || 0), abrufe: 0,
  }));
  const erste = tage[0].beginn, letzte = tage[tage.length - 1].ende;
  for (const r of reviews || []) {
    if (!r || r.deleted || r.flag !== "normal" || !(r.zeit >= erste && r.zeit < letzte)) continue;
    const t = tage.find((x) => r.zeit >= x.beginn && r.zeit < x.ende);
    if (t) t.abrufe += 1;
  }
  return tage;
}

/**
 * Höchstens `hoechstens` Vorschläge, das Dringendste zuerst:
 * { id, sinnbild, ton, titel, text, weg }.
 */
export function lernvorschlaege({
  reviews = [], karten = [], faecher = [], stapel = [], offen = 0, heftWeg = null, nachpruefung = true,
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
      id: "endspurt", sinnbild: "uhr", ton: "orange",
      titel: "Endspurt " + (nah.f.name || ""),
      text: name + " " + wann + ". Geh den ganzen Stoff einmal durch.",
      weg: "/abrufen/" + nah.f.id,
    });
  }

  // 2. Vor einer Woche sicher, aber falsch: Das gilt nur heute.
  const damals = nachpruefung ? sicherVorEinerWoche(reviews, { zeit: jetzt, karten, weg: heftWeg }).length : 0;
  if (damals) {
    liste.push({
      id: "nachpruefung", sinnbild: "zurueckSetzen", ton: "rot",
      titel: "Vor einer Woche warst du dir sicher",
      text: anzahl(damals, "Antwort war", "Antworten waren") + " trotzdem falsch. Sitzt es jetzt?",
      weg: "/fragen/nachpruefung",
    });
  }

  // 3. Viele Fehler in dieser Woche: Fehlerheft.
  const woche = heftListe(reviews, { zeitraum: "woche", karten, weg: heftWeg, zeit: jetzt });
  if (woche.length >= FEHLER_AB) {
    liste.push({
      id: "fehlerheft", sinnbild: "kreuz", ton: "rot",
      titel: "Ins Fehlerheft schauen",
      text: anzahl(woche.length, "Antwort war", "Antworten waren") + " diese Woche falsch.",
      weg: "/fehler",
    });
  }

  // 4. Dieselben Abfragen fallen immer wieder durch: verstehen statt pauken.
  const dauer = nurVorhandene(fehlerListe(reviews, { seit: jetzt - 30 * TAG }), karten)
    .filter((e) => e.fehler >= DAUERFEHLER_AB);
  const karten30 = new Set(dauer.map((e) => e.cardId)).size;
  if (dauer.length) {
    liste.push({
      id: "erklaeren", sinnbild: "schreiben", ton: "lila",
      titel: "Erklär es mal selbst",
      text: anzahl(karten30, "Karte fällt", "Karten fallen") + " immer wieder durch.",
      weg: "/erklaeren",
    });
  }

  // 5. „Sicher“ gesagt und doch oft falsch: Kalibrierung ansehen.
  const k = kalibrierung((reviews || []).filter((r) => r && r.zeit >= jetzt - 30 * TAG));
  const sicher = k.stufen[1];
  if (sicher.anzahl >= KALIBRIERUNG_MINDEST && k.ueberschaetzung >= UEBERSCHAETZT_AB) {
    liste.push({
      id: "kalibrierung", sinnbild: "ziel", ton: "tuerkis",
      titel: "Wie gut schätzt du dich ein?",
      text: "Warst du dir sicher, lagst du zu " + Math.round(k.ueberschaetzung * 100) + " % falsch.",
      weg: "/kalibrierung",
    });
  }

  // 6. Stapel ohne Fach kommen im Abrufen nie dran.
  const ohne = stapel.filter((s) => s && !s.deleted && !s.subjectId).length;
  if (ohne) {
    liste.push({
      id: "ohnefach", sinnbild: "stapel", ton: "gruen",
      titel: "Stapel einem Fach zuordnen",
      text: (ohne === 1 ? "Einer hat noch kein Fach und kommt" : ohne + " haben noch kein Fach und kommen") + " nie dran.",
      weg: "/ohnefach",
    });
  }

  // 7. Alles erledigt: weiterüben ohne Wirkung auf den Plan.
  if (offen === 0) {
    liste.push({
      id: "fragen", sinnbild: "sprechblase", ton: "gelb",
      titel: "Noch etwas üben",
      text: "Fragen aus allen Fächern. Deine Termine bleiben, wie sie sind.",
      weg: "/fragen",
    });
  }

  return liste.slice(0, hoechstens);
}

/**
 * Zuletzt gelernte Fächer (Startseite, 16.12.2026, Wunsch des Nutzers): je
 * Fach die jüngste Antwort, gleich aus welchem Modus — Abrufen eines Fachs
 * zählt hier ausdrücklich mit. Gelöschte Fächer fallen weg. Nennt nur Wege,
 * keine Karten (Regel 7).
 */
export function zuletztGelernteFaecher(reviews, faecher, anzahl = 3) {
  const offen = new Map((faecher || []).filter((f) => f && !f.deleted).map((f) => [f.id, f]));
  const juengst = new Map();
  for (const r of reviews || []) {
    if (!r || r.deleted || !r.subjectId || !offen.has(r.subjectId)) continue;
    if ((juengst.get(r.subjectId) || 0) < r.zeit) juengst.set(r.subjectId, r.zeit);
  }
  return [...juengst].sort((a, b) => b[1] - a[1]).slice(0, anzahl)
    .map(([id, zeit]) => ({ fach: offen.get(id), zeit }));
}

/** Zuletzt angelegte Stapel, jüngster zuerst (ohne Gelöschte). */
export function zuletztErstellteStapel(stapel, anzahl = 4) {
  return (stapel || []).filter((s) => s && !s.deleted && s.createdAt)
    .sort((a, b) => b.createdAt - a.createdAt).slice(0, anzahl);
}
