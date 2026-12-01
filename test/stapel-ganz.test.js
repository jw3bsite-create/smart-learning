/*
 * Ganzen Stapel abrufen und „gelernt“ (Wunsch des Nutzers, 1.12.2026).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { baueStapelGanz, stapelStand } from "../src/core/warteschlange.js";

const jetzt = Date.now();
const TAG = 86400000;
const stapel = { id: "s", subjectId: "f", richtungen: ["td"] };
const karte = (id, extra = {}) => ({ id, setId: "s", term: id, definition: "x", ...extra });
const z = (tage, extra = {}) => ({ due: jetzt + tage * TAG, state: 2, reps: 3, ...extra });

test("ganzer Stapel: alle Karten, Fälliges zuerst, noch nicht Fälliges als Übung", () => {
  const karten = [karte("a"), karte("b"), karte("c"), karte("d"), karte("e", { nichtRelevant: true }),
    karte("g"), karte("x", { setId: "anders" })];
  const zustaende = { "a:td": z(5), "b:td": z(-2), "c:td": z(-5), "g:td": z(-1, { gesperrt: true }) };
  const s = baueStapelGanz({ karten, zustaende, stapel, zeit: jetzt, zufall: () => 0.5 });
  assert.deepEqual(s.aufgaben.map((a) => a.karte.id), ["c", "b", "d", "a"]);
  assert.deepEqual(s.aufgaben.map((a) => Boolean(a.vorgezogen)), [false, false, false, true]);
  assert.equal(s.faellig, 2); assert.equal(s.neu, 1); assert.equal(s.vorgezogen, 1);
});

test("gelernt heißt: keine Karte mehr ungesehen", () => {
  const karten = [karte("a"), karte("b")];
  assert.equal(stapelStand(karten, { "a:td": z(1) }, stapel).neu, 1);
  assert.equal(stapelStand(karten, { "a:td": z(1), "b:td": z(3) }, stapel).neu, 0);
});
