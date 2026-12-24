import { test } from "node:test";
import assert from "node:assert/strict";
import { karteikartenStand, weitermachenFeld } from "../src/core/weitermachen.js";

const speicher = (o) => (k) => (k in o ? JSON.stringify(o[k]) : null);
const stand = (stelle, n, lerntag = "2026-12-10") =>
  ({ stelle, lerntag, wv: { folge: Array.from({ length: n }, (_, i) => ({ id: "k" + i })) } });
const am = (s) => karteikartenStand(speicher({ "kk:karteikarten:s1": s }), "s1", "2026-12-10");

test("offener Stapel mit Stelle", () => {
  assert.deepEqual(am(stand(7, 20)), { stelle: 7, gesamt: 20, ids: Array.from({ length: 20 }, (_, i) => "k" + i), start: 7 });
});

test("nichts bei verfallenem, fertigem oder fehlendem Stand", () => {
  /* Seit dem 16.12.2026 gilt die Stelle länger als heute, seit dem 22.12.2026 ein Jahr. */
  assert.notEqual(am(stand(3, 20, "2026-12-09")), null);
  assert.equal(am(stand(3, 20, "2025-11-09")), null);
  assert.equal(am(stand(20, 20)), null);
  assert.equal(karteikartenStand(speicher({}), "s1", "2026-12-10"), null);
  assert.equal(karteikartenStand(() => "{kaputt", "s1", "2026-12-10"), null);
});

const k = (id, abschnitt) => ({ id, abschnitt });
const stapelKarten = [k("a", "s1"), k("b", "s1"), k("c", "s2"), k("d", "s2")];
const abschnitte = [{ id: "s1", titel: "Grundlagen" }, { id: "s2", titel: "Wahlen" }];

test("karteikartenStand: nur gültig und nicht durch", () => {
  const roh = { "kk:karteikarten:x": JSON.stringify({ lerntag: "T", stelle: 2,
    wv: { folge: [{ id: "a" }, { id: "b" }, { id: "a" }, { id: "c" }] } }) };
  const lesen = (s) => roh[s] ?? null;
  assert.deepEqual(karteikartenStand(lesen, "x", "T"), { stelle: 2, gesamt: 4, ids: ["a", "b", "c"], start: 0 });
  assert.equal(karteikartenStand(lesen, "x", "U"), null);
  assert.equal(karteikartenStand(lesen, "y", "T"), null);
});

test("weitermachenFeld: Karteikarten an ihrer Stelle, mit Abschnitt", () => {
  const f = weitermachenFeld({ eintrag: { setId: "x", modus: "karteikarten" },
    kk: { stelle: 3, gesamt: 4, ids: ["a", "b", "c"], start: 2 }, karten: stapelKarten, abschnitte });
  assert.equal(f.art, "karteikarten");
  assert.equal(f.karten[f.start].id, "c");
  assert.equal(f.abschnitt, "Wahlen");
});

test("weitermachenFeld: Karteikarten ohne Stand von heute → Stapel ab der letzten Karte", () => {
  const f = weitermachenFeld({ eintrag: { setId: "x", modus: "karteikarten", karteId: "b" },
    kk: null, karten: stapelKarten, abschnitte });
  assert.equal(f.art, "stapel");
  assert.equal(f.start, 1);
  assert.equal(f.abschnitt, "Grundlagen");
});

test("weitermachenFeld: Abrufen zeigt nur die Karte und den Weg zurück", () => {
  const f = weitermachenFeld({ eintrag: { setId: "x", modus: "abrufen", karteId: "d", weg: "/abrufen/f/stapel/x" },
    karten: stapelKarten, abschnitte });
  assert.equal(f.art, "abrufen");
  assert.equal(f.karte.id, "d");
  assert.equal(f.weg, "/abrufen/f/stapel/x");
  assert.equal(f.karten, undefined);   // keine Vorschau zum Umdrehen
});

test("weitermachenFeld: gelöschte letzte Karte → Stapel von vorn; leerer Stapel → nichts", () => {
  assert.equal(weitermachenFeld({ eintrag: { setId: "x", karteId: "weg" }, karten: stapelKarten }).start, 0);
  assert.equal(weitermachenFeld({ eintrag: { setId: "x" }, karten: [] }), null);
});

test("standGilt: ein Jahr, nicht aus der Zukunft", async () => {
  const { standGilt } = await import("../src/core/weitermachen.js");
  assert.equal(standGilt("2026-12-10", "2026-12-10"), true);
  assert.equal(standGilt("2026-12-01", "2026-12-16"), true);
  assert.equal(standGilt("2026-11-15", "2026-12-16"), true);
  assert.equal(standGilt("2026-11-15", "2026-12-16", 30), false);
  assert.equal(standGilt("2025-11-15", "2026-12-16"), false);
  assert.equal(standGilt("2026-12-17", "2026-12-16"), false);
  assert.equal(standGilt(null, "2026-12-16"), false);
});

test("weitermachenStelle: eine Stelle nur nach dem Blättern in den Karteikarten", async () => {
  const { weitermachenStelle } = await import("../src/core/weitermachen.js");
  const von = (mehr) => weitermachenStelle({ setId: "x", karten: stapelKarten, dran: { faellig: 12, neu: 7 }, abrufWeg: "/abrufen/f/stapel/x", ...mehr });
  const kk = { stelle: 2, gesamt: 4, ids: ["a", "b", "c", "d"], start: 2 };
  const geblaettert = von({ eintrag: { setId: "x", modus: "karteikarten" }, kk });
  assert.deepEqual([geblaettert.stelle, geblaettert.gesamt, geblaettert.weg], [2, 4, "/stapel/x/karten"]);
  /* Nur geöffnet, nur abgerufen oder unbekannte Karte: keine Stelle, sondern was wartet. */
  for (const mehr of [{ eintrag: null }, { eintrag: { setId: "x", karteId: "c" } },
    { eintrag: { setId: "x", modus: "abrufen", karteId: "weg", weg: "/abrufen/f/stapel/x/ganz" } },
    { eintrag: { setId: "x", modus: "karteikarten" }, kk: { ...kk, stelle: 0, start: 0 } }]) {
    const s = von(mehr);
    assert.equal(s.stelle, undefined);
    assert.equal(s.offen, "12 fällig, 7 neu");
    assert.equal(s.weg, "/abrufen/f/stapel/x");
    assert.equal(s.karte, null, "welche Frage kommt, steht noch nicht fest");
  }
  /* Mit offener Runde steht fest, was kommt: ihre Karte, nicht die zuletzt gesehene. */
  const mit = von({ eintrag: { setId: "x", karteId: "c" }, offeneKarte: "b:td" });
  assert.deepEqual([mit.karte.id, mit.richtung], ["b", "td"]);
  assert.equal(von({ eintrag: null, offeneKarte: "weg:td" }).karte, null);
  assert.equal(von({ dran: null, offeneKarte: "b:td" }).karte, null, "die Seite Stapel stellt keine Frage");
  assert.deepEqual([von({ dran: null }).offen, von({ dran: null }).weg], ["Heute nichts fällig", "/stapel/x"]);
  assert.equal(von({ abrufWeg: null, ruht: true }).offen, "Ruht im Abrufen");
  assert.equal(von({ abrufWeg: null }).offen, "4 Karten");
});
