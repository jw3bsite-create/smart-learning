import { test } from "node:test";
import assert from "node:assert/strict";
import { lotLaenge, loteVon, gebuendelt, linienEinzeln, linienPfade, tageBisTermin, lotText, HOECHSTENS } from "../src/core/lote.js";
import { neuerZustand } from "../src/core/fsrs.js";

const JETZT = new Date(2026, 11, 22, 18).getTime();
const TAG = 86400000;
const gesehen = (id, richtung, tage) => ({ ...neuerZustand(id, richtung, "s", "f", JETZT - 9 * TAG),
  state: 2, reps: 3, last_review: JETZT - 9 * TAG, due: JETZT + tage * TAG, stability: 10 });

test("je fester, desto länger: ungesehen, heute, dann mit den Tagen", () => {
  assert.deepEqual([-1, 0].map(lotLaenge), [0.05, 0.24]);
  const folge = [-1, 0, 1, 7, 30, 95].map(lotLaenge);
  assert.deepEqual([...folge].sort((a, b) => a - b), folge);
  assert.equal(lotLaenge(95).toFixed(2), "0.96");
  assert.equal(lotLaenge(4000), lotLaenge(95));
});

test("Tage zählen ab dem Lerntag: morgen früh ist ein Tag, nicht null", () => {
  assert.equal(tageBisTermin(gesehen("a", "td", 0.6), JETZT), 1);
  assert.equal(tageBisTermin(gesehen("a", "td", -1), JETZT), 0);
  assert.equal(tageBisTermin(undefined, JETZT), -1);
});

test("eine Karte, eine Linie — und die schwächste Richtung zählt", () => {
  const karten = [{ id: "a", setId: "s" }, { id: "b", setId: "s", nichtRelevant: true }, { id: "c", setId: "s", deleted: true },
    { id: "d", setId: "s" }];
  const zustaende = { "a:td": gesehen("a", "td", 20), "a:dt": gesehen("a", "dt", 3) };
  const lote = loteVon(karten, zustaende, { id: "s", richtungen: ["td", "dt"] }, JETZT);
  assert.deepEqual(lote.map((l) => l.id), ["a", "d"]);
  assert.equal(lote[0].tage, 3);
  assert.equal(lote[1].tage, -1);
});

test("große Stapel: eine Linie für mehrere, keine Karte geht verloren", () => {
  const viele = Array.from({ length: 700 }, (_, i) => ({ id: "k" + i, tage: 0, laenge: 0.24 }));
  const b = gebuendelt(viele);
  assert.equal(b.length, HOECHSTENS);
  assert.equal(b.reduce((s, x) => s + x.anzahl, 0), 700);
  assert.equal(b[1].von, b[0].anzahl);
  assert.equal(gebuendelt(viele.slice(0, 40)).length, 40);
});

test("in Worten", () => {
  assert.deepEqual([-1, 0, 1, 21].map(lotText), ["noch nie gesehen", "heute dran", "hält noch einen Tag", "hält noch 21 Tage"]);
});

test("alle Linien werden zwei Pfade, die gewählte lässt sich auslassen", () => {
  const linien = [{ laenge: 0.5 }, { laenge: 0.24 }, { laenge: 1 }];
  assert.deepEqual(linienPfade(linien), { faeden: "M0 0V500M500 0V240M1000 0V1000", enden: "M0 500h.01M500 240h.01M1000 1000h.01" });
  assert.deepEqual(linienEinzeln(linien)[1], { faden: "M500 0V240", ende: "M500 240h.01" }, "jede auch für sich");
  assert.equal(linienPfade([{ laenge: 0.3 }]).faeden, "M500 0V300");
});
