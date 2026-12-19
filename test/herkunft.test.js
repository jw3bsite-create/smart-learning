/*
 * Woher ein Stapel kommt: Fach, Fachordner, allgemeine Ordner (19.12.2026).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { stapelHerkunft } from "../src/core/fachordner.js";

const faecher = [{ id: "f1", name: "GGK" }, { id: "f2", name: "Weg", deleted: true }];
const ordner = [
  { id: "o1", name: "Wahlen", subjectId: "f1" },
  { id: "o2", name: "Bundestag", subjectId: "f1", parentId: "o1" },
  { id: "a1", name: "Allgemein" },
  { id: "a2", name: "Unten", parentId: "a1" },
];

test("Stapel im Fachordner: Fach, dann Ordner bis zu seinem", () => {
  const h = stapelHerkunft({ subjectId: "f1", folderId: "o2" }, ordner, faecher);
  assert.deepEqual(h.map((x) => x.weg), ["/fach/f1", "/fach/f1/ordner/o1", "/fach/f1/ordner/o2"]);
  assert.deepEqual(h.map((x) => x.name), ["GGK", "Wahlen", "Bundestag"]);
});

test("Stapel im Fach ohne Ordner: nur das Fach", () => {
  assert.deepEqual(stapelHerkunft({ subjectId: "f1" }, ordner, faecher).map((x) => x.art), ["fach"]);
});

test("Allgemeiner Ordner neben einem Fach zählt im Fach nicht", () => {
  assert.equal(stapelHerkunft({ subjectId: "f1", folderId: "a1" }, ordner, faecher).length, 1);
});

test("Ohne Fach: die allgemeinen Ordner", () => {
  const h = stapelHerkunft({ folderId: "a2" }, ordner, faecher);
  assert.deepEqual(h.map((x) => x.weg), ["/ordner/a1", "/ordner/a2"]);
});

test("Gelöschtes Fach gilt nicht", () => {
  assert.deepEqual(stapelHerkunft({ subjectId: "f2" }, ordner, faecher), []);
});
