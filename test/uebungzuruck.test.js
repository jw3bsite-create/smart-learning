/*
 * Eine Übungsantwort zurücknehmen (Karteikarten, 8.12.2026): Die Antwort
 * geht mit Löschvermerk hinaus, der Übungsstand kehrt zurück, Termine
 * bleiben unberührt.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { stummeDb } from "../src/core/papierkorb.js";
import { erzeugeBestand, STANDARD_EINSTELLUNGEN } from "../src/core/bestand.js";
import { nichtGewusst } from "../src/core/wiedervorlage.js";

function bestand() {
  const geschrieben = [];
  const db = { ...stummeDb, schreibeMehrere: async (teile) => { geschrieben.push(teile); } };
  const anfang = {
    ordner: [], stapel: [{ id: "s1", title: "S", subjectId: "f1" }],
    karten: [{ id: "k1", setId: "s1", term: "a", definition: "A" }],
    staende: {}, sitzungen: [], einstellungen: STANDARD_EINSTELLUNGEN,
    faecher: [{ id: "f1", name: "Latein" }], zustaende: {}, reviews: [], entwuerfe: [],
    erklaerungen: [], pruefungen: [], notenfaecher: [],
  };
  return { ...erzeugeBestand({ db, anfang }), geschrieben };
}

test("Übungsantwort zurücknehmen: Antwort weg (mit Vermerk), Stand wie vorher", async () => {
  const { lesen, aktionen, geschrieben } = bestand();
  const karte = lesen().karten[0];
  const erste = await aktionen.antwortVerbuchen(karte, "td", 2, { modus: "karten" });
  assert.equal(erste.vorher, null);                       // vorher gab es keinen Stand
  const standNachErster = lesen().staende.k1;
  const zweite = await aktionen.antwortVerbuchen(karte, "td", 0, { modus: "karten" });
  assert.deepEqual(zweite.vorher, standNachErster);
  assert.equal(lesen().reviews.length, 2);

  await aktionen.antwortZuruecknehmen(zweite);
  assert.equal(lesen().reviews.length, 1);
  assert.equal(lesen().reviews[0].id, erste.review.id);
  assert.equal(lesen().staende.k1.box ?? null, standNachErster.box ?? null);
  const letzter = geschrieben.at(-1);
  assert.equal(letzter.reviews[0].deleted, true);         // andere Geräte verwerfen sie auch
  assert.deepEqual(lesen().zustaende, {});                // Termine nie berührt

  await aktionen.antwortZuruecknehmen(erste);             // auch die erste: wieder ganz neu
  assert.equal(lesen().reviews.length, 0);
  assert.ok(lesen().staende.k1);
});

test("nichtGewusst: Karten, deren letzte Antwort falsch war, in der Reihenfolge ihres ersten Auftretens", () => {
  const verlauf = [
    { id: "a", richtig: false }, { id: "b", richtig: true }, { id: "c", richtig: false },
    { id: "a", richtig: true }, { id: "d", richtig: false }, { id: "c", richtig: false },
  ];
  assert.deepEqual(nichtGewusst(verlauf), ["c", "d"]);
  assert.deepEqual(nichtGewusst([]), []);
});
