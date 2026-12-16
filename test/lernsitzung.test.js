/*
 * Lernen nach Quizlet-Art: erst erkennen, dann schreiben, dann gemeistert;
 * falsch heißt eine Stufe zurück; die Runde nimmt Begonnenes zuerst.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { frageArtFuer, rundeBauen, nachAntwort, fortschritt, NEU, BEKANNT, GEMEISTERT } from "../src/core/lernsitzung.js";

const karten = Array.from({ length: 10 }, (_, i) => ({ id: "k" + i }));
const alle = { auswahl: true, schreiben: true, wahrFalsch: false };

test("erst erkennen, dann schreiben", () => {
  assert.equal(frageArtFuer(NEU, alle), "auswahl");
  assert.equal(frageArtFuer(BEKANNT, alle), "schreiben");
  assert.equal(frageArtFuer(NEU, { schreiben: true }), "schreiben", "ohne Auswahl wird gleich geschrieben");
  assert.equal(frageArtFuer(BEKANNT, { auswahl: true }), "auswahl", "ohne Schreiben bleibt es bei der Auswahl");
  assert.equal(frageArtFuer(NEU, { auswahl: true, wahrFalsch: true }, () => 0.9), "wahrFalsch");
});

test("richtig: eine Stufe hinauf, falsch: eine hinunter, nie darüber hinaus", () => {
  let s = {};
  s = nachAntwort(s, "k0", true); assert.equal(s.k0, BEKANNT);
  s = nachAntwort(s, "k0", true); assert.equal(s.k0, GEMEISTERT);
  s = nachAntwort(s, "k0", true); assert.equal(s.k0, GEMEISTERT);
  s = nachAntwort(s, "k0", false); assert.equal(s.k0, BEKANNT);
  s = nachAntwort(s, "k1", false); assert.equal(s.k1, NEU);
});

test("die Runde: ein Drittel Begonnenes, dann Neues, Gemeistertes nie", () => {
  const stufen = { k3: BEKANNT, k5: GEMEISTERT, k7: BEKANNT };
  const r = rundeBauen(karten, stufen, { groesse: 6, arten: alle });
  // Die letzte bekannte Karte rückt ans Ende (leichteres Ende, 16.12.2026).
  assert.deepEqual(r.map((a) => a.karte.id), ["k3", "k0", "k1", "k2", "k4", "k7"]);
  assert.deepEqual(r.map((a) => a.art), ["schreiben", "auswahl", "auswahl", "auswahl", "auswahl", "schreiben"]);
});

test("„Nächste Runde“ bringt die nächsten Karten, nicht dieselben", () => {
  let stufen = {};
  const erste = rundeBauen(karten, stufen, { groesse: 4, arten: alle }).map((a) => a.karte.id);
  for (const id of erste) stufen = nachAntwort(stufen, id, true);
  const zweite = rundeBauen(karten, stufen, { groesse: 4, arten: alle, zuletzt: erste }).map((a) => a.karte.id);
  assert.deepEqual(zweite, ["k4", "k5", "k6", "k7"]);
  // Ist nichts anderes mehr übrig, kommen auch die von eben wieder.
  const klein = karten.slice(0, 3);
  let s2 = {};
  for (const k of klein) s2 = nachAntwort(s2, k.id, true);
  assert.equal(rundeBauen(klein, s2, { groesse: 4, arten: alle, zuletzt: ["k0", "k1", "k2"] }).length, 3);
});

test("fertig, wenn alles gemeistert ist", () => {
  const stufen = Object.fromEntries(karten.map((k) => [k.id, GEMEISTERT]));
  assert.deepEqual(fortschritt(karten, stufen), { neu: 0, bekannt: 0, gemeistert: 10, gesamt: 10, fertig: true });
  assert.equal(rundeBauen(karten, stufen).length, 0);
  assert.equal(fortschritt(karten, { k0: BEKANNT }).neu, 9);
});
