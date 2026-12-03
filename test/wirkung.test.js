/*
 * Wirken die Maßnahmen? (core/wirkung.js, 3.12.2026)
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { wilson, urteil, mitVorgeschichte, wirkungAuswerten, wirkungAlsText } from "../src/core/wirkung.js";

const TAG = 86400000;
const START = new Date(2026, 9, 1, 12).getTime();

function review(karte, tag, bewertung, extra = {}) {
  return { id: "r" + Math.random(), cardId: karte, richtung: "td", zeit: START + tag * TAG,
    bewertung, flag: "normal", konfidenz: 1, deleted: false, ...extra };
}

test("Wilson: sinnvolle Grenzen, nichts ohne Daten", () => {
  assert.equal(wilson(0, 0), null);
  const w = wilson(45, 50);
  assert.ok(w.unten < 0.9 && w.oben > 0.9 && w.oben <= 1);
});

test("Urteil: erst ab der Mindestzahl, überlappend heißt gleich", () => {
  const q = (k, n) => ({ k, n, ...wilson(k, n) });
  assert.equal(urteil(q(9, 10), q(5, 10)), "zu-wenig");
  assert.equal(urteil(q(190, 200), q(120, 200)), "besser");
  assert.equal(urteil(q(120, 200), q(190, 200)), "schlechter");
  assert.equal(urteil(q(150, 200), q(145, 200)), "gleich");
  assert.equal(urteil(q(120, 200), q(190, 200), { hoeherBesser: false }), "besser");
});

test("Vorgeschichte: Wiederholung nur an einem späteren Lerntag, Übung und Gelöschtes zählen nicht", () => {
  const liste = mitVorgeschichte([
    review("a", 0, 3), review("a", 0.01, 3), review("a", 2, 1),
    review("a", 3, 3, { flag: "practice" }), review("a", 4, 3, { deleted: true }),
  ]);
  assert.equal(liste.length, 3);
  assert.deepEqual(liste.map((e) => e.wiederholung), [false, false, true]);
});

test("Auswertung: M2 trennt nach der Liste der Maßnahmen", () => {
  const reviews = [];
  // Ohne M2: „sicher" stimmt in der Hälfte der Fälle.
  for (let i = 0; i < 60; i++) reviews.push(review("o" + i, 0, i % 2 ? 3 : 1));
  // Mit M2: fast immer.
  for (let i = 0; i < 60; i++) reviews.push(review("m" + i, 70, i % 20 ? 3 : 1, { massnahmen: ["m2"] }));
  const a = wirkungAuswerten(reviews, {});
  const m2 = a.massnahmen.find((m) => m.id === "m2");
  assert.equal(m2.n.mit, 60);
  assert.equal(m2.zeilen[0].urteil, "besser");
  assert.equal(m2.zeilen[1].urteil, "besser", "sicher, aber falsch wird seltener");
  assert.match(wirkungAlsText(a), /Einschätzung nach dem Antworten · „Sicher“ stimmt/);
});

test("Auswertung: M5 misst die nächste Wiederholung nach einem Fehler", () => {
  const reviews = [];
  for (let i = 0; i < 40; i++) {
    reviews.push(review("x" + i, 0, 1));                                  // Fehler ohne M5
    reviews.push(review("x" + i, 3, i % 2 ? 3 : 1));                      // hält halb
    reviews.push(review("y" + i, 10, 1, { massnahmen: ["m5"] }));         // Fehler mit M5
    reviews.push(review("y" + i, 13, i % 10 ? 3 : 1, { massnahmen: ["m5"] }));
  }
  const m5 = wirkungAuswerten(reviews, {}).massnahmen.find((m) => m.id === "m5");
  assert.equal(m5.zeilen[0].mit.n, 40);
  assert.equal(m5.zeilen[0].ohne.n, 40);
  assert.equal(m5.zeilen[0].urteil, "besser");
});

test("Auswertung ohne Daten stürzt nicht und urteilt nicht", () => {
  const a = wirkungAuswerten([], {});
  assert.ok(a.massnahmen.every((m) => m.zeilen.every((z) => z.urteil === "zu-wenig")));
});
