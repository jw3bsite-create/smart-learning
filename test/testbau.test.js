import test from "node:test";
import assert from "node:assert/strict";
import { testBauen, testAuswerten, testStand, istBeantwortet } from "../src/core/testbau.js";
import { fremdeKarten, verschiedeneKarten } from "../src/core/kartenseiten.js";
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

test("Test: gleich lautende Antworten stehen nie als falsch da", () => {
  const artikel = ["der", "die", "das"];
  const doppelt = Array.from({ length: 12 }, (_, i) => ({ ...neueKarte("s", "Wort " + i, i % 2 ? artikel[i % 3] : artikel[i % 3].toUpperCase()), id: "k" + i }));
  for (let i = 0; i < 30; i += 1) {
    for (const f of testBauen(doppelt, { anzahl: 12, arten: ALLE })) {
      assert.notEqual(f.art, "zuordnen", "nur drei verschiedene Antworten, also nichts zuzuordnen");
      if (f.art === "auswahl") assert.equal(new Set(f.wahl.map((w) => w.text.toLowerCase())).size, 3);
      if (f.art === "wahrFalsch" && !f.wahl[0].richtig) assert.notEqual(f.behauptung.text.toLowerCase(), f.seiten.antwort.toLowerCase());
    }
  }
  assert.equal(verschiedeneKarten(doppelt, 6).length, 3);
  assert.equal(verschiedeneKarten(karten, 6).length, 6);
  assert.equal(fremdeKarten(karten, karten[0], "td", 3).some((k) => k.id === "k0"), false);
});
