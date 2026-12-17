/*
 * Tiefenprofil (17.12.2026): mit 6, 40 und 700 Abfragen geprüft, wie im
 * Auftrag verlangt. Fällige an der Linie, Neue als Ringe, viele als Schichten.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { tiefenprofil, tiefeAus, profilText, streuung, HOECHSTENS_PUNKTE, SCHICHTEN } from "../src/core/tiefenprofil.js";

const TAG = 86400000;
const jetzt = Date.UTC(2026, 11, 17, 12);

function menge(n) {
  const liste = [];
  for (let i = 0; i < n; i++) {
    const art = i % 4;
    liste.push({
      id: "k" + i + ":td",
      reps: art === 0 ? 0 : 3, state: art === 0 ? 0 : 2,
      stability: [0, 2, 12, 90][art],
      due: art === 1 ? jetzt - TAG : jetzt + 5 * TAG,
    });
  }
  return liste;
}

test("Tiefe: logarithmisch, 0 an der Linie, 1 ab einem Jahr", () => {
  assert.equal(tiefeAus(0), 0);
  assert.equal(tiefeAus(365), 1);
  assert.equal(tiefeAus(5000), 1);
  assert.ok(tiefeAus(7) > 0.3 && tiefeAus(7) < 0.4);
  assert.ok(tiefeAus(30) > tiefeAus(7));
});

test("Streuung ist fest je Schlüssel und liegt in 0–1", () => {
  assert.equal(streuung("a:td"), streuung("a:td"));
  for (const s of ["a", "b", "xyz:dt"]) assert.ok(streuung(s) >= 0 && streuung(s) < 1);
});

test("6 Abfragen: jeder Punkt einzeln, Fällige an der Linie", () => {
  const p = tiefenprofil(menge(6), { jetzt });
  assert.equal(p.zaehlung.gesamt, 6);
  assert.equal(p.schichten, null);
  assert.equal(p.punkte.length, 6);
  for (const punkt of p.punkte) {
    if (punkt.art === "neu") assert.equal(punkt.tiefe, null);
    if (punkt.art === "faellig") assert.equal(punkt.tiefe, 0);
  }
  assert.equal(profilText(p.zaehlung), "2 fällig, 2 neu");
});

test("40 Abfragen: noch Punkte, Zählung stimmt", () => {
  const p = tiefenprofil(menge(40), { jetzt });
  assert.deepEqual(
    [p.zaehlung.neu, p.zaehlung.faellig, p.zaehlung.aufbau, p.zaehlung.fest], [10, 10, 10, 10]);
  assert.equal(p.punkte.length, 40);
  assert.equal(profilText(p.zaehlung, { lang: true }), "10 fällig, 10 neu, 10 im Aufbau, 10 gefestigt");
});

test("700 Abfragen: Schichten statt Punkte, nichts geht verloren", () => {
  const p = tiefenprofil(menge(700), { jetzt });
  assert.ok(700 * 0.75 > HOECHSTENS_PUNKTE);
  assert.equal(p.schichten.length, SCHICHTEN);
  const inSchichten = p.schichten.reduce((n, s) => n + s.anzahl, 0);
  assert.equal(inSchichten + p.punkte.length, 700);
  assert.ok(p.punkte.every((x) => x.art === "neu"));
  assert.equal(p.schichten[0].faellig, 175);
  /* Die kleine Ansicht: drei Schichten. */
  assert.deepEqual(p.drei.map((s) => s.anzahl), [175, 175, 175]);
});

test("Gesperrte zählen nicht im Profil, leer heißt leer", () => {
  const p = tiefenprofil([{ id: "a:td", reps: 3, stability: 4, due: jetzt + TAG, gesperrt: true }], { jetzt });
  assert.equal(p.zaehlung.gesamt, 0);
  assert.equal(profilText(p.zaehlung), "noch leer");
});
