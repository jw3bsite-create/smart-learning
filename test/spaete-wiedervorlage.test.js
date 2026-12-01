/*
 * Spätere Wiedervorlage und Problemkarten (M5, core/wiedervorlage.js, 1.12.2026).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { sitzungBeginnen, antworten, WERTE, WERTE_SPAET, werteFuer, istProblemkarte, abstandFuer } from "../src/core/wiedervorlage.js";

const ids = (n) => Array.from({ length: n }, (_, i) => "k" + i);
const falsch = { richtig: false, zeitMs: 3000, referenzMs: 3000, stapelMs: 3000 };

test("falsch: frühestens nach 8 Karten", () => {
  const s = sitzungBeginnen(ids(20));
  const { sitzung } = antworten(s, 0, falsch, WERTE_SPAET);
  const pos = sitzung.folge.findIndex((e, i) => i > 0 && e.id === "k0");
  assert.ok(pos - 1 >= 8, "mindestens 8 andere Karten dazwischen, hier " + (pos - 1));
  // auch bei langsamem Stapel (Abstand rechnerisch 3) nicht früher
  const lahm = antworten(s, 0, { ...falsch, stapelMs: 30000 }, WERTE_SPAET).sitzung;
  assert.equal(lahm.folge.findIndex((e, i) => i > 0 && e.id === "k0"), 9);
  assert.ok(abstandFuer(1000, WERTE_SPAET) >= 8);
  assert.equal(werteFuer(false), WERTE);
});

test("kurze Runde: am Ende, aber noch in der Runde", () => {
  const s = sitzungBeginnen(ids(5));
  const { sitzung } = antworten(s, 0, falsch, WERTE_SPAET);
  assert.equal(sitzung.folge.length, 6);
  assert.equal(sitzung.folge[5].id, "k0");
  // einzige Karte: kommt trotzdem wieder
  const allein = antworten(sitzungBeginnen(["x"]), 0, falsch, WERTE_SPAET).sitzung;
  assert.deepEqual(allein.folge.map((e) => e.id), ["x", "x"]);
});

test("ausgeschaltet wie bisher: drei Karten Abstand bei schnellem Stapel", () => {
  const { sitzung } = antworten(sitzungBeginnen(ids(20)), 0, { ...falsch, stapelMs: 30000 }, WERTE);
  assert.equal(sitzung.folge.findIndex((e, i) => i > 0 && e.id === "k0"), 4);
});

test("Problemkarte: ab vier früheren Nochmal im Abrufen, je Richtung", () => {
  const r = (bewertung, extra = {}) => ({ cardId: "a", richtung: "td", flag: "normal", bewertung, ...extra });
  const drei = [r(1), r(1), r(1), r(3), r(1, { flag: "practice" }), r(1, { deleted: true }), r(1, { richtung: "dt" })];
  assert.equal(istProblemkarte(drei, "a:td"), false);
  assert.equal(istProblemkarte([...drei, r(1)], "a:td"), true);
  assert.equal(istProblemkarte([...drei, r(1)], "a:dt"), false);
});
