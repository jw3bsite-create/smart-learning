/* Fach und Stapel über der Frage: Sie dürfen nichts verraten (core/ueberfrage.js). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { ausMehreren, herkunft, verraet } from "../src/core/ueberfrage.js";

test("Steht der Stapelname in der Lösung, bleibt nur das Fach", () => {
  const von = (stapel, loesung, fach = "Deutsch") => herkunft({ fach, stapel, loesung });
  assert.deepEqual(von("Schwarze Romantik", "E. T. A. Hoffmann"), { fach: "Deutsch", stapel: "Schwarze Romantik" });
  for (const loesung of ["Die Schwarze Romantik", "Ein Dichter der Romantik.", "Spätromantik", "Romantiker wie Eichendorff", "Weil sie romantisch war"])
    assert.deepEqual(von("Schwarze Romantik", loesung), { fach: "Deutsch", stapel: null }, loesung);
  assert.deepEqual(von("Das Jahr 1848", "1848"), { fach: "Deutsch", stapel: null }, "die ganze Lösung steht im Namen");
  assert.deepEqual(von("pH", "Der pH-Wert sinkt"), { fach: "Deutsch", stapel: null }, "kurze Namen als ganzes Wort");
  assert.deepEqual(von("pH", "Phosphor"), { fach: "Deutsch", stapel: "pH" });
  assert.deepEqual(von("Wer war es", "Es war Kant, wer sonst"), { fach: "Deutsch", stapel: "Wer war es" }, "kurze Wörter verraten nichts");
});

test("Verrät auch das Fach etwas, steht nichts da", () => {
  assert.equal(herkunft({ fach: "Chemie", stapel: "Chemie Klasse 11", loesung: "Lehre von den Stoffen, Chemie" }), null);
  assert.equal(herkunft({ fach: null, stapel: " ", loesung: "x" }), null);
  assert.deepEqual(herkunft({ fach: null, stapel: "Vokabeln", loesung: "la maleta" }), { fach: null, stapel: "Vokabeln" });
  assert.equal(verraet("Vokabeln", ""), false);
});

test("Mehrere Stapel", () => {
  assert.equal(ausMehreren([{ setId: "a" }, { setId: "a" }]), false);
  assert.equal(ausMehreren([{ setId: "a" }, { setId: "b" }]), true);
});
