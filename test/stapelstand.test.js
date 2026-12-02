/*
 * Der Stand eines Stapels je Karte (stapelKartenStand, 2.12.2026).
 * Vorher standen neben „38 Karten“ Stufen, die zusammen 76 ergaben, und
 * Lückentexte galten in der Stapelansicht immer als „Neu“.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { stapelKartenStand } from "../src/core/warteschlange.js";

const JETZT = Date.UTC(2026, 11, 2, 12);
const TAG = 86400000;
const gelernt = (stabil, faelligIn) => ({ state: 2, reps: 3, stability: stabil, due: JETZT + faelligIn * TAG });

test("beide Richtungen: eine Karte zählt einmal, die schwächere Richtung entscheidet", () => {
  const stapel = { id: "s", richtungen: ["td", "dt"] };
  const karten = [{ id: "a", setId: "s", term: "x", definition: "y" }, { id: "b", setId: "s", term: "x", definition: "y" }];
  const zustaende = {
    "a:td": gelernt(40, 10), "a:dt": gelernt(3, -1),     // dt hält kaum, ist fällig
    "b:td": gelernt(40, 10), "b:dt": gelernt(45, 20),
  };
  const s = stapelKartenStand(karten, zustaende, stapel, JETZT);
  assert.equal(s.gesamt, 2);
  assert.deepEqual(s.anteile, [0, 1, 0, 1]);
  assert.equal(s.anteile.reduce((x, y) => x + y, 0), 2, "Stufen ergeben die Kartenzahl");
  assert.equal(s.faellig, 1);
  assert.equal(s.neu, 0);
});

test("Lückentext: seine Lücken zählen, nicht td", () => {
  const stapel = { id: "s" };
  const karten = [{ id: "c", setId: "s", art: "cloze", term: "Die {{c1::Sonne}} und der {{c2::Mond}}", definition: "" }];
  const zustaende = { "c:c1": gelernt(40, 5), "c:c2": gelernt(35, 5) };
  const s = stapelKartenStand(karten, zustaende, stapel, JETZT);
  assert.deepEqual(s.anteile, [0, 0, 0, 1], "beherrscht, nicht neu");
  assert.equal(s.neu, 0);
});

test("Neu, abgehakt und Aufgaben", () => {
  const stapel = { id: "s" };
  const karten = [
    { id: "n", setId: "s", term: "x", definition: "y" },
    { id: "r", setId: "s", term: "x", definition: "y", nichtRelevant: true },
    { id: "g", setId: "s", art: "aufgabe", term: "Erörtern Sie …", definition: "• (3) a" },
  ];
  const s = stapelKartenStand(karten, {}, stapel, JETZT);
  assert.equal(s.gesamt, 1);
  assert.equal(s.neu, 1);
  assert.deepEqual(s.anteile, [1, 0, 0, 0]);
});
