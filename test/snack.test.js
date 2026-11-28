import { test } from "node:test";
import assert from "node:assert/strict";
import { snackStand, snackEintrag, SNACK_GILT } from "../src/core/snack.js";

const heute = { jetzt: 1_000_000_000, lerntag: "2026-11-28" };

test("ohne Eintrag oder von gestern: von vorn", () => {
  assert.deepEqual(snackStand(null, "start", heute), { geschafft: 0, erledigt: [] });
  const gestern = snackEintrag(null, "start", { geschafft: 3, erledigt: ["a:td"] },
    { jetzt: 1, lerntag: "2026-11-27" });
  assert.deepEqual(snackStand(gestern, "start", heute), { geschafft: 0, erledigt: [] });
});

test("jede Kachel zählt für sich, Bewertetes gilt für alle", () => {
  let e = snackEintrag(null, "start", { geschafft: 2, erledigt: ["a:td"] }, heute);
  e = snackEintrag(e, "stapel:s1", { geschafft: 4, erledigt: ["b:td"] }, heute);
  assert.equal(snackStand(e, "start", heute).geschafft, 2);
  assert.equal(snackStand(e, "stapel:s1", heute).geschafft, 4);
  assert.equal(snackStand(e, "stapel:s2", heute).geschafft, 0);
  assert.deepEqual(snackStand(e, "start", heute).erledigt.sort(), ["a:td", "b:td"]);
});

test("der Zähler verfällt nach einer halben Stunde, das Bewertete nicht", () => {
  const e = snackEintrag(null, "start", { geschafft: 2, erledigt: ["a:td"] }, heute);
  const spaeter = { jetzt: heute.jetzt + SNACK_GILT + 1, lerntag: heute.lerntag };
  assert.deepEqual(snackStand(e, "start", spaeter), { geschafft: 0, erledigt: ["a:td"] });
});

test("der alte Eintrag ohne Bereiche gehört der Startseite", () => {
  const alt = { lerntag: heute.lerntag, zeit: heute.jetzt, geschafft: 3, erledigt: ["a:td"] };
  assert.equal(snackStand(alt, "start", heute).geschafft, 3);
  assert.equal(snackStand(alt, "stapel:s1", heute).geschafft, 0);
  const neu = snackEintrag(alt, "stapel:s1", { geschafft: 1, erledigt: [] }, heute);
  assert.equal(snackStand(neu, "start", heute).geschafft, 3);
  assert.deepEqual(neu.erledigt, ["a:td"]);
});
