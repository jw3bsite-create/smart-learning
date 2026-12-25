/* Vor der Klausur: Ihr Stoff kommt zuerst, der Endspurt geht durch alles, und „Reicht die Zeit?“ rechnet mit dem, was wirklich drankommt. */
import test from "node:test";
import assert from "node:assert/strict";
import { baueSitzung, baueCramSitzung, pensumPruefen, heuteAnstehend, morgenAnstehend, CRAM_AB_TAGEN } from "../src/core/warteschlange.js";
import { gewichtNachKlausur, neueKlausur } from "../src/core/klausuren.js";
import { cramZahl, endspurtStapel } from "../src/core/rundenbau.js";
import { lernvorschlaege, ENDSPURT_TAGE } from "../src/core/vorschlaege.js";
import { neueKarte, neuesFach, richtungenFuer, mitFachRichtungen } from "../src/core/model.js";
import { neuerZustand, bewerteKarte, NOTEN } from "../src/core/fsrs.js";
import { rundenOrt } from "../src/core/runde.js";

const TAG = 86400000, jetzt = new Date(2027, 2, 10, 16).getTime();
const stapel = [{ id: "kl", subjectId: "f" }, { id: "rest", subjectId: "f" }];
const stapelVon = (id) => stapel.find((s) => s.id === id) || null;
const karten = (setId, n) => Array.from({ length: n }, (_, i) => ({ ...neueKarte(setId, "F" + i, "A" + i, i), id: setId + i }));
const fachMit = (tage, neuProTag = 15) => {
  const k = neueKlausur({ name: "KA", datum: jetzt + tage * TAG, stapelIds: ["kl"] });
  return { ...neuesFach("Mathe"), id: "f", neuProTag, klausuren: [k], pruefungsdatum: k.datum, naechsteKlausur: k };
};

test("Kurz vor der Klausur kommen ihre neuen Karten zuerst, danach der Rest", () => {
  const fach = fachMit(7), alle = [...karten("kl", 60), ...karten("rest", 240)], zustaende = {};
  for (let t = 0; t < 7; t++) {
    const zeit = jetzt + t * TAG, gewicht = gewichtNachKlausur([fach], stapel, [], zeit);
    const s = baueSitzung({ karten: alle, zustaende, stapelVon, faecherVon: () => [fach], umfang: Infinity, zeit, gewicht });
    for (const a of s.aufgaben) if (!a.zustand) zustaende[a.schluessel] = bewerteKarte({ ...neuerZustand(a.karte.id, "td", a.stapel.id, "f") }, NOTEN.LEICHT, { zeit });
  }
  assert.equal(Object.keys(zustaende).filter((k) => k.startsWith("kl")).length, 60);
  assert.ok(Object.keys(zustaende).some((k) => k.startsWith("rest")), "was übrig ist, geht an den Rest");
});

test("Der Endspurt geht nach und nach durch den ganzen Stoff", () => {
  const alle = karten("kl", 100), gesehen = new Set(), reviews = [];
  for (let i = 0; i < 3; i++) {
    const s = baueCramSitzung({ karten: alle, zustaende: {}, stapelVon, fach: { id: "f" }, schon: cramZahl(reviews, jetzt) });
    for (const a of s.aufgaben) { gesehen.add(a.schluessel); reviews.push({ cardId: a.karte.id, richtung: "td", flag: "cram", zeit: jetzt }); }
  }
  assert.equal(gesehen.size, 100);
});

test("Der Vorschlag „Endspurt“ führt in den Endspurt, und den gibt es genauso lange", () => {
  const [v] = lernvorschlaege({ faecher: [fachMit(6)], jetzt });
  assert.equal(v.weg, rundenOrt({ fachId: "f", endspurt: true }).weg);
  assert.equal(CRAM_AB_TAGEN, ENDSPURT_TAGE);
  assert.notEqual(rundenOrt({ fachId: "f", endspurt: true }).basis, rundenOrt({ fachId: "f" }).basis);
});

test("Reicht die Zeit? Gezählt wird der Klausurstoff, und das Tageslimit gilt", () => {
  const fach = fachMit(7), alle = [...karten("kl", 60), ...karten("rest", 240)];
  const p = pensumPruefen(alle, {}, endspurtStapel(stapelVon, fach, stapel, []), fach, jetzt);
  assert.equal(p.offen, 60);
  assert.equal(p.machbar, true);
  const knapp = pensumPruefen(karten("kl", 200), {}, stapelVon, fachMit(10), jetzt);
  assert.equal(knapp.machbar, false);
  assert.match(knapp.text, /150 von 200/);
  assert.equal(pensumPruefen(karten("kl", 200), {}, stapelVon, fachMit(10, 9999), jetzt).machbar, true, "ohne Limit reichen zwanzig am Tag");
});

test("Morgen zählt mit den neuen Karten, wie der Anker sie morgen zeigt", () => {
  const fach = { ...neuesFach("Mathe"), id: "f", neuProTag: 5 }, alle = karten("kl", 30), zustaende = {};
  for (const k of alle.slice(0, 5)) zustaende[k.id + ":td"] = bewerteKarte(neuerZustand(k.id, "td", "kl", "f"), NOTEN.LEICHT, { zeit: jetzt });
  const wahl = { karten: alle, zustaende, stapelVon, faecherVon: () => [fach] };
  assert.equal(heuteAnstehend({ ...wahl, zeit: jetzt }).gesamt, 0);
  assert.deepEqual(morgenAnstehend({ ...wahl, zeit: jetzt }), { faellig: 0, neu: 5, gesamt: 5 });
});

test("„Beide Richtungen“ am Fach gilt für Stapel ohne eigene Einstellung, nur bei einfachen Karten", () => {
  const f = { id: "f", richtungen: ["td", "dt"] }, eigen = { id: "e", subjectId: "f", richtungen: ["td"] };
  const [a, b, c] = mitFachRichtungen([{ id: "a", subjectId: "f" }, eigen, { id: "c", subjectId: "g" }], [f, { id: "g", richtungen: ["td"] }]);
  const karte = neueKarte("a", "perro", "Hund", 0);
  assert.deepEqual(richtungenFuer(karte, a), ["td", "dt"]);
  assert.deepEqual(richtungenFuer(karte, b), ["td"]);
  assert.equal(b, eigen);
  assert.deepEqual(richtungenFuer(karte, c), ["td"]);
  assert.deepEqual(richtungenFuer({ ...karte, art: "mehrschritt" }, a), ["td"]);
});
