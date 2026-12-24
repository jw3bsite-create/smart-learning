/*
 * Formeln: Zerlegen, Brüche, Hoch- und Tiefstellung, Klartext.
 *
 * Der wichtigste Fall ist der unscheinbare: gewöhnlicher Text ohne Formel
 * muss genau so bleiben, wie er war. Tausende Karten haben kein einziges
 * Dollarzeichen, und die dürfen durch diese Änderung nicht anders aussehen.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  teile, hatFormel, hoch, tief, alsKlartext, alsSprache, hochAlsPotenz, formelStellen, ersetzeFormel,
} from "../src/core/formel.js";
import { normalisiere, normalisiereFormel, pruefe } from "../src/core/text.js";

test("Text ohne Formel bleibt ein einziges Stück", () => {
  assert.deepEqual(teile("Kategorischer Imperativ"), [{ formel: false, inhalt: "Kategorischer Imperativ" }]);
  assert.deepEqual(teile(""), []);
  assert.equal(hatFormel("x² + 1"), false);
});

test("Formeln zwischen Dollarzeichen werden erkannt", () => {
  assert.deepEqual(teile("f(x) = $\\frac{1}{x}$ für x ≠ 0"), [
    { formel: false, inhalt: "f(x) = " },
    { formel: true, inhalt: "\\frac{1}{x}" },
    { formel: false, inhalt: " für x ≠ 0" },
  ]);
});

/* „Kostet 5 $" soll kein halber Formelsatz werden. */
test("ein einzelnes Dollarzeichen bleibt Text, \\$ ist ein echtes", () => {
  assert.deepEqual(teile("Kostet 5 $"), [{ formel: false, inhalt: "Kostet 5 $" }]);
  assert.deepEqual(teile("von \\$3 auf \\$5"), [{ formel: false, inhalt: "von $3 auf $5" }]);
  assert.equal(hatFormel("$$"), false, "leere Formel ist keine");
});

test("Hochzahlen: beliebige Ziffern und Vorzeichen", () => {
  assert.deepEqual(hoch("12"), { text: "¹²", fehlt: [] });
  assert.deepEqual(hoch("-3"), { text: "⁻³", fehlt: [] });
  assert.deepEqual(hoch("n+1"), { text: "ⁿ⁺¹", fehlt: [] });
  assert.deepEqual(hoch("2x"), { text: "²ˣ", fehlt: [] });
});

test("was sich nicht hochstellen lässt, bleibt stehen und wird genannt", () => {
  const e = hoch("2q");
  assert.equal(e.text, "²q");
  assert.deepEqual(e.fehlt, ["q"]);
  assert.deepEqual(hoch("A").fehlt, ["A"], "Großbuchstaben gibt es hochgestellt nicht");
});

test("Tiefstellung für Indizes", () => {
  assert.deepEqual(tief("12"), { text: "₁₂", fehlt: [] });
  assert.deepEqual(tief("n-1"), { text: "ₙ₋₁", fehlt: [] });
});

test("Klartext für Vergleich und Vorlesen", () => {
  assert.equal(alsKlartext("$\\frac{1}{2}$"), "1/2");
  assert.equal(alsKlartext("$\\frac{x+1}{2}$"), "(x+1)/2");
  assert.equal(alsKlartext("f(x) = $\\frac{1}{x^{2}}$"), "f(x) = 1/x²");
  assert.equal(alsKlartext("$\\frac{\\frac{1}{2}}{3}$"), "(1/2)/3", "verschachtelt");
  assert.equal(alsKlartext("ohne Formel"), "ohne Formel");
  assert.equal(alsSprache("$\\frac{1}{2}$"), "1 durch 2");
  assert.match(alsSprache("x²"), /x hoch 2/);
});

test("hochgestellte Ziffern werden beim Vergleich zu ^", () => {
  assert.equal(hochAlsPotenz("x²+y¹²"), "x^2+y^12");
});

/* Wer bei einer Karte mit Bruch „1/2" tippt, hat richtig geantwortet. */
test("getippte Antworten treffen die Formel", () => {
  assert.equal(pruefe("1/2", "$\\frac{1}{2}$").status, "richtig");
  assert.equal(normalisiereFormel("x^2"), normalisiereFormel("x²"), "Hochzahl getippt oder als Zeichen");
  assert.equal(normalisiereFormel("(x+1)/2"), normalisiereFormel("$\\frac{x+1}{2}$"));
  assert.equal(normalisiere("Haus"), normalisiere("Haus"), "gewöhnlicher Text unverändert");
});

/* ------------------------------ Abgesetzt ------------------------------ */

const formeln = (t) => teile(t).filter((s) => s.formel);
const rest = (t) => teile(t).filter((s) => !s.formel).map((s) => s.inhalt).join("");

test("$$ … $$ ist eine abgesetzte Formel, ohne dass ein Dollarzeichen stehen bleibt", () => {
  assert.deepEqual(teile("$$x^2$$"), [{ formel: true, inhalt: "x^2", block: true }]);
  const lang = "Es gilt\n$$\n\\frac{a}{b}\n$$\nfür alle $b \\neq 0$ und $$c$$.";
  assert.deepEqual(formeln(lang).map((s) => [s.inhalt, !!s.block]), [["\\frac{a}{b}", true], ["b \\neq 0", false], ["c", true]]);
  assert.doesNotMatch(rest(lang), /\$/);
  assert.deepEqual(formeln("$a$$b$").map((s) => s.inhalt), ["a", "b"], "zwei Formeln direkt hintereinander");
});

test("Geldbeträge und offene $$ bleiben, wie sie sind", () => {
  assert.deepEqual(teile("Das kostet 5 $"), [{ formel: false, inhalt: "Das kostet 5 $" }]);
  assert.deepEqual(teile("Das kostet 5 $ und 7 $").map((s) => s.inhalt), ["Das kostet 5 ", " und 7 "]);
  assert.deepEqual(teile("Preisstufe $$ bis $"), [{ formel: false, inhalt: "Preisstufe $$ bis $" }]);
  assert.deepEqual(teile("$$$$"), [{ formel: false, inhalt: "$$$$" }]);
});

test("Klartext, Vorlesen und Editor kennen die abgesetzte Formel", () => {
  assert.equal(alsKlartext("Kurz: $$\n\\frac{1}{2}\n$$"), "Kurz: 1/2");
  assert.equal(alsKlartext("Es gilt$$a$$immer"), "Es gilt a immer");
  assert.equal(alsSprache("$$\\frac{1}{2}$$"), "1 durch 2");
  assert.equal(pruefe("1/2", "$$\\frac{1}{2}$$").status, "richtig");
  const t = "A $x$ B $$\ny\n$$ C";
  const [, zwei] = formelStellen(t);
  assert.deepEqual([zwei.inhalt, zwei.block], ["y", true]);
  assert.equal(ersetzeFormel(t, zwei, "z"), "A $x$ B $$z$$ C");
  assert.equal(ersetzeFormel(t, zwei, ""), "A $x$ B  C");
});
