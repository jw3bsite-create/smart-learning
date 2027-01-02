/* Was die Seitenleiste rechnet (core/seitenleiste.js). */
import test from "node:test";
import assert from "node:assert/strict";
import * as model from "../src/core/model.js";
import { neuerZustand } from "../src/core/fsrs.js";
import { fachStandText, fachStufen, fachTiefe, leistenOrt, linienEnde, reiheErgaenzen, stufeBei, zuletztFaecher } from "../src/core/seitenleiste.js";
import { zuletztGeoeffnet } from "../src/core/startseite.js";
import { rundeBalken } from "../src/core/runde.js";

const s = (id, subjectId, mehr = {}) => ({ id, subjectId, ...mehr });
const STAPEL = [s("a", "mathe"), s("b", "chemie"), s("c", "mathe"), s("d", null), s("e", "deutsch", { deleted: true }), s("f", "gmt")];
const stapelVon = (id) => STAPEL.find((x) => x.id === id);

test("zuletzt geöffnet: je Stapel das jüngste, Gemerktes und Geübtes zusammen, gemischtes Abrufen zählt nicht", () => {
  const reviews = [{ setId: "a", zeit: 5, modus: "lernen" }, { setId: "a", zeit: 9, modus: "karten" }, { setId: "f", zeit: 99, modus: "abrufen" },
    { setId: "b", zeit: 20, modus: "test", deleted: true }, { setId: "weg", zeit: 50, modus: "lernen" }];
  const liste = zuletztGeoeffnet({ reviews, gemerkt: [{ setId: "b", zeit: 7 }, { setId: "e", zeit: 30 }], stapelVon, nicht: new Set(["abrufen"]) });
  assert.deepEqual(liste.map((x) => [x.s.id, x.zeit]), [["a", 9], ["b", 7]]);
});

test("„Zuletzt gelernt“: jedes Fach einmal, das jüngste zuerst, höchstens fünf, ohne Fach fehlt", () => {
  const zuletzt = ["c", "d", "b", "a", "f"].map((id) => ({ s: stapelVon(id) }));
  assert.deepEqual(zuletztFaecher(zuletzt), ["mathe", "chemie", "gmt"]);
  assert.deepEqual(zuletztFaecher(Array.from({ length: 9 }, (_, i) => ({ s: s("x" + i, "f" + i) }))), ["f0", "f1", "f2", "f3", "f4"]);
  assert.deepEqual(zuletztFaecher([]), []);
});

test("unter der Maus rückt nichts: Neues hängt sich hinten an", () => {
  assert.deepEqual(reiheErgaenzen(["a", "b"], ["c", "b", "a"]), ["a", "b", "c"]);
  assert.deepEqual(reiheErgaenzen(["a", "b", "c", "d", "e"], ["f"]), ["a", "b", "c", "d", "e"]);
});

test("je fester ein Fach, desto länger die Linie, gerechnet wie „Was sitzt“", () => {
  const set = { ...model.neuerStapel("Terme"), id: "a", subjectId: "mathe" }, fremd = { ...model.neuerStapel("Salze"), id: "b", subjectId: "chemie" };
  const von = (id) => ({ a: set, b: fremd })[id];
  const karten = [0, 1, 2].map((i) => ({ ...model.neueKarte("a", "F" + i, "A", i), id: "k" + i })).concat({ ...model.neueKarte("b", "F", "A", 0), id: "x" });
  const ab = (stability) => ({ ...neuerZustand(), state: 2, reps: 3, stability, lastReview: Date.now() });
  const zustaende = { "k0:td": ab(400), "k1:td": ab(400) };
  const stufen = fachStufen(karten, zustaende, von, ["mathe", "leer"]);
  assert.equal(stufen.get("mathe").reduce((a, b) => a + b, 0), 3, "nur die eigenen Karten");
  assert.equal(stufen.get("mathe")[0], 1);
  assert.ok(!stufen.has("chemie"));
  assert.equal(fachTiefe(stufen.get("leer")), 0);
  assert.equal(fachTiefe([4, 0, 0, 0]), 0); assert.equal(fachTiefe([0, 0, 0, 4]), 1); assert.equal(fachTiefe(undefined), 0);
  assert.ok(fachTiefe([1, 2, 1, 0]) < fachTiefe([0, 2, 1, 1]));
});

test("in Worten ohne Zahlen, ohne Karten steht nichts da", () => {
  assert.equal(fachStandText([5, 1, 0, 0]), "das meiste noch ungesehen");
  assert.equal(fachStandText([0, 1, 2, 7]), "das meiste fest");
  assert.equal(fachStandText([0, 3, 3, 0]), "das meiste im Aufbau");
  assert.equal(fachStandText([0, 0, 0, 0]), ""); assert.equal(fachStandText(undefined), "");
  for (const x of [[1, 0, 0, 0], [0, 0, 1, 0]]) assert.ok(!/\d/.test(fachStandText(x)));
});

test("„Fortsetzen“: „noch 4 von 6“ und der Balken sagen dasselbe", () => {
  const aufgaben = ["a", "b", "c", "d", "e"].map((k) => ({ s: k + ":td" }));
  const runde = (stelle, noten) => ({ aufgaben, stelle, ergebnisse: noten.map((note, i) => ({ schluessel: aufgaben[i].s, note })) });
  assert.deepEqual(rundeBalken(runde(0, [])), { noch: 5, gesamt: 5, stuecke: [0, 0, 0, 0, 0] });
  assert.deepEqual(rundeBalken(runde(2, [3, 3])), { noch: 3, gesamt: 5, stuecke: [1, 1, 0, 0, 0] });
  const sechs = { aufgaben: ["a", "b", "c", "d", "e", "f", "a"].map((s) => ({ s })), stelle: 2, ergebnisse: [] };
  assert.deepEqual(rundeBalken(sechs), { noch: 5, gesamt: 6, stuecke: [1, 0, 0, 0, 0, 0] }, "eine Wiedervorlage ist dieselbe Karte");
});

test("am PC gilt der Ort, der zu sehen ist", () => {
  const ort = (weg) => leistenOrt(weg.split("/").filter(Boolean), ["mathe"]);
  assert.deepEqual(["/start", "/faecher", "/stapel/a", "/", "/suche/x", "/mehr", "/einstellungen/aussehen", "/abrufen/alle"].map(ort), [0, 1, 3, 3, 3, 4, 4, 2]);
  assert.deepEqual(["/punkte", "/punkte/12.1", "/fehler", "/fach/mathe", "/fach/mathe/ordner/o", "/fach/chemie"].map(ort), ["punkte", "punkte", "fehler", "mathe", "mathe", 1]);
});

test("der Rand rastet an drei Stellen ein", () => {
  assert.deepEqual([400, 273, 171, 170, 77, 39, 38, 0, -50].map(stufeBei), ["auf", "auf", "auf", "schmal", "schmal", "schmal", "zu", "zu", "zu"]);
});

test("schon wenig Gelerntes macht die Linie sichtbar länger", () => {
  assert.equal(linienEnde(undefined), 8); assert.equal(linienEnde([0, 0, 0, 5]), 22);
  assert.ok(linienEnde([90, 10, 0, 0]) - linienEnde([100, 0, 0, 0]) > 2);
});
