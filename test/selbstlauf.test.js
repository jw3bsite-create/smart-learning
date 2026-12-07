import { test } from "node:test";
import assert from "node:assert/strict";
import { zeitenFuer, textGewicht, WERTE } from "../src/core/selbstlauf.js";

test("selbstlauf: längere Rückseite, mehr Zeit — mit Ober- und Untergrenze", () => {
  const kurz = zeitenFuer("Hund");
  const mittel = zeitenFuer("Der Hund bellt laut im Garten hinter dem Haus");
  const lang = zeitenFuer("wort ".repeat(200));
  assert.ok(kurz.denkzeit < mittel.denkzeit && mittel.denkzeit < lang.denkzeit);
  assert.ok(kurz.lesezeit < mittel.lesezeit && mittel.lesezeit <= lang.lesezeit);
  assert.ok(kurz.denkzeit >= WERTE.DENK_MIN);
  assert.equal(lang.denkzeit, WERTE.DENK_MAX);
  assert.equal(lang.lesezeit, WERTE.LESE_MAX);
  assert.deepEqual(zeitenFuer(""), zeitenFuer(null));
});

test("selbstlauf: Tempo verkürzt oder verlängert, zügig unterschreitet das Minimum", () => {
  const t = "Mitochondrien sind die Kraftwerke der Zelle";
  const r = zeitenFuer(t, "ruhig"), n = zeitenFuer(t, "normal"), z = zeitenFuer(t, "zuegig");
  assert.ok(r.denkzeit > n.denkzeit && n.denkzeit > z.denkzeit);
  assert.ok(zeitenFuer("a", "zuegig").denkzeit < WERTE.DENK_MIN);
  assert.deepEqual(zeitenFuer(t, "unbekannt"), n);
});

test("selbstlauf: lange Wörter zählen mehr, Formeln als Klartext, Zeichen nicht", () => {
  assert.equal(textGewicht("Hund"), 1);
  assert.ok(textGewicht("Desoxyribonukleinsäure") >= 3);
  assert.equal(textGewicht("• eins\n• zwei"), 2);
  assert.ok(textGewicht("$\\frac{1}{2}$") >= 1);
  assert.equal(textGewicht("— … !"), 0);
});
