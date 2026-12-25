/*
 * Die laufende Abrufen-Runde überlebt Zurück, Reiterwechsel und Neuladen
 * (core/runde.js, UX-Bericht 27.11.2026). Geprüft: Schnappschuss hin und
 * zurück, Lerntag, fehlende Karten, Wiedervorlagen, Balken.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { rundeSchnappschuss, rundeGilt, rundeOffen, offeneKarte, rundeWiederherstellen } from "../src/core/runde.js";

const JETZT = new Date(2026, 10, 27, 15).getTime();
const stapel = { id: "s1", subjectId: "de", title: "Deutsch" };
const stapelVon = (id) => (id === "s1" ? stapel : null);
const karten = ["a", "b", "c"].map((id) => ({ id, setId: "s1", term: id, definition: id.toUpperCase() }));
const aufgabe = (id, extra = {}) => ({
  karte: karten.find((k) => k.id === id), stapel, richtung: "td", fachId: "de",
  schluessel: id + ":td", ...extra,
});
const sitzung = {
  aufgaben: [aufgabe("a"), aufgabe("b"), aufgabe("c"), aufgabe("a", { grund: "falsch", wiederholung: 1 })],
  wv: { folge: [{ id: "a:td", grund: "erst" }], fehler: { "a:td": 1 }, langsamSchon: {}, problem: [], verlauf: [] },
  faellig: 2, neu: 1,
};
const schnapp = (mehr = {}) => rundeSchnappschuss({
  id: "r1", basis: "de||", weg: "/abrufen/de", titel: "Abrufen — Deutsch", sitzung,
  stelle: 2, phase: "tippen", konfidenz: 2, eingabe: "halb getippt",
  ergebnisse: [{ schluessel: "a:td", note: 1 }, { schluessel: "b:td", note: 3 }],
  groesse: "klein", zeit: JETZT, ...mehr,
});

test("Schnappschuss und Wiederherstellen ergeben dieselbe Runde", () => {
  const s = JSON.parse(JSON.stringify(schnapp()));   // wie aus dem Speicher
  assert.ok(rundeGilt(s, { basis: "de||", zeit: JETZT }));
  const neu = rundeWiederherstellen(s, { karten, zustaende: {}, stapelVon });
  assert.deepEqual(neu.aufgaben.map((a) => a.schluessel), ["a:td", "b:td", "c:td", "a:td"]);
  assert.equal(neu.aufgaben[3].grund, "falsch", "die Wiedervorlage bleibt eine");
  assert.equal(neu.aufgaben[3].wiederholung, 1);
  assert.equal(neu.aufgaben[0].karte.definition, "A", "Karten kommen frisch aus dem Bestand");
  assert.deepEqual(neu.wv.fehler, { "a:td": 1 });
  assert.equal(s.eingabe, "halb getippt");
  assert.equal(s.phase, "tippen");
});

test("nur am selben Lerntag und am selben Ort", () => {
  const s = schnapp();
  assert.ok(rundeGilt(s, { zeit: JETZT + 3 * 3600000 }), "später am selben Tag");
  assert.equal(rundeGilt(s, { zeit: JETZT + 14 * 3600000 }), false, "nach 4 Uhr am nächsten Morgen nicht mehr");
  assert.equal(rundeGilt(s, { basis: "ma||", zeit: JETZT }), false, "ein anderes Fach beginnt neu");
  assert.equal(rundeGilt(null), false);
  assert.equal(rundeGilt({ ...s, stelle: 9 }, { zeit: JETZT }), false, "Stelle hinter dem Ende");
});

test("fehlt eine Karte, läuft die Runde ohne sie weiter, an derselben Stelle", () => {
  const s = schnapp({ sitzung: { ...sitzung, wv: { ...sitzung.wv, folge: ["a", "b", "c", "a"].map((id) => ({ id: id + ":td" })) } } });
  const ohneB = rundeWiederherstellen(s, { karten: karten.filter((k) => k.id !== "b"), zustaende: {}, stapelVon });
  assert.deepEqual(ohneB.aufgaben.map((a) => a.schluessel), ["a:td", "c:td", "a:td"]);
  assert.deepEqual(ohneB.wv.folge.map((e) => e.id), ["a:td", "c:td", "a:td"], "die Wiedervorlage rückt mit");
  assert.equal(ohneB.stelle, 1, "weiter bei c");
  assert.equal(ohneB.aktuelleFehlt, false);
  const abgehakt = karten.map((k) => (k.id === "c" ? { ...k, nichtRelevant: true } : k));
  const ohneC = rundeWiederherstellen(s, { karten: abgehakt, zustaende: {}, stapelVon });
  assert.equal(ohneC.aktuelleFehlt, true);
  assert.equal(ohneC.aufgaben[ohneC.stelle].schluessel, "a:td");
  assert.equal(rundeWiederherstellen(s, { karten: [], zustaende: {}, stapelVon }), null);
});

test("Erst nach der Antwort vom anderen Gerät aufgedeckt: Der jüngere Schnappschuss kennt sie nicht, die Karte fällt trotzdem weg", () => {
  const mit = (id, last_review, mehr) => aufgabe(id, { zustand: { last_review }, ...mehr });
  const vorhin = JETZT - 86400000, dort = JETZT - 5000, hier = JETZT - 9000;
  /* a ging hier daneben und kommt wieder, b liegt aufgedeckt da, c war vor der Runde schon dran. */
  const s = JSON.parse(JSON.stringify(schnapp({ stelle: 1, phase: "aufgedeckt", ergebnisse: [{ schluessel: "a:td", note: 1, zeit: hier }],
    sitzung: { ...sitzung, wv: null, aufgaben: [mit("a", vorhin), mit("b", vorhin), mit("c", JETZT - 60000), mit("a", vorhin, { wiederholung: 1 })] } })));
  const zustaende = { "a:td": { last_review: hier }, "b:td": { last_review: dort }, "c:td": { last_review: JETZT - 60000 } };
  const neu = rundeWiederherstellen(s, { karten, zustaende, stapelVon });
  assert.deepEqual([neu.aufgaben.slice(neu.stelle).map((a) => a.schluessel), neu.aktuelleFehlt], [["c:td", "a:td"], true]);
  assert.equal(offeneKarte(s, zustaende), null);
  /* Wieder gespeichert, ohne dass etwas geschah: dieselben Angaben, also kein neuer Stand für das andere Gerät. */
  const nochmal = rundeSchnappschuss({ ...s, sitzung: neu });
  assert.deepEqual(nochmal.aufgaben, [s.aufgaben[0], s.aufgaben[2], s.aufgaben[3]]);
  /* Ein Schnappschuss von einer älteren Fassung kennt das nicht und gilt wie bisher. */
  const alt = { ...s, aufgaben: s.aufgaben.map(({ l, ...t }) => t) };
  assert.equal(rundeWiederherstellen(alt, { karten, zustaende, stapelVon }).aufgaben.length, 4);
});

test("am nächsten Tag: offen, aber neuer Plan; zuerst die offene Karte", () => {
  const s = schnapp(), morgen = JETZT + 14 * 3600000;
  assert.equal(rundeGilt(s, { zeit: morgen }), false);
  assert.ok(rundeOffen(s, { zeit: morgen }));
  assert.equal(rundeOffen(s, { zeit: JETZT + 40 * 86400000 }), false, "nach 30 Lerntagen vorbei");
  assert.deepEqual(offeneKarte(s, {}), { schluessel: "c:td", eingabe: "halb getippt" });
  assert.equal(offeneKarte(s, { "c:td": { last_review: JETZT + 1 } }), null, "am anderen Gerät beantwortet");
  assert.equal(offeneKarte(schnapp({ phase: "aufgedeckt" }), {}).eingabe, "", "die Lösung war zu sehen: von vorn");
});

test("Brücke und Kernpunkte überstehen das Neuladen (1.12.2026)", () => {
  const karte = { id: "k1", setId: "s1" };
  const stapel = { id: "s1", subjectId: "f1" };
  const sitzung = { aufgaben: [{ karte, stapel, richtung: "td", schluessel: "k1:td", vorgezogen: true }] };
  const s = rundeSchnappschuss({ id: "r", basis: "b", weg: "/abrufen/alle/bruecke/k1%3Atd", titel: "t", sitzung, haken: [0, 2] });
  assert.deepEqual(s.haken, [0, 2]);
  const zurueck = rundeWiederherstellen(JSON.parse(JSON.stringify(s)),
    { karten: [karte], zustaende: {}, stapelVon: () => stapel });
  assert.equal(zurueck.aufgaben[0].vorgezogen, true, "noch nicht Fälliges bleibt Übung");
});

import { rundenEinfuegen, rundenOhne, rundeAusListe, RUNDEN_HOECHSTENS } from "../src/core/runde.js";
import { tagesSchluessel } from "../src/core/util.js";

test("Mehrere Runden: eine neue 5er-Runde verdrängt die große nicht", () => {
  const zeit = Date.now();
  const runde = (id, n, basis = "|alle|") => ({
    fassung: 1, id, lerntag: tagesSchluessel(zeit), zeit, basis, stelle: 0,
    aufgaben: Array.from({ length: n }, (_, i) => ({ s: "k" + i + ":td" })),
  });
  let liste = rundenEinfuegen([], runde("gross", 95));
  liste = rundenEinfuegen(liste, runde("klein", 5));
  assert.equal(rundeAusListe(liste, { zeit }).id, "klein");
  liste = rundenOhne(liste, "klein");              // fertig
  assert.equal(rundeAusListe(liste, { zeit }).id, "gross");
  assert.equal(rundeAusListe(liste, { basis: "x", zeit }), null);
  for (let i = 0; i < RUNDEN_HOECHSTENS + 5; i++) liste = rundenEinfuegen(liste, runde("r" + i, 3));
  assert.equal(liste.length, RUNDEN_HOECHSTENS);
  liste = rundenEinfuegen(liste, { ...runde("r3", 3), stelle: 2 });
  assert.equal(liste[0].id, "r3");
  assert.equal(liste.filter((s) => s.id === "r3").length, 1);
});

test("Rest der Runde: eine wiederkommende Karte zählt nur einmal", async () => {
  const { rundeRest } = await import("../src/core/runde.js");
  assert.deepEqual(rundeRest(schnapp()), { offen: 2, gesamt: 3 });
  assert.deepEqual(rundeRest(schnapp({ stelle: 0 })), { offen: 3, gesamt: 3 });
});

test("die Leiste „Fortsetzen“ zählt Geschafftes wie der Balken", async () => {
  const { rundeFortschritt } = await import("../src/core/runde.js");
  const auf = (s) => ({ s });
  /* „Schwer“ (2): sitzt, kommt aber wieder. */
  const s = { aufgaben: [auf("a"), auf("b"), auf("c"), auf("a")], stelle: 1, ergebnisse: [{ schluessel: "a", note: 2 }] };
  assert.deepEqual(rundeFortschritt(s), { geschafft: 1, noch: 3 });
  /* „Nochmal“ ist noch nicht geschafft; dieselbe Karte zählt nur einmal. */
  const t = { aufgaben: [auf("a"), auf("b"), auf("a")], stelle: 2, ergebnisse: [{ schluessel: "a", note: 1 }, { schluessel: "b", note: 3 }] };
  assert.deepEqual(rundeFortschritt(t), { geschafft: 1, noch: 1 });
});

test("die Runde heißt nach dem, was man gestartet hat", async () => {
  const { rundenName, rundenOrt } = await import("../src/core/runde.js");
  const bestand = { faecher: [{ id: "de", name: "Deutsch" }, { id: "m", name: "Mathe" }],
    stapel: [{ id: "s1", title: "Schwarze Romantik" }], ordner: [{ id: "o1", name: "KA Nr. 1" }] };
  const name = (wahl, titel = "Deutsch") => rundenName({ weg: rundenOrt(wahl).weg, titel }, bestand);
  assert.equal(name({ fachId: "de", stapelAuswahl: ["s1"] }), "Schwarze Romantik");
  assert.equal(name({ fachId: "de", stapelAuswahl: ["s1"], ganz: true }), "Schwarze Romantik");
  assert.equal(name({ fachId: "de", ordnerAuswahl: ["o1"] }), "KA Nr. 1");
  assert.equal(name({ fachId: "de" }), "Deutsch");
  assert.equal(name({}, "Abrufen — alle Fächer"), "Alle Fächer");
  assert.equal(name({ faecherIds: ["de", "m"] }), "Deutsch, Mathe");
  assert.equal(name({ fachId: "de", stapelAuswahl: ["s1", "s2"] }), "2 Stapel");
  assert.equal(name({ bruecke: ["k:td"] }, "Fehler von gestern"), "Fehler von gestern");
  assert.equal(name({ fachId: "de", stapelAuswahl: ["weg"] }), "Deutsch", "Gelöschtes: der Titel der Runde");
});

test("beendetSatz: Heißt die nachrückende Runde gleich, wird sie unterschieden", async () => {
  const { beendetSatz } = await import("../src/core/runde.js");
  assert.equal(beendetSatz("Alle Fächer", "Deutsch", 4), "„Alle Fächer“ beendet. Jetzt unten: „Deutsch“");
  assert.equal(beendetSatz("Alle Fächer", "Alle Fächer", 4), "„Alle Fächer“ beendet. Jetzt unten: die ältere Runde, noch 4");
});
