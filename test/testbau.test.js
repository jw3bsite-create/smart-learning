import test from "node:test";
import assert from "node:assert/strict";
import { testBauen, testAuswerten, testStand, istBeantwortet } from "../src/core/testbau.js";
import { neueKarte } from "../src/core/model.js";

const karten = Array.from({ length: 12 }, (_, i) => ({ ...neueKarte("s", "Frage " + i, "Antwort" + "abcdefghijkl"[i]), id: "k" + i }));
const ALLE = { schreiben: true, auswahl: true, wahrFalsch: true, zuordnen: true };

test("Test: jede Karte höchstens einmal, alle Arten kommen vor", () => {
  const fragen = testBauen(karten, { anzahl: 10, arten: ALLE });
  const ids = fragen.flatMap((f) => (f.art === "zuordnen" ? f.paare.map((p) => p.karte.id) : [f.karte.id]));
  assert.equal(ids.length, 10);
  assert.equal(new Set(ids).size, 10);
  assert.deepEqual([...new Set(fragen.map((f) => f.art))].sort(), ["auswahl", "schreiben", "wahrFalsch", "zuordnen"]);
});

test("Test: alles richtig beantwortet ergibt hundert Prozent, nichts beantwortet null", () => {
  const fragen = testBauen(karten, { anzahl: 12, arten: ALLE, richtung: "beide" });
  const richtige = Object.fromEntries(fragen.map((f) => [f.id, f.art === "zuordnen" ? Object.fromEntries(f.paare.map((p) => [p.karte.id, p.karte.id]))
    : f.art === "schreiben" ? f.seiten.antwort : f.wahl.find((w) => w.richtig).id]));
  assert.ok(fragen.every((f) => istBeantwortet(f, richtige[f.id])));
  assert.deepEqual(testStand(testAuswerten(fragen, richtige)), { gesamt: 12, richtig: 12, offen: 0, prozent: 100 });
  assert.equal(testStand(testAuswerten(fragen, {})).richtig, 0);
  assert.ok(fragen.every((f) => !istBeantwortet(f, undefined)));
});

test("Test: genau eine Möglichkeit ist richtig", () => {
  for (const f of testBauen(karten, { anzahl: 12, arten: { auswahl: true, wahrFalsch: true } })) {
    assert.equal(f.wahl.filter((w) => w.richtig).length, 1);
    assert.equal(new Set(f.wahl.map((w) => w.id)).size, f.art === "auswahl" ? 4 : 2);
  }
});

test("Test: eine lange Antwort bleibt offen, bis der Mensch urteilt", () => {
  const lang = [{ ...neueKarte("s", "Warum", "Weil die Steigung der Tangente dort genau null ist"), id: "l" }];
  const fragen = testBauen(lang, { arten: { schreiben: true } });
  const u = testAuswerten(fragen, { [fragen[0].id]: "keine Steigung" });
  assert.equal(u[fragen[0].id].gut, null);
  assert.equal(testStand(u).offen, 1);
});

test("Test: ohne gewählte Art wird es Auswahl, unter vier Karten kein Zuordnen", () => {
  assert.ok(testBauen(karten, { arten: {} }).every((f) => f.art === "auswahl"));
  assert.ok(testBauen(karten.slice(0, 3), { arten: { zuordnen: true } }).every((f) => f.art === "auswahl"));
});
