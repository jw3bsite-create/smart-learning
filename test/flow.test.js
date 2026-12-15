/*
 * Flow-Recherche vom 15.12.2026 (core/flow.js): Reihenfolge leicht · schwer ·
 * leicht, Rückstau und Tagesportion, Fazit in Tagen. Und dass der Rückstau
 * in jeder Zählung gleich wirkt (baueSitzung, heuteAnstehend).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  sanfterRahmen, ueberfaellig, imRueckstau, portionHeute, heuteAbgerufen, rundenFazit, fazitInWorten,
  RUECKSTAU_AB,
} from "../src/core/flow.js";
import { baueSitzung, heuteAnstehend } from "../src/core/warteschlange.js";
import { neueKarte } from "../src/core/model.js";
import { aktiv, MASSNAHMEN } from "../src/core/massnahmen.js";

const TAG = 864e5;
const a = (id, r) => ({ schluessel: id, zustand: r === null ? null : { reps: 2, r } });
const r = (z) => z.r;

test("leicht · schwer · leicht: leichteste zuletzt, zweitleichteste zuerst, sonst nichts", () => {
  const liste = [a("x", 0.5), a("y", 0.95), a("neu", null), a("z", 0.7), a("w", 0.9)];
  const neu = sanfterRahmen(liste, { r });
  assert.deepEqual(neu.map((x) => x.schluessel), ["w", "x", "neu", "z", "y"]);
  assert.equal(neu.length, liste.length, "keine Karte kommt dazu oder fällt weg");
  // kurz oder ohne genug Kandidaten: unverändert
  assert.deepEqual(sanfterRahmen(liste.slice(0, 3), { r }), liste.slice(0, 3));
  const nurNeu = [a("a", null), a("b", null), a("c", null), a("d", 0.9)];
  assert.deepEqual(sanfterRahmen(nurNeu, { r }), nurNeu);
});

test("überfällig heißt: seit einem früheren Lerntag", () => {
  const jetzt = new Date(2026, 11, 15, 12).getTime();
  assert.ok(ueberfaellig({ reps: 1, due: jetzt - 2 * TAG }, jetzt));
  assert.ok(!ueberfaellig({ reps: 1, due: jetzt - 3600e3 }, jetzt), "heute früh fällig ist kein Rückstau");
  assert.ok(!ueberfaellig({ reps: 0, due: jetzt - 2 * TAG }, jetzt), "neue Karten nie");
  assert.ok(imRueckstau(RUECKSTAU_AB) && !imRueckstau(RUECKSTAU_AB - 1));
});

test("Tagesportion: nur bei Rückstau, heute Geschafftes zählt ab", () => {
  assert.deepEqual(portionHeute({ gesamt: 480, heuteSchon: 0, portion: 30, rueckstau: false }),
    { heute: 480, rest: 0, portion: null, geschafft: false });
  assert.deepEqual(portionHeute({ gesamt: 480, heuteSchon: 12, portion: 30, rueckstau: true }),
    { heute: 18, rest: 462, portion: 30, geschafft: false });
  assert.equal(portionHeute({ gesamt: 480, heuteSchon: 31, portion: 30, rueckstau: true }).geschafft, true);
  assert.deepEqual(portionHeute({ gesamt: 10, heuteSchon: 0, portion: 30, rueckstau: true }),
    { heute: 10, rest: 0, portion: null, geschafft: false }, "passt alles hinein: keine Portion");
});

test("heute abgerufen: verschiedene Abfragen, nur echte, nur seit 4 Uhr", () => {
  const jetzt = new Date(2026, 11, 15, 12).getTime();
  const reviews = [
    { cardId: "a", richtung: "td", flag: "normal", zeit: jetzt - 3600e3 },
    { cardId: "a", richtung: "td", flag: "normal", zeit: jetzt - 1800e3 },
    { cardId: "a", richtung: "dt", flag: "normal", zeit: jetzt - 1800e3 },
    { cardId: "b", richtung: "td", flag: "practice", zeit: jetzt - 1800e3 },
    { cardId: "c", richtung: "td", flag: "normal", zeit: jetzt - TAG },
    { cardId: "d", richtung: "td", flag: "normal", zeit: jetzt - 60e3, deleted: true },
  ];
  assert.equal(heuteAbgerufen(reviews, jetzt), 2);
});

test("Rückstau: neue Karten pausieren im betroffenen Fach — in Sitzung und Zählung gleich", () => {
  const jetzt = Date.now();
  const faecher = [{ id: "f1", neuProTag: 10 }, { id: "f2", neuProTag: 10 }];
  const stapel = { s1: { id: "s1", subjectId: "f1" }, s2: { id: "s2", subjectId: "f2" } };
  const karten = [];
  const zustaende = {};
  for (let i = 0; i < 5; i++) karten.push({ ...neueKarte("s1", "n" + i, "x"), id: "n" + i, setId: "s1" });
  for (let i = 0; i < 5; i++) karten.push({ ...neueKarte("s2", "m" + i, "x"), id: "m" + i, setId: "s2" });
  for (let i = 0; i < RUECKSTAU_AB; i++) {
    karten.push({ ...neueKarte("s1", "u" + i, "x"), id: "u" + i, setId: "s1" });
    zustaende["u" + i + ":td"] = { reps: 3, state: 2, stability: 5, due: jetzt - 3 * TAG, subjectId: "f1" };
  }
  const grund = { karten, zustaende, stapelVon: (id) => stapel[id], faecherVon: () => faecher, umfang: Infinity, neuGesamt: 0 };
  const ohne = baueSitzung({ ...grund, rueckstauPause: false });
  const mit = baueSitzung({ ...grund, rueckstauPause: true });
  const neuIn = (s, f) => s.aufgaben.filter((x) => x.fachId === f && !x.zustand).length;
  assert.equal(neuIn(ohne, "f1"), 5);
  assert.equal(neuIn(mit, "f1"), 0, "im Rückstau keine neuen");
  assert.equal(neuIn(mit, "f2"), 5, "das andere Fach bleibt unberührt");
  assert.equal(mit.aufgaben.filter((x) => x.fachId === "f1" && x.zustand).length, RUECKSTAU_AB, "fällig bleibt fällig");
  assert.deepEqual(mit.rueckstauFaecher, ["f1"]);
  const h = heuteAnstehend({ ...grund });
  assert.equal(h.rueckstau, true);
  assert.equal(h.ueberfaellig, RUECKSTAU_AB);
});

test("Fazit in Tagen: je Karte der letzte Stand", () => {
  const t0 = 1e12;
  const v = (tage) => ({ review: { zeit: t0 }, zustand: { due: t0 + tage * TAG } });
  const f = rundenFazit([
    { schluessel: "a", note: 3, verbucht: v(30) },
    { schluessel: "b", note: 1, verbucht: v(0.01) },
    { schluessel: "b", note: 3, verbucht: v(2) },
    { schluessel: "c", note: 3, verbucht: v(12) },
  ]);
  assert.deepEqual(f, { lange: 1, woche: 1, zurueck: 1, karten: 3 });
  assert.equal(fazitInWorten(f),
    "1 Karte hält jetzt mindestens drei Wochen, 1 kommt in den nächsten sieben Tagen wieder und 1 kam in dieser Runde zurück.");
  assert.equal(fazitInWorten({ lange: 0, woche: 0, zurueck: 0, karten: 2 }), "2 Karten sitzen jetzt länger.");
  assert.equal(fazitInWorten(rundenFazit([])), "");
});

test("die neuen Maßnahmen haben Schalter und sind vorgegeben an", () => {
  for (const id of ["f1", "f5", "f7", "f8"]) {
    assert.ok(MASSNAHMEN.some((m) => m.id === id), id);
    assert.ok(aktiv({}, id), id);
  }
});
