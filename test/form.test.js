/*
 * Die Form der Daten (core/form.js): Was von außen kommt, darf falsch sein,
 * aber nie falsch in den Bestand gelangen. Und Richtiges bleibt, wie es ist.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { FORMEN, TEXT_MAX, inForm, einstellungenInForm } from "../src/core/form.js";
import * as model from "../src/core/model.js";
import * as noten from "../src/core/noten.js";
import { neuerZustand } from "../src/core/fsrs.js";
import { PALETTEN, STANDARD_GESTALTUNG, bilderAusDatei, gestaltungInForm, BILDER_FORMAT } from "../src/core/gestaltung.js";
import { STANDARD_EINSTELLUNGEN } from "../src/core/bestand.js";
import { SICHERUNG_FELDER } from "../src/core/db.js";

const echt = {
  folders: [model.neuerOrdner("Mathe"), { ...model.neuerOrdner("Kapitel", "o1"), subjectId: "f1" }],
  sets: [model.neuerStapel("Kant"), { ...model.neuerStapel("Vokabeln", "o1"), subjectId: "f1", richtungen: ["td", "dt"],
    ruht: { seit: 5, tage: 14 }, abschnitte: [{ id: "a1", titel: "Eins" }] }],
  cards: [model.neueKarte("s1", "a", "b", 1.5), model.neueMehrschrittKarte("s1", "x", ["2", { frage: "?", antwort: "3" }]),
    { ...model.neueKarte("s1", "Bild", ""), termImage: "m1", termImageOriginal: "m0", nichtRelevant: true, art: "aufgabe",
      operator: "Nenne", minuten: 5, pflicht: "a, b", abschnitt: "a1", created_by: "selbst",
      masken: { m1: [{ id: "x", x: 0.1, y: 0.2, b: 0.3, h: 0.4 }] }, diagramm: { maske: "x", nummer: 2 },
      feldzeit: { stand: 5, sonst: 4, felder: { term: 5 } } }],
  progress: [model.neuerStand("k1", "s1")],
  subjects: [model.neuesFach("GGK", "#5b8def"), { ...model.neuesFach("Mathe"), reihenfolge: -2.5, pruefungsdatum: 1e12,
    klausuren: [{ id: "kl1", name: "KA 1", datum: 1e12, ordnerIds: ["o1"], stapelIds: [] }] }],
  cardstates: [{ ...neuerZustand("k1", "c2", "s1", "f1"), spur: { n: 2, letzte: "r" } }],
  reviews: [model.neuesReview({ cardId: "k1", bewertung: 3, konfidenz: 2, erinnerungszeit: 900, ohneEingabe: true }),
    { ...model.neuesReview({ cardId: "k1", bewertung: 1 }), massnahmen: ["m1"], kernpunkte: { anzahl: 2, abgehakt: 1, vorbelegt: 2, gewaehlt: 2 } }],
  drafts: [model.neuerEntwurf({ setId: "s1", term: "a" })],
  explanations: [model.mitFassung(model.neueErklaerung({ thema: "Kant" }), "Text", [{ art: "x", stelle: "y", frage: "z" }])],
  exams: [model.neuePruefung({ titel: "P", kriterien: ["a"] }),
    { ...model.neuePruefung({ titel: "P", kriterien: ["a"] }), ergebnis: [{ kriterium: "a", stand: "ja", stelle: "" }], selbstpruefung: { 0: "ja" } }],
  noten: [{ ...noten.neuesNotenfach({ halbjahr: "J1.1", fach: "Mathe", artGewicht: { schriftlich: 2 }, artGewichtEigen: true }),
    leistungen: [noten.neueLeistung({ punkte: 12, was: "KA" }), noten.neueLeistung({})], endpunkte: 11,
    ausstehend: { anzahl: 1, sorte: null }, entfernt: { l1: 5 } }],
  lernzeit: [{ id: "z", art: "lernen", bereich: "abrufen", setId: null, subjectId: null, beginn: 1, ende: 2, sekunden: 0, tag: "2026-12-22", updatedAt: 1, deleted: false }],
  sessions: [{ id: "x", setId: null, modus: "test", zeit: 1, tag: "2026-12-22", gesamt: 3, richtig: 2, dauer: 9 }],
  stellen: [{ id: "karteikarten:s1", inhalt: { folge: ["a"], stelle: 2, tief: { a: [1, null] } }, zeit: 5, updatedAt: 5, deleted: false }],
};

test("jede Ablage der Sicherung hat eine Form", () => {
  assert.deepEqual(Object.keys(FORMEN).sort(), Object.keys(SICHERUNG_FELDER).sort());
});

test("Richtiges bleibt derselbe Eintrag", () => {
  for (const [ablage, saetze] of Object.entries(echt))
    for (const s of saetze) assert.equal(inForm(ablage, s), s, ablage + ": " + JSON.stringify(inForm(ablage, s)));
});

/* Jedes Feld jeder Ablage einmal mit jedem falschen Wert: Danach hat es die
   Art, die der Rest der App erwartet, und ein zweiter Durchgang ändert nichts. */
test("jeder falsche Wert in jedem Feld wird gerichtet", () => {
  const falsch = [null, undefined, {}, [], { a: 1 }, [null], [[1]], "x", "", -1, 1e300, NaN, Infinity, true, () => 1];
  for (const [ablage, [vorbild, zweites]] of Object.entries(echt)) {
    const muster = { ...vorbild, ...zweites };
    for (const feld of Object.keys(muster)) for (const w of falsch) {
      const raus = inForm(ablage, { ...muster, [feld]: w });
      assert.equal(inForm(ablage, raus), raus, ablage + "." + feld + " bleibt nicht stehen");
      const soll = muster[feld], ist = raus[feld];
      if (ist === null || ist === undefined || !(feld in FORMEN[ablage])) continue;
      if (soll === null || soll === undefined) continue;
      if (ablage === "cards" && feld === "art") continue;
      assert.equal(typeof ist, typeof soll, ablage + "." + feld + " = " + String(w) + " → " + String(ist));
      assert.equal(Array.isArray(ist), Array.isArray(soll), ablage + "." + feld);
      if (typeof ist === "number") assert.ok(Number.isFinite(ist), ablage + "." + feld);
    }
  }
});

test("was die Seiten immer brauchen, ist immer da", () => {
  assert.deepEqual([inForm("sets", { id: "s", title: { a: 1 } }).title, inForm("cards", { id: "k", term: null }).term], ["Ohne Titel", ""]);
  assert.equal(inForm("cardstates", { id: "k:td", due: "nie", state: 99, stability: -5 }).due, 0);
  assert.deepEqual(inForm("noten", { id: "n", leistungen: "x" }).leistungen, []);
  assert.equal(inForm("cards", { id: "k", order: "x" }).order, 0);
});

test("keine Hintertür über den Namen eines Felds", () => {
  const satz = JSON.parse('{"id":"k","term":"a","__proto__":{"deleted":true},"extra":{"__proto__":{"x":1},"constructor":{"y":2},"gut":1}}');
  const raus = inForm("cards", satz);
  assert.ok(!Object.hasOwn(raus, "__proto__") && !Object.hasOwn(raus.extra, "__proto__") && !Object.hasOwn(raus.extra, "constructor"));
  assert.equal(raus.extra.gut, 1);
  assert.equal({}.x, undefined);
});

test("endlos Tiefes und Riesiges wird gekappt", () => {
  let tief = {}; const oben = tief;
  for (let i = 0; i < 5000; i++) tief = tief.a = {};
  assert.ok(JSON.stringify(inForm("cards", { id: "k", fremd: oben })).length < 200);
  assert.equal(inForm("cards", { id: "k", term: "x".repeat(TEXT_MAX + 5) }).term.length, TEXT_MAX);
});

test("Gestaltung nimmt nur, was die Oberfläche selbst anbietet", () => {
  for (const p of PALETTEN) assert.deepEqual(gestaltungInForm(p.werte), p.werte, p.name);
  assert.deepEqual(gestaltungInForm({ akzent: "url(https://boese.example/x)", schriftgroesse: "9999", design: "constructor",
    schriftKarten: "__proto__", farbsatz: "toString", grundton: "red;}", fremd: 1 }),
  { akzent: STANDARD_GESTALTUNG.akzent, schriftgroesse: 28, design: "dunkel", schriftKarten: STANDARD_GESTALTUNG.schriftKarten,
    farbsatz: null, grundton: null });
  const datei = JSON.stringify({ format: BILDER_FORMAT, bilder: [null, { name: { a: 1 }, werte: { akzent: "x" } }, { werte: null }] });
  assert.deepEqual(bilderAusDatei(datei, 1).bilder.map((b) => [b.name, b.werte]), [["Eingelesen", { akzent: STANDARD_GESTALTUNG.akzent }]]);
});

test("Einstellungen behalten ihre Art", () => {
  assert.deepEqual(einstellungenInForm(STANDARD_EINSTELLUNGEN, STANDARD_EINSTELLUNGEN), STANDARD_EINSTELLUNGEN);
  const raus = einstellungenInForm({ planerParameter: { w: ["x"] }, schriftgroesse: "url(x)", eigeneErscheinungsbilder: [null, { id: 1 }],
    massnahmenSeit: null, design: {}, rundenGroesse: "viele", neuGesamtProTag: NaN, neues: { a: 1 } }, STANDARD_EINSTELLUNGEN);
  assert.deepEqual(raus, { planerParameter: null, schriftgroesse: 14, eigeneErscheinungsbilder: [], massnahmenSeit: {},
    design: "dunkel", rundenGroesse: 7, neuGesamtProTag: 0, neues: { a: 1 } });
});
