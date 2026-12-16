/*
 * Härtetest (core/haerte.js): was als schwach gilt, wie lang die Uhr läuft,
 * welche Stapel zur nächsten Klausur gehören — und dass baueFragen filtert.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { istSchwach, haerteZeit, klausurStapel, HAERTE } from "../src/core/haerte.js";
import { baueFragen } from "../src/core/mischen.js";
import { neuerZustand, bewerteKarte, NOTEN } from "../src/core/fsrs.js";

const TAG = 86400000, JETZT = Date.UTC(2026, 11, 16, 12);
const gelernt = (noten) => {
  let z = neuerZustand("k", "td", "s", "f", JETZT - 100 * TAG);
  noten.forEach((n, i) => { z = bewerteKarte(z, n, { zeit: JETZT - (90 - i * 3) * TAG }); });
  return z;
};

test("istSchwach: Ungesehenes nie, Rückfälle immer", () => {
  assert.equal(istSchwach(null, JETZT), false);
  assert.equal(istSchwach(neuerZustand("k", "td", "s", "f", JETZT), JETZT), false);
  const oft = gelernt([NOTEN.NOCHMAL, NOTEN.GUT, NOTEN.NOCHMAL, NOTEN.GUT, NOTEN.NOCHMAL]);
  assert.ok(Math.max(oft.lapses || 0, oft.nochmalGesamt || 0) >= HAERTE.SCHWACH_RUECKFAELLE);
  assert.equal(istSchwach(oft, JETZT), true);
  assert.equal(istSchwach({ ...oft, gesperrt: true }, JETZT), false);
});

test("haerteZeit: wächst mit der Antwort, in Grenzen", () => {
  assert.equal(haerteZeit(""), HAERTE.ZEIT_MIN);
  assert.ok(haerteZeit("x".repeat(40)) > haerteZeit("x".repeat(10)));
  assert.equal(haerteZeit("x".repeat(1000)), HAERTE.ZEIT_MAX);
});

test("klausurStapel: nur die nächste Klausur je Fach", () => {
  const faecher = [{ id: "f", klausuren: [
    { id: "a", name: "A", datum: JETZT + 5 * TAG, ordnerIds: [], stapelIds: ["s1"] },
    { id: "b", name: "B", datum: JETZT + 20 * TAG, ordnerIds: [], stapelIds: ["s2"] },
  ] }];
  const stapel = [{ id: "s1", subjectId: "f" }, { id: "s2", subjectId: "f" }];
  assert.deepEqual([...klausurStapel(faecher, stapel, [], JETZT)], ["s1"]);
});

test("baueFragen: nurStapel und nurSchwach filtern", () => {
  const karten = [{ id: "k1", setId: "s1", term: "a", definition: "b" },
    { id: "k2", setId: "s2", term: "c", definition: "d" }];
  const stapel = { s1: { id: "s1", subjectId: null }, s2: { id: "s2", subjectId: null } };
  const r = baueFragen({ karten, zustaende: {}, stapelVon: (id) => stapel[id], umfang: 10,
    gewichten: false, nurStapel: new Set(["s1"]), zeit: JETZT });
  assert.ok(r.aufgaben.every((a) => a.stapel.id === "s1"));
  assert.ok(r.vorrat > 0);
  const schwach = baueFragen({ karten, zustaende: {}, stapelVon: (id) => stapel[id], umfang: 10,
    gewichten: false, nurSchwach: true, zeit: JETZT });
  assert.equal(schwach.vorrat, 0);
});
