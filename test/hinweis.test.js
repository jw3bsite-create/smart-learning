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
});

test("Eine Antwort mit Hinweis trägt den Vermerk, ohne nicht", () => {
  assert.equal(neuesReview({ cardId: "k", bewertung: 3, mitHinweis: true }).mitHinweis, true);
  assert.equal("mitHinweis" in neuesReview({ cardId: "k", bewertung: 3 }), false);
});

import { kalibrierung, aufschlagFuer } from "../src/core/kalibrierung.js";
import { folgenAusReviews, wiederholungen, bewerten, VORGABE } from "../src/core/optimierer.js";

test("Antworten mit Hinweis zählen nicht in der Kalibrierung", () => {
  const r = (bewertung, mitHinweis) => ({ flag: "normal", konfidenz: 1, bewertung, mitHinweis });
  const k = kalibrierung([r(3, false), r(1, true), r(1, true)]);
  assert.equal(k.stufen[1].anzahl, 1);
  assert.equal(k.ueberschaetzung, 0);
  assert.equal(aufschlagFuer([r(1, true), r(1, true), r(1, true)]), aufschlagFuer([]));
});

test("Planer-Anpassung: mit Hinweis bleibt in der Folge, wird aber nicht bewertet", () => {
  const TAG = 24 * 3600 * 1000;
  const basis = Date.UTC(2026, 10, 1, 12);
  const reviews = [
    { id: "1", cardId: "k", richtung: "td", flag: "normal", bewertung: 3, zeit: basis },
    { id: "2", cardId: "k", richtung: "td", flag: "normal", bewertung: 3, zeit: basis + 3 * TAG, mitHinweis: true },
    { id: "3", cardId: "k", richtung: "td", flag: "normal", bewertung: 1, zeit: basis + 10 * TAG },
  ];
  const folgen = folgenAusReviews(reviews);
  assert.equal(folgen[0].schritte.length, 3);
  assert.equal(folgen[0].schritte[1].hinweis, true);
  assert.equal(wiederholungen(folgen), 1);
  assert.equal(bewerten(VORGABE, folgen).n, 1);
});
