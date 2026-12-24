import { test } from "node:test";
import assert from "node:assert/strict";
import { mengenFuer, rundenStand, umfangVon, VORGABE_MENGE } from "../src/core/rundenwahl.js";
import { heuteAnstehend, dranText } from "../src/core/warteschlange.js";
import { fehlerVonGestern } from "../src/core/fehler.js";

test("eine Runde hat ohne Wahl fünf Karten", () => {
  assert.equal(umfangVon(VORGABE_MENGE), 5);
  assert.equal(umfangVon("frei"), 100000);
});

test("angeboten wird nur, was es noch gibt", () => {
  const namen = (n) => mengenFuer(n).map((m) => m.name);
  assert.deepEqual(namen(48), ["5", "10", "20", "Alle 48"]);
  assert.deepEqual(namen(10), ["5", "Alle 10"]);
  assert.equal(mengenFuer(3).length, 1);
  assert.deepEqual(mengenFuer(39, 6).map((m) => m.name), ["10", "20", "Alle 39"], "nichts, was schon beantwortet ist");
});

test("Fälliges und Neues heißen überall gleich, und „fällig“ ist nie die Summe", () => {
  assert.equal(dranText({ gesamt: 132, faellig: 58, neu: 74 }), "58 fällig, 74 neu");
  assert.equal(dranText({ gesamt: 58, faellig: 58, neu: 0 }), "58 fällig");
  assert.equal(dranText({ gesamt: 3, faellig: 0, neu: 3 }), "3 neu");
  assert.equal(dranText({ gesamt: 0, faellig: 0, neu: 0 }), "");
});

test("Die Rundenauswahl zählt, was die Runde dann bringt: gemeinsames Tageslimit und Tagesportion", () => {
  const faecher = ["m", "d"].map((id) => ({ id, name: id, neuProTag: 10, zielRetention: 0.9 }));
  const stapel = faecher.map((f) => ({ id: "s" + f.id, subjectId: f.id }));
  const karten = faecher.flatMap((f) => Array.from({ length: 10 }, (_, i) => ({ id: f.id + i, setId: "s" + f.id, term: "x", definition: "y" })));
  const faellig = (k) => ({ due: 1000, stability: 5, reps: 3, state: 2, last_review: 900, eingefuehrt: 500 });
  const zustaende = { "m0:td": faellig(), "d0:td": faellig(), "d1:td": faellig() };
  const daten = { karten, zustaende, stapelVon: (id) => stapel.find((s) => s.id === id), faecherVon: () => faecher, neuGesamt: 6 };
  const offen = { ...heuteAnstehend(daten), heute: 9, rest: 0, portion: null };
  const alles = rundenStand({ ...daten, faecher, offen });
  assert.deepEqual([alles.zahl, alles.satz], [9, "3 fällig, 6 neu"]);
  assert.deepEqual(alles.jeFach.map((x) => [x.fach.id, x.offen]), [["m", 7], ["d", 8]]);
  const beide = rundenStand({ ...daten, faecher, offen, gewaehlt: ["m", "d"] });
  assert.deepEqual([beide.zahl, beide.satz], [9, "3 fällig, 6 neu"], "einzeln zusammengezählt wären es 15");
  assert.deepEqual(rundenStand({ ...daten, faecher, offen, gewaehlt: ["m"] }).satz, "1 fällig, 6 neu");
  /* Im Rückstand bringt „Alles“ nur die Tagesportion. */
  const stau = rundenStand({ ...daten, faecher, offen: { gesamt: 90, faellig: 90, neu: 0, heute: 40, rest: 50, portion: 40 } });
  assert.deepEqual([stau.zahl, stau.satz], [40, "90 fällig. Davon genügen heute 40. Neue Karten warten, bis der Rückstand kleiner ist."]);
  const geschafft = rundenStand({ ...daten, faecher, offen: { gesamt: 50, faellig: 50, neu: 0, heute: 0, rest: 50, portion: 40 } });
  assert.deepEqual([geschafft.zahl, geschafft.satz], [50, "50 fällig"], "nach der Portion steht wieder alles zur Wahl");
});

test("Fehler von gestern: alles Falsche des Vortags, heute schon Geübtes fällt heraus", () => {
  const zeit = new Date(2026, 11, 22, 12).getTime(), gestern = new Date(2026, 11, 21, 18).getTime(), vorgestern = gestern - 86400000;
  const karten = ["a", "b", "c", "d"].map((id) => ({ id, setId: "s" }));
  const r = (cardId, bewertung, z, mehr = {}) => ({ id: cardId + z, cardId, richtung: "td", bewertung, zeit: z, flag: "normal", modus: "abrufen", ...mehr });
  const liste = fehlerVonGestern([
    r("a", 1, gestern), r("a", 1, gestern + 60000),
    r("b", 1, gestern), r("b", 3, zeit - 60000, { flag: "practice", modus: "fragen" }),
    r("c", 1, vorgestern), r("d", 3, gestern), r("weg", 1, gestern),
  ], { zeit, karten });
  assert.deepEqual(liste.map((e) => e.cardId), ["a"]);
});
