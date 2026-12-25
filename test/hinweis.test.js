/*
 * Hinweise im Abrufen erst nach zehn Sekunden (core/ablauf.js, 7.12.2026).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { hinweisFrei, HINWEIS_NACH_MS } from "../src/core/ablauf.js";
import { neuesReview } from "../src/core/model.js";

test("Hinweis frei erst nach der Wartezeit und nur vor dem Aufdecken", () => {
  assert.equal(HINWEIS_NACH_MS, 10000);
  assert.equal(hinweisFrei({ hinweis: "H", sichtbarMs: 9999, phase: "tippen" }), false);
  assert.equal(hinweisFrei({ hinweis: "H", sichtbarMs: 10000, phase: "tippen" }), true);
  assert.equal(hinweisFrei({ hinweis: "H", sichtbarMs: 10000, phase: "konfidenz" }), true);
  assert.equal(hinweisFrei({ hinweis: "H", sichtbarMs: 50000, phase: "aufgedeckt" }), false);
  assert.equal(hinweisFrei({ hinweis: "", sichtbarMs: 50000, phase: "tippen" }), false);
  assert.equal(hinweisFrei({ hinweis: "H", sichtbarMs: 0, phase: "tippen", gezeigt: true }), true, "schon gezeigt: nach Neuladen sofort wieder da");
  assert.equal(hinweisFrei({ hinweis: "H", sichtbarMs: 0, phase: "aufgedeckt", gezeigt: true }), false);
});

test("Eine Antwort mit Hinweis trägt den Vermerk, ohne nicht", () => {
  assert.equal(neuesReview({ cardId: "k", bewertung: 3, mitHinweis: true }).mitHinweis, true);
  assert.equal("mitHinweis" in neuesReview({ cardId: "k", bewertung: 3 }), false);
});
