import { test } from "node:test";
import assert from "node:assert/strict";
import { stapelImKorb, ordnerImKorb, probeAnfang, stummeDb, korbListe, mitgegangen } from "../src/core/papierkorb.js";
import { erzeugeBestand, STANDARD_EINSTELLUNGEN } from "../src/core/bestand.js";

const weg = (r, zeit) => ({ ...r, deleted: true, updatedAt: zeit });
const inhalt = {
  ordner: [weg({ id: "o1", name: "Alt", parentId: null }, 100), weg({ id: "o2", name: "Drin", parentId: "o1" }, 100)],
  stapel: [weg({ id: "s1", title: "Vokabeln", folderId: "o1", subjectId: "f1" }, 100),
    weg({ id: "s2", title: "Früher", folderId: "o1", subjectId: null }, 50)],
  karten: [weg({ id: "k2", setId: "s1", order: 2, term: "b", definition: "B" }, 100),
    weg({ id: "k1", setId: "s1", order: 1, term: "a", definition: "A" }, 100),
    weg({ id: "k0", setId: "s1", order: 0, term: "einzeln", definition: "x" }, 40)],
};

test("zum Stapel gehört, was mit ihm gelöscht wurde, in seiner Reihenfolge", () => {
  assert.deepEqual(stapelImKorb(inhalt, "s1").karten.map((k) => k.id), ["k1", "k2"]);
  assert.equal(stapelImKorb(inhalt, "gibtsnicht"), null);
});

test("zum Ordner gehört, was mit ihm ging", () => {
  const o = ordnerImKorb(inhalt, "o1");
  assert.deepEqual(o.unterordner.map((x) => x.id), ["o2"]);
  assert.deepEqual(o.stapel.map((x) => x.id), ["s1"]);
});

test("die Liste: jüngstes zuerst, Mitgegangenes nur bei seinem Stapel oder Ordner", () => {
  const TAG = 86400000, zeit = 100 * TAG, vor = (tage) => zeit - tage * TAG;
  const l = korbListe({
    ordner: [weg({ id: "o1", name: "Alte Klausur", parentId: null }, vor(54)), weg({ id: "o2", name: "Drin", parentId: "o1" }, vor(54))],
    stapel: [weg({ id: "s1", title: "Vokabeln", folderId: "o9", subjectId: "f1" }, vor(19)), weg({ id: "s2", title: "Im Ordner", folderId: "o2" }, vor(54)),
      weg({ id: "s3", title: "Abgelaufen" }, vor(61)), weg({ id: "s4", title: "Listen", geloescht: vor(2) }, vor(0))],
    karten: [weg({ id: "k1", setId: "s1", term: "a" }, vor(19)), weg({ id: "k2", setId: "s1", term: "b" }, vor(19)), weg({ id: "k3", setId: "s1", term: "früher" }, vor(30)),
      weg({ id: "k4", setId: "lebt", term: "Was ist Materie?" }, vor(38)), weg({ id: "k5", setId: "fort", term: "heimatlos" }, vor(3)), weg({ id: "k6", setId: "s4", term: "c" }, vor(2))],
  }, { zeit, woher: (id) => (id === "lebt" ? "Chemie" : null) });
  assert.deepEqual(l.map((z) => [z.name, z.was, z.tage]), [["Listen", "Stapel, eine Karte, noch 58 Tage", 58], ["Vokabeln", "Stapel, 2 Karten, noch 41 Tage", 41],
    ["Was ist Materie?", "Karte aus Chemie, noch 22 Tage", 22], ["Alte Klausur", "Ordner, ein Stapel, noch 6 Tage", 6]]);
});

test("mit einem Ordner geht alles darin, was im selben Zug gelöscht wurde", () => {
  const t = mitgegangen({ folders: inhalt.ordner, sets: inhalt.stapel, cards: inhalt.karten }, "ordner", "o1");
  assert.deepEqual([t.ordner, t.stapel, t.karten].map((l) => l.map((r) => r.id).sort()), [["o1", "o2"], ["s1"], ["k1", "k2"]]);
  assert.deepEqual(mitgegangen({ folders: [], sets: [], cards: [] }, "stapel", "x").karten, []);
});

test("der Probelauf rechnet, speichert aber nichts", async () => {
  const echt = {
    ordner: [], stapel: [], karten: [], staende: {}, sitzungen: [], einstellungen: STANDARD_EINSTELLUNGEN,
    faecher: [{ id: "f1", name: "Latein", neuProTag: 10 }], zustaende: {}, reviews: [], entwuerfe: [],
    erklaerungen: [], pruefungen: [], notenfaecher: [],
  };
  const korbStapel = stapelImKorb(inhalt, "s1");
  const anfang = probeAnfang(echt, korbStapel);
  assert.equal(anfang.stapel[0].deleted, false);
  assert.equal(anfang.stapel[0].folderId, null);

  let geschrieben = 0;
  const db = { ...stummeDb, schreibeMehrere: async () => { geschrieben += 1; } };
  const { lesen, aktionen } = erzeugeBestand({ db, anfang });
  assert.equal(lesen().bereit, true);
  const verbucht = await aktionen.abrufVerbuchen({
    karte: lesen().karten[0], stapel: lesen().stapel[0], bewertung: 3, antwortzeit: 5000,
    fach: lesen().faecher[0],
  });
  assert.ok(verbucht.zustand);
  assert.equal(lesen().reviews.length, 1);
  assert.ok(geschrieben > 0);                  // ging nur an die stumme Datenbank
  assert.equal(echt.reviews.length, 0);        // der echte Bestand ist unberührt
  assert.deepEqual(echt.zustaende, {});
  await aktionen.karteAendern("k1", { starred: true });
  assert.equal(inhalt.karten[1].starred, undefined);
});
