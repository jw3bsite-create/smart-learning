/* Die Rechnung der Startseite (core/startseite.js). */
import test from "node:test";
import assert from "node:assert/strict";
import { tagesfrage, heuteGelernt, tagesLageStart, genugSatz, morgenDran, klausurKarte, weitermachenKarten, lernwoche } from "../src/core/startseite.js";
import { neuerZustand } from "../src/core/fsrs.js";
import { mitKlausurTermin, neueKlausur } from "../src/core/klausuren.js";

const jetzt = new Date(2026, 11, 22, 15).getTime();
const TAG = 86400000;
const a = (id, setId) => ({ schluessel: id + ":td", karte: { id, setId } });

test("die Tagesfrage kommt aus dem zuletzt offenen Stapel, sonst aus allem Fälligen", () => {
  const alle = [a("k1", "s1"), a("k2", "s2"), a("k3", "s3")];
  assert.equal(tagesfrage(alle, { zuletzt: ["s3", "s2"] }).karte.id, "k3");
  assert.equal(tagesfrage(alle, { zuletzt: ["s9"] }).karte.id, "k1");
  assert.equal(tagesfrage([], { zuletzt: ["s1"] }), null);
});

test("die gemerkte Frage bleibt stehen, bis sie beantwortet ist", () => {
  const alle = [a("k1", "s1"), a("k2", "s2")];
  assert.equal(tagesfrage(alle, { gemerkt: "k1:td", zuletzt: ["s2"] }).karte.id, "k1");
  assert.equal(tagesfrage(alle, { gemerkt: "k1:td", zuletzt: ["s2"], schon: new Set(["k1:td"]) }).karte.id, "k2");
  assert.equal(tagesfrage([a("k1", "s1")], { schon: new Set(["k1:td"]) }).karte.id, "k1", "sonst wartet nichts");
});

test("heute Gelerntes zählt je Abfrage einmal und nur echte Abrufe", () => {
  const r = (cardId, zeit, mehr = {}) => ({ cardId, richtung: "td", flag: "normal", zeit, ...mehr });
  const liste = heuteGelernt([r("k1", jetzt - 5000), r("k1", jetzt), r("k2", jetzt - 9000), r("k3", jetzt, { flag: "practice" }),
    r("k4", jetzt - 2 * TAG), r("k5", jetzt, { deleted: true })], jetzt);
  assert.deepEqual(liste.map((x) => x.cardId), ["k2", "k1"]);
});

test("„Genug für heute“ nach einer Runde in der eingestellten Größe", () => {
  assert.equal(tagesLageStart({ gelernt: 0, offen: 39 }), "frage");
  assert.equal(tagesLageStart({ gelernt: 4, offen: 35 }), "frage");
  assert.equal(tagesLageStart({ gelernt: 5, offen: 34 }), "genug");
  assert.equal(tagesLageStart({ gelernt: 5, offen: 34, menge: "mittel" }), "frage");
  assert.equal(tagesLageStart({ gelernt: 2, offen: 0 }), "genug");
  assert.equal(tagesLageStart({ gelernt: 0, offen: 0 }), "nichts");
  assert.equal(genugSatz({ gelernt: 5, offen: 34, morgen: 6 }), "Fünf abgerufen, 34 sind noch fällig.");
  assert.equal(genugSatz({ gelernt: 5, offen: 34, neu: 4, morgen: 6 }), "Fünf abgerufen, heute noch 30 fällig, 4 neu.");
  assert.equal(genugSatz({ gelernt: 5, offen: 4, neu: 4 }), "Fünf abgerufen, heute noch 4 neu.");
  assert.equal(genugSatz({ gelernt: 5, morgen: 6 }), "Fünf abgerufen, morgen warten sechs.");
  assert.equal(genugSatz({ gelernt: 1, morgen: 1 }), "Eine abgerufen, morgen wartet eine.");
  assert.equal(genugSatz({ gelernt: 20 }), "20 abgerufen, morgen ist frei.");
});

const z = (id, due) => ({ ...neuerZustand(id, "td", "s1", "f"), reps: 3, state: 2, due, stability: 10, last_review: jetzt - TAG });

test("morgen zählt, was bis zum Ende des nächsten Lerntags dazukommt", () => {
  const morgenAbend = new Date(2026, 11, 23, 22).getTime(), nachts = new Date(2026, 11, 24, 3).getTime(), spaeter = new Date(2026, 11, 24, 9).getTime();
  assert.equal(morgenDran([z("a", morgenAbend), z("b", nachts), z("c", spaeter), z("d", jetzt - 1000)], jetzt), 2);
});

test("die Klausurkarte zählt, was bis zum Termin hält, und führt zu genau diesem Stoff", () => {
  const datum = jetzt + 20 * TAG;
  const fach = mitKlausurTermin({ id: "f", name: "Chemie", neuProTag: 1,
    klausuren: [{ ...neueKlausur({ datum, stapelIds: ["s1"] }), name: "" }] }, jetzt);
  const stapel = [{ id: "s1", title: "Laborübungen", subjectId: "f" }, { id: "s2", title: "Anderes", subjectId: "f" }];
  const karten = ["a", "b", "c", "d"].map((id) => ({ id, setId: "s1", term: id, definition: id })).concat({ id: "x", setId: "s2", term: "x", definition: "x" });
  const zustaende = { "a:td": z("a", datum + TAG), "b:td": z("b", jetzt - TAG), "c:td": z("c", datum - TAG) };
  const k = klausurKarte({ faecher: [fach], stapel, ordner: [], karten, zustaende, zeit: jetzt });
  assert.equal(k.gesamt, 4);
  assert.equal(k.haelt, 1);
  assert.equal(k.heute, 2, "eine fällige und eine neue");
  assert.equal(k.titel, "Laborübungen");
  assert.equal(k.kopf, "Klausur in 20 Tagen");
  assert.equal(k.weg, "/abrufen/f/stapel/s1");
  assert.equal(klausurKarte({ faecher: [fach], stapel, ordner: [], karten, zustaende, zeit: jetzt - 40 * TAG }), null);
});

test("Weitermachen: höchstens fünf, Ordner statt mehrerer Stapel darin, Klausur an zweiter Stelle", () => {
  const s = (id, folderId = null) => ({ stapel: { id, title: id.toUpperCase(), subjectId: "f", folderId }, zeit: 1 });
  const feldVon = (x) => (x.id === "leer" ? null : { stelle: 2, gesamt: 9, weg: "/stapel/" + x.id });
  const zuletzt = [s("a"), s("b", "o"), s("c", "o"), s("leer"), s("d", "p"), s("e"), s("g"), s("h")];
  const ordner = [{ id: "o", name: "Klassenarbeit 1" }, { id: "p", name: "Einzeln" }];
  const liste = weitermachenKarten({ zuletzt, feldVon, ordner, fachVon: () => ({ id: "f", name: "GGK" }), klausur: { art: "klausur", id: "x", tage: 20 } });
  assert.deepEqual(liste.map((x) => x.id), ["a", "x", "o", "d", "e"]);
  assert.equal(liste[2].kopf, "Ordner in GGK");
  assert.equal(liste[2].stelle, "B, Karte 3 von 9");
  assert.equal(liste[3].art, "stapel", "ein einzelner Stapel im Ordner steht für sich");
  assert.equal(weitermachenKarten({ zuletzt, feldVon, ordner, klausur: { id: "x", tage: 3 } })[0].id, "x");
});

test("die Lernwoche zeigt drei Tage zurück, heute und drei voraus", () => {
  const r = (tage, n) => Array.from({ length: n }, (_, i) => ({ cardId: "k" + i, richtung: "td", flag: "normal", zeit: jetzt - tage * TAG + i }));
  const w = lernwoche([...r(0, 2), ...r(1, 5), ...r(3, 20)], { zeit: jetzt });
  assert.deepEqual(w.map((t) => t.name), ["Sa", "So", "Mo", "Di", "Mi", "Do", "Fr"]);
  assert.deepEqual(w.map((t) => t.an), [true, false, true, false, false, false, false]);
  assert.equal(w[3].halb, true);
  assert.equal(w[3].heute, true);
});
