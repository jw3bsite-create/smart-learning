/*
 * Lückentexte beim Einlesen (9.12.2026, Nutzer: „Beim Einlesen von Stapeln
 * kommen oft diese Klammern {}“). Eine Vorderseite mit {{…}} ist ein
 * Lückentext, auch wenn die Quelle es nicht dazuschreibt — auf jedem Weg:
 * Stapeldatei, Tabelle, alles über kartenAnlegenViele, und Karten, die
 * schon so drin sind (Umstellung 3).
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";
import * as db from "../src/core/db.js";
import { erzeugeBestand } from "../src/core/bestand.js";
import { artBeimEinlesen, nurLueckenLoesungen, richtungenFuer } from "../src/core/model.js";
import { stapeldateiLesen } from "../src/core/stapeldatei.js";
import { MIGRATIONEN } from "../src/core/migrationen.js";

const SATZ = "Die leichtere {{Ansprache}} der Zielgruppe in Bild, Sprache und Medium heißt {{Zielgruppenadäquanz}}.";

test("die Art: Lücken machen einen Lückentext, andere Arten bleiben", () => {
  assert.equal(artBeimEinlesen(undefined, SATZ), "cloze");
  assert.equal(artBeimEinlesen("frei", SATZ), "cloze");
  assert.equal(artBeimEinlesen("", "ohne Lücke"), "frei");
  assert.equal(artBeimEinlesen("mehrschritt", "Rechne {{x}}"), "mehrschritt");
  assert.equal(artBeimEinlesen("aufgabe", "Nenne {{x}}"), "aufgabe");
  assert.equal(artBeimEinlesen(undefined, "leere {{}} Klammern"), "frei", "leere Klammern sind keine Lücke");
});

test("eine Rückseite, die nur die Lösungen wiederholt, ist überflüssig", () => {
  assert.equal(nurLueckenLoesungen(SATZ, "Ansprache, Zielgruppenadäquanz"), true);
  assert.equal(nurLueckenLoesungen(SATZ, "zielgruppenadäquanz"), true);
  assert.equal(nurLueckenLoesungen(SATZ, "Ansprache · Zielgruppenadäquanz"), true);
  assert.equal(nurLueckenLoesungen(SATZ, "Begriff aus dem Marketing"), false);
  assert.equal(nurLueckenLoesungen(SATZ, ""), false);
  assert.equal(nurLueckenLoesungen("ohne", "ohne"), false);
});

test("Stapeldatei ohne art, mit und ohne Rückseite: Lückentext", () => {
  const lies = (karte) => stapeldateiLesen(JSON.stringify({ karten: [karte] }));
  const ohne = lies({ vorderseite: SATZ });
  assert.deepEqual(ohne.fehler, [], "vorher: „hat keine Rückseite“");
  assert.equal(ohne.stapel.karten[0].art, "cloze");
  const loesung = lies({ vorderseite: SATZ, rueckseite: "Ansprache, Zielgruppenadäquanz" }).stapel.karten[0];
  assert.equal(loesung.art, "cloze");
  assert.equal(loesung.definition, "", "die wiederholten Lösungen fallen weg");
  const zusatz = lies({ vorderseite: SATZ, rueckseite: "Begriff aus dem Marketing" }).stapel.karten[0];
  assert.equal(zusatz.definition, "Begriff aus dem Marketing", "eine echte Erläuterung bleibt");
});

test("Tabelle mit Antwortspalte: Lückentext", () => {
  const { stapel } = stapeldateiLesen("Frage;Antwort\n" + SATZ + ";Ansprache, Zielgruppenadäquanz\nHaus;house\n");
  assert.deepEqual(stapel.karten.map((k) => k.art), ["cloze", "frei"]);
  assert.equal(stapel.karten[0].definition, "");
});

test("jeder Einleseweg: kartenAnlegenViele macht aus {{…}} einen Lückentext", async () => {
  await db._zuruecksetzen();
  globalThis.indexedDB = new IDBFactory();
  const b = erzeugeBestand({ jetzt: () => Date.now() });
  await b.aktionen.laden();
  const s = await b.aktionen.stapelAnlegen("Marketing");
  const [luecke, normal] = await b.aktionen.kartenAnlegenViele(s.id, [
    { term: SATZ, definition: "Ansprache, Zielgruppenadäquanz" },
    { term: "Haus", definition: "house" },
  ]);
  assert.equal(luecke.art, "cloze");
  assert.equal(luecke.definition, "");
  assert.deepEqual(richtungenFuer(luecke, s), ["c1", "c2"], "jede Lücke eine Abfrage");
  assert.equal(normal.art, undefined);
  await db._zuruecksetzen();
});

test("Umstellung 3: was schon so eingelesen ist, wird Lückentext", () => {
  const m = MIGRATIONEN.find((x) => x.nummer === 3);
  const karten = [
    { id: "a", term: SATZ, definition: "Ansprache, Zielgruppenadäquanz", updatedAt: 1 },
    { id: "b", art: "frei", term: "Ein {{Wort}}", definition: "Erläuterung", updatedAt: 1 },
    { id: "c", art: "cloze", term: "Schon {{richtig}}", updatedAt: 1 },
    { id: "d", term: "Haus", definition: "house", updatedAt: 1 },
    { id: "e", term: "Gelöscht {{x}}", deleted: true, updatedAt: 1 },
    { id: "f", art: "mehrschritt", term: "Weg {{x}}", schritte: [{ antwort: "1" }], updatedAt: 1 },
  ];
  const { schreiben } = m.anwenden({ cards: karten }, 99);
  assert.deepEqual(schreiben.cards.map((k) => [k.id, k.art, k.definition, k.updatedAt]),
    [["a", "cloze", "", 99], ["b", "cloze", "Erläuterung", 99]]);
});
