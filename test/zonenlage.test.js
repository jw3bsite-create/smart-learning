import { test } from "node:test";
import assert from "node:assert/strict";
import { zoneNachholen } from "../src/core/zonenlage.js";

test("rollt nicht, wenn die Zone schon zu sehen ist", () => {
  assert.equal(zoneNachholen({ zoneUnten: 300, feldOben: 150, sichtUnten: 400 }), 0);
});
test("holt die Zone ganz herein, wenn oben Platz ist", () => {
  assert.equal(zoneNachholen({ zoneUnten: 450, feldOben: 300, sichtUnten: 400, kopfHoehe: 60 }), 58);
});
test("schiebt das Feld nie unter den Kopf", () => {
  // Zone fehlt 200, über dem Feld sind nur 100 − 60 − 8 = 32 frei
  assert.equal(zoneNachholen({ zoneUnten: 600, feldOben: 100, sichtUnten: 408, kopfHoehe: 60 }), 32);
});
test("rechnet mit dem verschobenen sichtbaren Ausschnitt", () => {
  assert.equal(zoneNachholen({ zoneUnten: 500, feldOben: 300, sichtUnten: 500, sichtOben: 100, kopfHoehe: 50 }), 8);
});
test("rollt nie rückwärts", () => {
  assert.equal(zoneNachholen({ zoneUnten: 500, feldOben: 50, sichtUnten: 400, kopfHoehe: 60 }), 0);
});
