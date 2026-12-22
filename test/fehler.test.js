/*
 * Fehlerheft: Was zählt als Fehler, und in welcher Reihenfolge steht es da?
 *
 * Die Reihenfolge ist keine Kosmetik. Wer eine halbe Stunde hat, soll oben
 * finden, was am meisten kostet: die Karten, die er für sicher hielt und doch
 * nicht wusste.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  fehlerListe, sortiere, nurFach, heftListe, heftLage, ausHeftNehmen, fehlerVonGestern, sicherVorEinerWoche,
} from "../src/core/fehler.js";
import { NOTEN, KONFIDENZ } from "../src/core/fsrs.js";

const TAG = 86400000;
const jetzt = new Date(2026, 8, 17, 12).getTime();

let zaehler = 0;
const abruf = (a = {}) => ({
  id: "r" + (++zaehler), cardId: "k1", richtung: "td", setId: "s1", subjectId: "f1",
  zeit: jetzt - TAG, bewertung: NOTEN.NOCHMAL, konfidenz: KONFIDENZ.UNSICHER,
  flag: "normal", modus: "abrufen", deleted: false, ...a,
});

test("nur Nochmal zählt als Fehler", () => {
  const liste = fehlerListe([
    abruf(), abruf({ bewertung: NOTEN.GUT }), abruf({ bewertung: NOTEN.SCHWER }),
    abruf({ bewertung: NOTEN.LEICHT }),
  ]);
  assert.equal(liste.length, 1);
  assert.equal(liste[0].fehler, 1);
});

/* Im Vorabtest wird geraten, dort sind Fehler ausdruecklich erwuenscht. */
test("Fehler im Vorabtest kommen nicht ins Heft", () => {
  assert.deepEqual(fehlerListe([abruf({ flag: "pretest" })]), []);
  assert.equal(fehlerListe([abruf({ flag: "practice" })]).length, 1,
    "beim Üben zählt der Fehler, wird aber als Übung vermerkt");
  assert.equal(fehlerListe([abruf({ flag: "practice" })])[0].imLernen, 1);
});

test("Karte und Richtung werden getrennt geführt", () => {
  const liste = fehlerListe([abruf(), abruf({ richtung: "dt" }), abruf()]);
  assert.equal(liste.length, 2);
  const td = liste.find((e) => e.richtung === "td");
  assert.equal(td.fehler, 2);
  assert.equal(td.schluessel, "k1:td");
});

test("sicher gesagt und doch falsch wird eigens gezählt", () => {
  const liste = fehlerListe([
    abruf({ konfidenz: KONFIDENZ.SICHER }),
    abruf({ konfidenz: KONFIDENZ.KEINE_AHNUNG }),
  ]);
  assert.equal(liste[0].fehler, 2);
  assert.equal(liste[0].ueberschaetzt, 1);
});

test("Gestern, diese Woche, alle: gezählt wird in Lerntagen", () => {
  const mittag = new Date(2026, 11, 22, 12).getTime(), vor = (tage, stunde = 12) => new Date(2026, 11, 22 - tage, stunde).getTime();
  const reviews = [abruf({ cardId: "heute", zeit: vor(0, 9) }), abruf({ cardId: "nachts", zeit: vor(0, 2) }), abruf({ cardId: "gestern", zeit: vor(1) }),
    abruf({ cardId: "woche", zeit: vor(6) }), abruf({ cardId: "alt", zeit: vor(7) })];
  const im = (zeitraum) => heftListe(reviews, { zeitraum, zeit: mittag }).map((e) => e.cardId).sort();
  assert.deepEqual(im("gestern"), ["gestern", "nachts"], "vor vier Uhr früh zählt zum Vortag");
  assert.deepEqual(im("woche"), ["gestern", "heute", "nachts", "woche"]);
  assert.equal(im("alles").length, 5);
  assert.deepEqual(im("gestern"), fehlerVonGestern(reviews, { zeit: mittag }).map((e) => e.cardId).sort(), "dieselbe Zahl wie auf der Startseite");
});

test("Aus dem Heft genommen, bis es wieder falsch ist", () => {
  const karten = [{ id: "k1" }], weg = ausHeftNehmen({ "fort:td": 5 }, "k1:td", karten, jetzt);
  assert.deepEqual(weg, { "k1:td": jetzt }, "Vermerke zu verschwundenen Karten fallen weg");
  assert.equal(fehlerListe([abruf({ zeit: jetzt - 5 })], { weg }).length, 0);
  assert.equal(fehlerListe([abruf({ zeit: jetzt - 5, richtung: "dt" })], { weg }).length, 1, "die andere Richtung bleibt");
  const [e] = fehlerListe([abruf({ zeit: jetzt - 5 }), abruf({ zeit: jetzt + 5 })], { weg });
  assert.equal(e.fehler, 1, "gezählt wird nur, was danach falsch war");
});

test("Das Heft in drei Teilen, jede Karte nur in einem", () => {
  const stapelVon = (id) => ({ s1: { id: "s1", subjectId: "f1" }, ruhend: { id: "ruhend", subjectId: "f2", ruht: { seit: 1 } } }[id]);
  const k = (id, setId = "s1") => ({ id, setId, term: id, definition: "x", art: "basis" });
  const karten = [k("sicher"), k("falsch"), k("haengt"), k("schlaeft", "ruhend"), { ...k("raus"), nichtRelevant: true }];
  const reviews = [abruf({ cardId: "sicher", konfidenz: KONFIDENZ.SICHER }), abruf({ cardId: "falsch" }), abruf({ cardId: "haengt" }),
    abruf({ cardId: "schlaeft", setId: "ruhend", subjectId: "f2" }), abruf({ cardId: "raus" }), abruf({ cardId: "geloescht" })].map((r) => ({ setId: "s1", ...r }));
  const zustaende = { "haengt:td": { cardId: "haengt", richtung: "td", gesperrt: true, lapses: 8 }, "haengt:dt": { cardId: "haengt", richtung: "dt", gesperrt: true, lapses: 3 } };
  const l = heftLage({ reviews, karten, zustaende, stapelVon, zeitraum: "alles", zeit: jetzt });
  const ids = (x) => x.map((e) => e.cardId).sort();
  assert.deepEqual([ids(l.sicher), ids(l.haengend), ids(l.sonst)], [["sicher"], ["haengt"], ["falsch", "schlaeft"]]);
  assert.equal(l.haengend[0].rueckfaelle, 8);
  assert.deepEqual(l.ueben.sort(), ["falsch:td", "sicher:td"], "Stillgelegtes und Ruhendes kommt nicht dran");
  const f2 = heftLage({ reviews, karten, zustaende, stapelVon, zeitraum: "alles", fach: "f2", zeit: jetzt });
  assert.deepEqual([ids(f2.sicher), ids(f2.haengend), ids(f2.sonst)], [[], [], ["schlaeft"]]);
});

test("die Reihenfolge stellt das Überschätzte nach oben", () => {
  const liste = [
    { schluessel: "a", fehler: 5, ueberschaetzt: 0, zuletzt: jetzt },
    { schluessel: "b", fehler: 1, ueberschaetzt: 1, zuletzt: jetzt - TAG },
    { schluessel: "c", fehler: 3, ueberschaetzt: 0, zuletzt: jetzt - 2 * TAG },
  ];
  assert.deepEqual(sortiere(liste).map((e) => e.schluessel), ["b", "a", "c"]);
});

test("nur ein Fach, ohne Wahl alles", () => {
  const liste = fehlerListe([abruf({ cardId: "k1", subjectId: "f1" }), abruf({ cardId: "k2", subjectId: "f2" }), abruf({ cardId: "k4", subjectId: null })]);
  assert.equal(nurFach(liste, "f2").length, 1);
  assert.equal(nurFach(liste, null).length, 3);
});

test("kein Absturz ohne Daten", () => {
  for (const nichts of [null, undefined, []]) {
    assert.deepEqual(fehlerListe(nichts), []);
    assert.deepEqual(heftLage({ reviews: nichts, karten: [], zustaende: {}, stapelVon: () => null }).ueben, []);
  }
});

test("Einträge aus dem alten Fragemodus bleiben draußen, neue zählen", async () => {
  const { fehlerListe } = await import("../src/core/fehler.js");
  const { neuesReview } = await import("../src/core/model.js");
  const alt = { id: "r1", cardId: "k1", richtung: "td", bewertung: 1, flag: "practice",
    modus: "fragen", zeit: 1000 };
  const neu = neuesReview({ cardId: "k2", bewertung: 1, flag: "practice", modus: "fragen", zeit: 2000 });
  const liste = fehlerListe([alt, neu]);
  assert.deepEqual(liste.map((e) => e.cardId), ["k2"]);
});

test("Vor einer Woche sicher, aber falsch: genau ein Tag, bis es heute geübt ist", () => {
  const zeit = new Date(2026, 10, 27, 15).getTime(), vor = (tage, stunde = 12) => new Date(2026, 10, 27 - tage, stunde).getTime();
  const sicher = (cardId, z) => abruf({ cardId, zeit: z, konfidenz: KONFIDENZ.SICHER });
  const reviews = [sicher("woche", vor(7)), sicher("acht", vor(8)), sicher("sechs", vor(6)), sicher("geuebt", vor(7)), abruf({ cardId: "geuebt", zeit: vor(0, 9), bewertung: NOTEN.GUT }),
    abruf({ cardId: "unsicher", zeit: vor(7) }), sicher("beides", vor(7)), abruf({ cardId: "beides", zeit: vor(1) })];
  const karten = ["woche", "acht", "sechs", "geuebt", "unsicher", "beides"].map((id) => ({ id }));
  assert.deepEqual(sicherVorEinerWoche(reviews, { zeit, karten }).map((e) => e.cardId), ["woche"], "was gestern wieder falsch war, steht bei den Fehlern von gestern");
});
