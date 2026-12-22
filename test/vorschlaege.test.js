/*
 * Wochenbild und Lernvorschläge auf der Startseite (core/vorschlaege.js,
 * 01.12.2026).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { wochenbild, lernvorschlaege, FEHLER_AB } from "../src/core/vorschlaege.js";
import { lerntagBeginn } from "../src/core/util.js";

const TAG = 86400000;
const jetzt = new Date(2026, 11, 1, 15, 0).getTime();   // Dienstag, 1. Dezember, 15 Uhr

test("Wochenbild: sieben Lerntage, Abrufe nur aus dem Abrufweg", () => {
  const heute = lerntagBeginn(jetzt);
  const reviews = [
    { zeit: heute + 3600e3, flag: "normal" },
    { zeit: heute + 3700e3, flag: "normal" },
    { zeit: heute + 3800e3, flag: "practice" },             // Übung zählt nicht
    { zeit: heute + 3900e3, flag: "normal", deleted: true }, // zurückgenommen
    { zeit: heute - 1000, flag: "normal" },                  // 3:59 Uhr: noch gestern
    { zeit: heute - 7 * TAG - 1000, flag: "normal" },        // vor dem Fenster
  ];
  const bloecke = [{ beginn: heute + 60e3, sekunden: 600, art: "lernen" },
    { beginn: heute + 120e3, sekunden: 60, art: "erstellen" }];
  const w = wochenbild(bloecke, reviews, jetzt);
  assert.equal(w.length, 7);
  assert.equal(w[6].abrufe, 2);
  assert.equal(w[6].sekunden, 660);
  assert.equal(w[5].abrufe, 1);
  assert.equal(w[6].kurz, "Di");
  assert.equal(w.reduce((n, t) => n + t.abrufe, 0), 3);
  // ohne Lernzeit (noch nicht geladen) geht es trotzdem
  assert.equal(wochenbild(null, [], jetzt).length, 7);
});

test("Vorschläge: nichts zu sagen, nichts gesagt", () => {
  assert.deepEqual(lernvorschlaege({ offen: 5, jetzt }), []);
});

test("Vorschläge: Endspurt vor der Klausur, Fehlerheft, Erklären, höchstens drei", () => {
  const fach = { id: "m", name: "Mathematik", pruefungsdatum: jetzt + 3 * TAG, naechsteKlausur: { name: "Klausur 2" } };
  const karten = Array.from({ length: 8 }, (_, i) => ({ id: "k" + i }));
  const reviews = karten.map((k, i) => ({ cardId: k.id, zeit: jetzt - TAG, bewertung: 1, flag: "normal" }));
  // k0 dreimal falsch im Monat: Dauerfehler
  reviews.push({ cardId: "k0", zeit: jetzt - 10 * TAG, bewertung: 1, flag: "normal" },
    { cardId: "k0", zeit: jetzt - 20 * TAG, bewertung: 1, flag: "normal" });
  const v = lernvorschlaege({ reviews, karten, faecher: [fach], stapel: [{ id: "s" }], offen: 0, jetzt });
  assert.deepEqual(v.map((x) => x.id), ["endspurt", "fehlerheft", "erklaeren"]);
  assert.equal(v[0].weg, "/abrufen/m");
  assert.match(v[0].text, /in 3 Tagen/);
  assert.ok(karten.length >= FEHLER_AB);
  // Vorschläge nennen nie Karten (Regel 7): kein Weg mit Kartenschlüssel
  for (const x of v) assert.doesNotMatch(x.weg, /k\d|start/);
});

test("Vorschläge: vor einer Woche sicher, aber falsch — nur an diesem Tag und nur mit der Maßnahme", () => {
  const damals = [{ cardId: "k", zeit: jetzt - 7 * TAG, bewertung: 1, konfidenz: 1, flag: "normal" }];
  const karten = [{ id: "k" }], ids = (o) => lernvorschlaege({ reviews: damals, karten, offen: 1, jetzt, ...o }).map((v) => v.id);
  assert.deepEqual(ids(), ["nachpruefung"]);
  assert.deepEqual(ids({ nachpruefung: false }), []);
  assert.deepEqual(ids({ jetzt: jetzt + TAG }), []);
});

test("Vorschläge: Klausur weit weg oder vorbei zählt nicht; gelöschte Karten auch nicht", () => {
  const fern = { id: "d", name: "Deutsch", pruefungsdatum: jetzt + 30 * TAG };
  const reviews = Array.from({ length: 9 }, (_, i) => ({ cardId: "weg" + i, zeit: jetzt - TAG, bewertung: 1, flag: "normal" }));
  const v = lernvorschlaege({ reviews, karten: [], faecher: [fern], offen: 4, jetzt });
  assert.deepEqual(v, []);
});

test("Vorschläge: Überschätzung, Stapel ohne Fach, alles erledigt", () => {
  const reviews = Array.from({ length: 20 }, (_, i) => ({
    cardId: "x" + i, zeit: jetzt - 2 * TAG, flag: "normal", konfidenz: 1, bewertung: i < 6 ? 1 : 3,
  }));
  const v = lernvorschlaege({ reviews, karten: [], stapel: [{ id: "a" }, { id: "b", subjectId: "m" }], offen: 0, jetzt, hoechstens: 5 });
  assert.deepEqual(v.map((x) => x.id), ["kalibrierung", "ohnefach", "fragen"]);
  assert.match(v[0].text, /30 %/);
  assert.match(v[1].text, /Einer hat noch kein Fach und kommt/);
});

test("zuletztGelernteFaecher und zuletztErstellteStapel", async () => {
  const { zuletztGelernteFaecher, zuletztErstellteStapel } = await import("../src/core/vorschlaege.js");
  const faecher = [{ id: "a", name: "A" }, { id: "b", name: "B" }, { id: "c", name: "C", deleted: true }];
  const reviews = [{ subjectId: "a", zeit: 5 }, { subjectId: "b", zeit: 9 }, { subjectId: "a", zeit: 7 },
    { subjectId: "c", zeit: 20 }, { subjectId: "b", zeit: 30, deleted: true }];
  assert.deepEqual(zuletztGelernteFaecher(reviews, faecher).map((x) => [x.fach.id, x.zeit]), [["b", 9], ["a", 7]]);
  const stapel = [{ id: "1", createdAt: 3 }, { id: "2", createdAt: 8 }, { id: "3", createdAt: 9, deleted: true }, { id: "4" }];
  assert.deepEqual(zuletztErstellteStapel(stapel).map((s) => s.id), ["2", "1"]);
});
