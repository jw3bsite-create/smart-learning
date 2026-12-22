import test from "node:test";
import assert from "node:assert/strict";
import { reiheBeginnen, inRichtung, aufgabeJetzt, werten, dochRichtig, weiter, bilanz, ohneKarte } from "../src/core/uebungsreihe.js";

const karten = ["a", "b", "c"].map((id) => ({ id }));
const beginnen = (wieder = true) => reiheBeginnen(inRichtung(karten, "td"), { wieder });
const antworten = (r, ...urteile) => urteile.reduce((x, gut) => weiter(werten(x, gut)), r);

test("Reihe: Falsches kommt am Ende noch einmal, bis es sitzt", () => {
  let r = antworten(beginnen(), true, false, true);
  assert.equal(aufgabeJetzt(r).karte.id, "b");
  assert.equal(aufgabeJetzt(r).wiederholung, true);
  r = antworten(r, false);
  assert.equal(r.fertig, false);
  r = antworten(r, true);
  assert.equal(r.fertig, true);
  assert.equal(aufgabeJetzt(r), null);
  const b = bilanz(r);
  assert.deepEqual([b.gesamt, b.aufAnhieb, b.falsch, b.versuche, b.treffer], [3, 2, ["b"], 5, 3]);
  assert.deepEqual(b.karten.map((k) => k.stand), ["gut", "falsch", "gut"]);
  assert.deepEqual(b.balken, [1, 1, 1]);
});

test("Reihe: ohne Wiederholung endet sie nach der letzten Frage", () => {
  const r = antworten(beginnen(false), false, false, true);
  assert.equal(r.fertig, true);
  assert.equal(r.aufgaben.length, 3);
});

test("Reihe: doch richtig nimmt Urteil und Wiederholung zurück", () => {
  let r = werten(beginnen(), false);
  assert.equal(r.aufgaben.length, 4);
  r = dochRichtig(r);
  assert.equal(r.aufgaben.length, 3);
  assert.deepEqual(r.urteile, [{ schluessel: "a", richtig: true }]);
  assert.equal(bilanz(weiter(r)).noch, 2);
});

test("Reihe: beide Richtungen wechseln sich ab, jede Aufgabe hat ihren Schlüssel", () => {
  const r = reiheBeginnen(inRichtung(karten, "beide"));
  assert.deepEqual(r.aufgaben.map((a) => a.richtung), ["td", "dt", "td"]);
  assert.equal(new Set(r.aufgaben.map((a) => a.schluessel)).size, 3);
});

test("Reihe: eine Karte, die nicht drankommt, fällt überall heraus", () => {
  let r = ohneKarte(antworten(beginnen(), true), "b");
  assert.equal(aufgabeJetzt(r).karte.id, "c");
  assert.equal(bilanz(r).gesamt, 2);
  r = ohneKarte(r, "c");
  assert.equal(r.fertig, true);
  assert.equal(bilanz(r).beantwortet, 1);
});
