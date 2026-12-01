/*
 * Maßnahmen der Recherche vom 1.12.2026 (core/massnahmen.js) und der
 * Klausur-Takt (M3): Schalter, Stichtage, Zielbehaltung je Fach,
 * gemeinsames Tageslimit.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  aktiv, aktiveMassnahmen, fehlendeStichtage, umschalten, empfohleneRetention, retentionVorschlaege, MASSNAHMEN,
} from "../src/core/massnahmen.js";
import { baueSitzung, heuteAnstehend } from "../src/core/warteschlange.js";
import { neueKarte } from "../src/core/model.js";
import { bewerteKarte, neuerZustand } from "../src/core/fsrs.js";

test("Schalter: Vorgabe an, aus heißt aus", () => {
  assert.ok(aktiv({}, "m3"));
  assert.ok(!aktiv({ klausurTakt: false }, "m3"));
  assert.ok(!aktiveMassnahmen({ klausurTakt: false }).includes("m3"));
  assert.equal(aktiveMassnahmen({}).length, MASSNAHMEN.length);
});

test("Stichtage: gesetzt beim ersten Lauf, neu beim Wiedereinschalten, nie überschrieben", () => {
  const t1 = 1000, t2 = 2000;
  const seit = fehlendeStichtage({}, t1);
  assert.equal(seit.m3, t1);
  assert.equal(fehlendeStichtage({ massnahmenSeit: seit }, t2), null, "nichts fehlt mehr");
  const aus = umschalten({ massnahmenSeit: seit }, "m3", false, t2);
  assert.equal(aus.klausurTakt, false);
  assert.equal(aus.massnahmenSeit.m3, t1, "Ausschalten lässt den Stichtag stehen");
  const wieder = umschalten({ ...aus }, "m3", true, t2);
  assert.equal(wieder.massnahmenSeit.m3, t2);
});

test("Zielbehaltung je Fach: Empfehlung am Namen, nur wo sie abweicht", () => {
  assert.equal(empfohleneRetention("GMT"), 0.9);
  assert.equal(empfohleneRetention("Deutsch (eA)"), 0.9);
  assert.equal(empfohleneRetention("Mathematik"), 0.9);
  assert.equal(empfohleneRetention("Chemie"), 0.85);
  assert.equal(empfohleneRetention("GGK"), 0.85);
  assert.equal(empfohleneRetention("Informatik"), 0.85);
  assert.equal(empfohleneRetention("Spanisch"), 0.85);
  assert.equal(empfohleneRetention("Philosophie"), null);
  const v = retentionVorschlaege([
    { id: "a", name: "Chemie", zielRetention: 0.9 },
    { id: "b", name: "Deutsch", zielRetention: 0.9 },
    { id: "c", name: "Sport", zielRetention: 0.8 },
    { id: "d", name: "Spanisch", zielRetention: 0.9, deleted: true },
  ]);
  assert.deepEqual(v.map((x) => [x.fach.id, x.neu]), [["a", 0.85]]);
});

test("Zielbehaltung wirkt auf die Intervalle", () => {
  // Erst durch die Lernschritte, dann zählt die Zielbehaltung.
  let z = neuerZustand("k", "td", "s", "f", 0);
  for (let i = 0; i < 3; i++) z = bewerteKarte(z, 3, { zeit: z.due || 0, wirksam: true });
  const hoch = bewerteKarte(z, 3, { zielRetention: 0.95, zeit: z.due, wirksam: true });
  const tief = bewerteKarte(z, 3, { zielRetention: 0.85, zeit: z.due, wirksam: true });
  assert.ok(tief.due > hoch.due, "niedrigere Zielbehaltung, längerer Abstand");
});

test("gemeinsames Tageslimit: Summe neuer Karten bleibt darunter, je Fach gilt weiter", () => {
  const faecher = [{ id: "f1", neuProTag: 10 }, { id: "f2", neuProTag: 10 }];
  const stapel = { s1: { id: "s1", subjectId: "f1" }, s2: { id: "s2", subjectId: "f2" } };
  const karten = [];
  for (let i = 0; i < 12; i++) karten.push({ ...neueKarte("s1", "a" + i, "x"), id: "a" + i, setId: "s1" });
  for (let i = 0; i < 12; i++) karten.push({ ...neueKarte("s2", "b" + i, "x"), id: "b" + i, setId: "s2" });
  const grund = { karten, zustaende: {}, stapelVon: (id) => stapel[id], faecherVon: () => faecher, umfang: Infinity };
  assert.equal(baueSitzung({ ...grund, neuGesamt: 0 }).aufgaben.length, 20, "aus: je Fach 10");
  assert.equal(baueSitzung({ ...grund, neuGesamt: 12 }).aufgaben.length, 12);
  assert.equal(baueSitzung({ ...grund, neuGesamt: 12, fach: faecher[0] }).aufgaben.length, 10, "je Fach bleibt die Grenze");
  assert.equal(baueSitzung({ ...grund, neuGesamt: 6, fach: faecher[0] }).aufgaben.length, 6);
  // schon heute eingeführte zählen gegen das gemeinsame Limit
  const heute = Date.now();
  const zustaende = { "a0:td": { subjectId: "f1", eingefuehrt: heute, reps: 1, due: heute + 864e5 } };
  assert.equal(heuteAnstehend({ ...grund, zustaende, neuGesamt: 12 }).neu, 11);
});
