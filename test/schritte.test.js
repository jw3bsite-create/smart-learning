/* Rechenwege als Text und zurück — für den Editor und das Bearbeiten im Modus. */

import test from "node:test";
import assert from "node:assert/strict";
import { schritteAlsText, textAlsSchritte } from "../src/core/schritte.js";

test("eine Zeile mit Anweisung wird Frage und Antwort", () => {
  assert.deepEqual(textAlsSchritte("ableiten: f'(x) = 2x"), [{ frage: "ableiten", antwort: "f'(x) = 2x" }]);
});

test("ein Verhältnis wie 3:4 wird nicht zerschnitten", () => {
  assert.deepEqual(textAlsSchritte("3:4"), [{ frage: "", antwort: "3:4" }]);
});

test("hin und zurück bleibt alles, leere Zeilen fallen weg", () => {
  const s = [{ frage: "Äußere Ableitung", antwort: "$3(2x+1)^2$" }, { frage: "", antwort: "$6(2x+1)^2$" }];
  assert.deepEqual(textAlsSchritte(schritteAlsText(s) + "\n\n"), s);
});

test("Schritte: was unverändert bleibt, bleibt derselbe Schritt", () => {
  const s = [
    { frage: "Ableitung von $x^2$", antwort: "2x" },
    { frage: "", antwort: "Ergebnis: 5" },
    { antwort: "erste Zeile\nzweite Zeile", frage: "umformen" },
    { frage: "", antwort: "" },
  ];
  assert.equal(JSON.stringify(textAlsSchritte(schritteAlsText(s), s)), JSON.stringify(s.slice(0, 3)));
  assert.deepEqual(textAlsSchritte(schritteAlsText(s) + "\nprüfen: stimmt", s).at(-1), { frage: "prüfen", antwort: "stimmt" });
  assert.deepEqual(textAlsSchritte("Ableitung von f(x): 2x\n3 : 4"), [{ frage: "Ableitung von f(x)", antwort: "2x" }, { frage: "", antwort: "3 : 4" }]);
});
