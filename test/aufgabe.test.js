/*
 * Kartenart „Aufgabe“ (M9, core/aufgabe.js, 1.12.2026).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { erwartungshorizont, punkteVon, minutenVon, uhrText, istAufgabe } from "../src/core/aufgabe.js";
import { richtungenFuer } from "../src/core/model.js";
import { istUebbar } from "../src/core/kartenseiten.js";
import { stapeldateiLesen, alsStapeldatei } from "../src/core/stapeldatei.js";
import { modiFuer } from "../src/modes/modi.js";

const horizont = "Hinweise für die Korrektur\n• (3) nennt zwei Gegenargumente\n• (2 P) wägt ab\n• schließt mit eigenem Urteil";

test("Erwartungshorizont: Punkte in Klammern, sonst einer", () => {
  assert.deepEqual(erwartungshorizont(horizont), [
    { text: "nennt zwei Gegenargumente", punkte: 3 },
    { text: "wägt ab", punkte: 2 },
    { text: "schließt mit eigenem Urteil", punkte: 1 },
  ]);
  assert.deepEqual(punkteVon(erwartungshorizont(horizont), [0, 2]), { erreicht: 4, moeglich: 6, anteil: 4 / 6 });
});

test("Zeitvorgabe und Uhr", () => {
  assert.equal(minutenVon({ minuten: "45" }), 45);
  assert.equal(minutenVon({}), null);
  assert.equal(uhrText(125), "2:05");
  assert.equal(uhrText(-61), "−1:01");
});

test("Aufgaben kommen in kein Abrufen und keinen Übungsmodus", () => {
  const k = { art: "aufgabe", term: "Erörtern Sie …", definition: horizont };
  assert.ok(istAufgabe(k));
  assert.deepEqual(richtungenFuer(k, { richtungen: ["td", "dt"] }), []);
  assert.equal(istUebbar(k), false);
});

test("Stapeldatei trägt Operator und Minuten hin und zurück", () => {
  const datei = JSON.stringify({ format: "anchor-stapel", fassung: 1, titel: "Ethik", karten: [
    { art: "aufgabe", operator: "Erörtern Sie", minuten: 45, vorderseite: "Material …", rueckseite: horizont },
  ] });
  const r = stapeldateiLesen(datei);
  assert.deepEqual(r.fehler, []);
  const k = r.stapel.karten[0];
  assert.equal(k.operator, "Erörtern Sie");
  assert.equal(k.minuten, 45);
  const zurueck = JSON.parse(alsStapeldatei({ title: "Ethik" }, [k])).karten[0];
  assert.equal(zurueck.art, "aufgabe");
  assert.equal(zurueck.minuten, 45);
  assert.ok(stapeldateiLesen(JSON.stringify({ format: "anchor-stapel", fassung: 1, titel: "x",
    karten: [{ art: "aufgabe", vorderseite: "a" }] })).fehler[0].includes("Erwartungshorizont"));
});

test("Modi je Stapel: Thema nur mit Kernpunkten, Aufgaben nur mit Aufgaben", () => {
  const ids = (k) => modiFuer(k).map((m) => m.id);
  assert.ok(!ids([{ definition: "Paris" }]).includes("thema"));
  assert.ok(ids([{ definition: "x\n• Punkt" }]).includes("thema"));
  assert.ok(!ids([{ definition: "Paris" }]).includes("aufgaben"));
  assert.ok(ids([{ art: "aufgabe", definition: horizont }]).includes("aufgaben"));
  assert.ok(!ids([{ art: "aufgabe", definition: horizont }]).includes("thema"), "Erwartungshorizont ist kein Thema");
});
