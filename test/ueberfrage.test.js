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

test("Zahlen und großgeschriebene Wörter verraten auch unter fünf Buchstaben etwas, Allerweltswörter nie", () => {
  const steht = (stapel, loesung) => Boolean(herkunft({ fach: "Fach", stapel, loesung }).stapel);
  for (const [stapel, loesung] of [["1848/49", "1848"], ["Revolution 1848", "Im Jahr 1848"], ["Kant und Hume", "Immanuel Kant"], ["Kant und Hume", "Kants Ethik"], ["DNA und RNA", "Die RNA"], ["Zelle", "Zellkern"], ["Rom und Rhein", "In Rom"], ["Die EU heute", "die EU"]])
    assert.equal(steht(stapel, loesung), false, stapel + " | " + loesung);
  for (const [stapel, loesung] of [["Kapitel 12", "12 Mol"], ["Die Weimarer Zeit", "Die Inflation"], ["Der Wald", "Er wird der Kaiser"], ["Was ist Recht", "Was man darf"], ["Rom", "Ein Roman"], ["Teil 2", "Ein Teil davon"]])
    assert.equal(steht(stapel, loesung), true, stapel + " | " + loesung);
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
