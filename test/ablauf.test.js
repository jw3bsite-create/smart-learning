/*
 * Einschätzung nach dem Antworten (M2, core/ablauf.js, 1.12.2026).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { startPhase, nachTippen, nachKonfidenz, erinnerungVorbei } from "../src/core/ablauf.js";
import { nachReihenfolge, kalibrierung } from "../src/core/kalibrierung.js";

/* Die Folge der Phasen bis „aufgedeckt“, mit den Entscheidungen dazwischen. */
function folge(opt) {
  const schritte = [startPhase(opt)];
  let p = schritte[0];
  while (p !== "aufgedeckt") {
    p = p === "tippen" ? nachTippen(opt) : nachKonfidenz(opt);
    schritte.push(p);
  }
  return schritte;
}

test("alte Reihenfolge: einschätzen, tippen, aufdecken", () => {
  assert.deepEqual(folge({ danach: false }), ["konfidenz", "tippen", "aufgedeckt"]);
});

test("neue Reihenfolge: tippen, einschätzen (deckt auf); gleich viele Entscheidungen", () => {
  assert.deepEqual(folge({ danach: true }), ["tippen", "konfidenz", "aufgedeckt"]);
  assert.equal(folge({ danach: true }).length, folge({ danach: false }).length);
});

test("Wiedervorlagen ohne Einschätzung, in beiden Reihenfolgen", () => {
  assert.deepEqual(folge({ danach: true, wiederholung: true }), ["tippen", "aufgedeckt"]);
  assert.deepEqual(folge({ danach: false, wiederholung: true }), ["tippen", "aufgedeckt"]);
});

test("die Erinnerungszeit endet mit dem Antworten", () => {
  assert.ok(erinnerungVorbei("konfidenz", { danach: true }));
  assert.ok(!erinnerungVorbei("konfidenz", { danach: false }), "alt: die Einschätzung steht am Anfang");
  assert.ok(erinnerungVorbei("aufgedeckt", {}));
  assert.ok(!erinnerungVorbei("tippen", { danach: true }));
});

test("Kalibrierung: alte und neue Einschätzungen werden nicht vermischt", () => {
  const alt = { flag: "normal", konfidenz: 1, bewertung: 1 };
  const neu = { flag: "normal", konfidenz: 1, bewertung: 3, massnahmen: ["m3", "m2"] };
  const { danach, davor } = nachReihenfolge([alt, neu, { ...alt, massnahmen: ["m3"] }]);
  assert.equal(danach.length, 1);
  assert.equal(davor.length, 2);
  assert.equal(kalibrierung(danach).ueberschaetzung, 0);
  assert.equal(kalibrierung(davor).ueberschaetzung, 1);
});

import { eingabeWiederOffen } from "../src/core/ablauf.js";

test("Zurück zur Eingabe: nur bei der Einschätzung nach dem Antworten, nie beim Rechenweg", () => {
  assert.equal(eingabeWiederOffen("konfidenz", { danach: true }), true);
  assert.equal(eingabeWiederOffen("konfidenz", { danach: false }), false);   // vorher eingeschätzt: noch nichts getippt
  assert.equal(eingabeWiederOffen("aufgedeckt", { danach: true }), false);  // Lösung gesehen
  assert.equal(eingabeWiederOffen("tippen", { danach: true }), false);
  assert.equal(eingabeWiederOffen("konfidenz", { danach: true, mehrschritt: true }), false);
});
