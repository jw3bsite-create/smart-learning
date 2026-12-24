/* Zeit je Fach: Die Zeit jeder Karte zählt zu ihrem Fach (core/fachzeit.js). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { GELOESCHT, GEMISCHT, jeFach, zeitspuren } from "../src/core/fachzeit.js";
import { summe } from "../src/core/lernzeit.js";

const SEK = 1000, MIN = 60 * SEK;
const T = new Date(2026, 8, 16, 17).getTime();
const stapel = [{ id: "sm", subjectId: "mathe" }, { id: "sd", subjectId: "deutsch" }, { id: "los", subjectId: null }];
const stapelVon = (id) => stapel.find((s) => s.id === id) || null;
const gibtEs = (id) => ["mathe", "deutsch", "chemie"].includes(id);
let nr = 0;
const block = (beginn, sekunden, mehr = {}) => ({ id: "z" + (nr += 1), art: "lernen", bereich: "abrufen", setId: null, subjectId: null, beginn, ende: beginn + sekunden * SEK, sekunden, deleted: false, ...mehr });
const antwort = (setId, zeit, mehr = {}) => ({ id: "r" + (nr += 1), cardId: "k", setId, subjectId: stapelVon(setId)?.subjectId || null, zeit, antwortzeit: 4 * SEK, flag: "normal", ...mehr });
const rechne = (bloecke, quellen = {}, mehr = {}) => Object.fromEntries(jeFach(bloecke, -Infinity, Infinity, { gibtEs, stapelVon, spuren: zeitspuren(quellen), ...mehr })
  .map((z) => [z.subjectId, z.lernen]));

test("Eine Runde über alle Fächer verteilt sich nach den Karten", () => {
  /* 60 s bis zur ersten Antwort (Mathe), 90 s bis zur zweiten (Deutsch), 30 s
     bis zur dritten (Mathe), dann 9 s Abschluss. */
  const reviews = [antwort("sm", T + 60 * SEK), antwort("sd", T + 150 * SEK), antwort("sm", T + 180 * SEK)];
  assert.deepEqual(rechne([block(T, 189)], { reviews }), { mathe: 95, deutsch: 94 }, "der kurze Rest im selben Verhältnis");
  assert.deepEqual(rechne([block(T, 189, { subjectId: "alle" })], { reviews }), { mathe: 95, deutsch: 94 }, "so stand es früher in den Blöcken");
});

test("Was sich nicht sicher zuordnen lässt, heißt „Gemischt“, nicht „Ohne Fach“", () => {
  assert.deepEqual(rechne([block(T, 300)]), { [GEMISCHT]: 300 }, "keine Antwort im Block");
  assert.deepEqual(rechne([block(T, 300, { bereich: "tutor" })], { reviews: [antwort("sm", T + 60 * SEK)] }), { [GEMISCHT]: 300 }, "im Tutor beantwortet man keine Karten");
  assert.deepEqual(rechne([block(T, 400)], { reviews: [antwort("sm", T + 60 * SEK)] }), { mathe: 60, [GEMISCHT]: 340 }, "ein langer Rest gehört keiner Karte");
});

test("„Ohne Fach“ sind nur Stapel, die wirklich keins haben", () => {
  assert.deepEqual(rechne([block(T, 60, { bereich: "karten", setId: "los" })]), { null: 60 });
  assert.deepEqual(rechne([block(T, 60)], { reviews: [antwort("los", T + 60 * SEK)] }), { null: 60 });
  /* Der Stapel hat inzwischen ein Fach. */
  assert.deepEqual(rechne([block(T, 60, { bereich: "karten", setId: "sm", subjectId: null })]), { mathe: 60 });
  /* Das Fach ist gelöscht, der Stapel steht seitdem ohne da: Es zählt, was damals galt. */
  assert.deepEqual(rechne([block(T, 60, { bereich: "karten", setId: "los", subjectId: "weg" })]), { [GELOESCHT]: 60 });
  assert.deepEqual(rechne([block(T, 60)], { reviews: [antwort("fort", T + 60 * SEK, { subjectId: "chemie" })] }), { chemie: 60 }, "der Stapel ist gelöscht, die Antwort kennt ihr Fach");
});

test("Umgezogene Karten zählen zum heutigen Fach", () => {
  const reviews = [antwort("sd", T + 60 * SEK, { cardId: "umgezogen" })];
  assert.deepEqual(rechne([block(T, 60)], { reviews }, { setVon: (id) => (id === "umgezogen" ? "sm" : undefined) }), { mathe: 60 });
});

test("Kurz weggeschaut: Lag die nächste Karte schon da, zählt der Block zu ihr", () => {
  const reviews = [antwort("sm", T + 10 * SEK), antwort("sd", T + 10 * MIN, { antwortzeit: 10 * MIN - 11 * SEK })];
  assert.deepEqual(rechne([block(T, 40)], { reviews }), { mathe: 10, deutsch: 30 });
  assert.deepEqual(rechne([block(T + 20 * SEK, 200)], { reviews }), { deutsch: 200 }, "auch ganz ohne Antwort darin");
  /* Losgelassen kurz nach der letzten Regung: Die Antwort gehört noch dazu. */
  assert.deepEqual(rechne([block(T, 100, { bereich: "fragen" })], { reviews: [antwort("sd", T + 101 * SEK, { antwortzeit: 0 })] }), { deutsch: 100 });
});

test("Eine Runde in einem Fach gehört ganz dorthin", () => {
  assert.deepEqual(rechne([block(T, 300, { subjectId: "deutsch" })], { reviews: [antwort("sd", T + 60 * SEK)] }), { deutsch: 300 });
  assert.deepEqual(rechne([block(T, 300, { subjectId: "deutsch" })]), { deutsch: 300 });
});

test("Erklärungen und Prüfungen tragen ihr Fach selbst", () => {
  const erklaerungen = [{ id: "x", subjectId: "deutsch", setId: null, createdAt: T, fassungen: [{ zeit: T + 5 * MIN }, { zeit: T + 9 * MIN }] },
    { id: "frei", subjectId: null, setId: null, createdAt: T + 60 * MIN, fassungen: [{ zeit: T + 65 * MIN }] }];
  const e = (beginn, sekunden) => block(beginn, sekunden, { bereich: "erklaeren" });
  assert.deepEqual(rechne([e(T, 300), e(T + 6 * MIN, 120)], { erklaerungen }), { deutsch: 420 });
  assert.deepEqual(rechne([e(T + 60 * MIN, 300)], { erklaerungen }), { [GEMISCHT]: 300 }, "ein Thema ohne Fach");
  assert.deepEqual(rechne([e(T, 300)], { reviews: [antwort("sm", T + 100 * SEK)] }), { [GEMISCHT]: 300 }, "Kartenantworten gehören nicht hierher");
  const pruefungen = [{ id: "p", subjectId: "chemie", begonnen: T, abgegeben: T + 90 * MIN }, { id: "nie", subjectId: "mathe", begonnen: T + 200 * MIN, abgegeben: 0 }];
  const p = (beginn, sekunden) => block(beginn, sekunden, { bereich: "pruefung" });
  assert.deepEqual(rechne([p(T, 600), p(T + 20 * MIN, 1200), p(T + 80 * MIN, 610)], { pruefungen }), { chemie: 2410 }, "auch die Blöcke mitten in der Prüfung");
  assert.deepEqual(rechne([p(T + 210 * MIN, 60)], { pruefungen }), { [GEMISCHT]: 60 }, "nie abgegeben");
});

test("Zusammen ist es genau die Gesamtzeit, und Gespeichertes bleibt, wie es ist", () => {
  let same = 7;
  const zufall = () => (same = (same * 16807) % 2147483647) / 2147483647;
  const reviews = [], bloecke = [];
  for (let t = T, i = 0; i < 400; i += 1) {
    const sekunden = 5 + Math.floor(zufall() * 700), art = zufall() < 0.2 ? "erstellen" : "lernen";
    bloecke.push(Object.freeze(block(t, sekunden, { art, bereich: ["abrufen", "fragen", "erklaeren", "tutor"][Math.floor(zufall() * 4)],
      setId: art === "erstellen" ? ["sm", "sd", "los", "fort"][Math.floor(zufall() * 4)] : null, subjectId: [null, "alle", "deutsch", "weg"][Math.floor(zufall() * 4)] })));
    for (let z = t + zufall() * 60 * SEK; z < t + sekunden * SEK; z += 1 + zufall() * 70 * SEK) reviews.push(Object.freeze(antwort(["sm", "sd", "los", "fort"][Math.floor(zufall() * 4)], z)));
    t += sekunden * SEK + zufall() * 9 * MIN;
  }
  const liste = jeFach(bloecke, -Infinity, Infinity, { gibtEs, stapelVon, spuren: zeitspuren({ reviews: Object.freeze(reviews.reverse()) }) });
  const zusammen = (art) => liste.reduce((n, z) => n + z[art], 0);
  assert.deepEqual({ lernen: zusammen("lernen"), erstellen: zusammen("erstellen") }, summe(bloecke));
  assert.ok(liste.every((z) => Number.isInteger(z.lernen) && z.lernen >= 0));
  /* Der Balken zeigt das Lernen, also ordnet es auch die Liste. */
  assert.deepEqual(liste.map((z) => z.lernen), liste.map((z) => z.lernen).sort((a, b) => b - a));
});

test("Geordnet wird nach dem Lernen, Geschriebenes entscheidet nur bei Gleichstand", () => {
  const b = (subjectId, lernen, erstellen) => [block(T, lernen, { subjectId }), ...(erstellen ? [block(T, erstellen, { subjectId, art: "erstellen" })] : [])];
  const liste = jeFach([...b("mathe", 100, 900), ...b("deutsch", 300, 0), ...b("chemie", 100, 0)], -Infinity, Infinity, { gibtEs });
  assert.deepEqual(liste.map((z) => [z.subjectId, z.lernen, z.erstellen]), [["deutsch", 300, 0], ["mathe", 100, 900], ["chemie", 100, 0]]);
});
