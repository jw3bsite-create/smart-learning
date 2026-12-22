/*
 * Die Stelle im Stapel und offene Runden: erhalten, auch am anderen Gerät und
 * wenn sich der Stapel ändert (22.12.2026).
 */
import test from "node:test";
import assert from "node:assert/strict";
import { standAnpassen, auswahlIds } from "../src/core/karteikartenstand.js";
import { stellenImGeraet, stellenVergleich, stellenSatz, gleicheStelle } from "../src/core/stellen.js";
import { mitGeraeten, einig } from "./hilfen/geraete.mjs";

const wv = (...ids) => ({ folge: ids.map((id) => ({ id, grund: "erst" })), fehler: { b: 1 } });
const ids = (e) => e.wv.folge.map((x) => x.id).join("");

test("eine neue Karte kommt an ihren Platz, die Stelle bleibt", () => {
  const e = standAnpassen({ wv: wv("a", "b", "c", "d"), stelle: 2, vorher: [..."abcd"], jetzt: [..."abcxd"] });
  assert.equal(ids(e), "abcxd");
  assert.equal(e.stelle, 2);
  assert.deepEqual(e.wv.fehler, { b: 1 });
});

test("neu vor der Stelle eingefügt: kommt am Ende, wird also nicht übersprungen", () => {
  const e = standAnpassen({ wv: wv("a", "b", "c"), stelle: 2, vorher: [..."abc"], jetzt: [..."axbc"] });
  assert.equal(ids(e), "abcx");
  assert.equal(e.stelle, 2);
});

test("mehrere neue behalten ihre Reihenfolge; Gelöschtes fällt samt Wiedervorlagen weg", () => {
  assert.equal(ids(standAnpassen({ wv: wv("a", "b"), stelle: 0, vorher: [..."ab"], jetzt: [..."axyb"] })), "axyb");
  const e = standAnpassen({ wv: wv("a", "b", "a", "c"), stelle: 3, vorher: [..."abc"], jetzt: [..."bc"] });
  assert.equal(ids(e), "bc");
  assert.equal(e.stelle, 1);
});

test("war die offene Karte die letzte, ist der Stapel durch", () => {
  const e = standAnpassen({ wv: wv("a", "b"), stelle: 1, vorher: [..."ab"], jetzt: ["a"] });
  assert.equal(e.stelle, e.wv.folge.length);
  assert.deepEqual(auswahlIds("a,b:gemischt"), ["a", "b"]);
});

test("Gerät und Bestand: der jüngere Stand gilt, Vorbei bleibt vorbei", () => {
  const lager = {
    "kk:karteikarten:s1": { stelle: 3, zeit: 100 },
    "kk:karteikarten:s2": { stelle: 9, zeit: 100 },
    "kk:karteikarten:s3": { stelle: 0, zeit: 0 },
    "kk:karteikarten:alt": { stelle: 5, lerntag: "2026-12-20" },
    "kk:abrufRunden": [{ id: "r1", zeit: 50 }, { id: "r2", zeit: 60 }],
    "kk:anderes": 1,
  };
  const da = stellenImGeraet(Object.keys(lager), (s) => lager[s]);
  const v = stellenVergleich(da, [
    stellenSatz({ id: "karteikarten:s1", inhalt: { stelle: 7 }, zeit: 200 }),
    stellenSatz({ id: "karteikarten:s2", inhalt: { stelle: 1 }, zeit: 50 }),
    stellenSatz({ id: "runde:r1", inhalt: null, zeit: 70 }),
  ]);
  assert.deepEqual(v.setzen, [{ id: "karteikarten:s1", inhalt: { stelle: 7 } }]);
  assert.deepEqual(v.entfernen, ["runde:r1"]);
  assert.deepEqual(v.fehlen.map((f) => f.id).sort(), ["karteikarten:alt", "runde:r2"], "nur Geöffnetes bleibt hier");
  assert.ok(gleicheStelle({ stelle: 1, zeit: 1 }, { stelle: 1, zeit: 2 }));
});

/* eslint-disable no-undef -- A und b gibt es auf dem Gerät */
test("die Stelle kommt am anderen Gerät an, die jüngere gewinnt als Ganzes", () => mitGeraeten(async ({ handy, pc }) => {
  const merken = async () => A.stellenSchreiben([{ id: "karteikarten:s1", inhalt: wert.inhalt, zeit: Date.now() + wert.um }]);
  await handy(merken, { inhalt: { stelle: 7, folge: "abc" }, um: 0 });
  await pc(merken, { inhalt: { stelle: 2, folge: "cba" }, um: -5000 });
  await einig(pc, handy);
  const lies = async () => (await A.stellenLesen()).map((e) => [e.inhalt?.stelle, e.inhalt?.folge, e.deleted]);
  assert.deepEqual(await pc(lies), [[7, "abc", false]]);
  await handy(merken, { inhalt: null, um: 10 });
  await einig(handy, pc);
  assert.deepEqual((await pc(lies)).map((x) => x[2]), [true]);
}));
