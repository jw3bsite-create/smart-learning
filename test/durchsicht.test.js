/*
 * Griffe der Durchsicht (core/durchsicht.js) und Quizlet-PDFs über mehrere
 * Seiten (core/quizletdatei.js), 01.12.2026.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { halbleer, seitenTauschen, anVorigeHaengen, abHierVersetzen } from "../src/core/durchsicht.js";
import { paareAusZeilen } from "../src/core/quizletdatei.js";

const P = (term, definition) => ({ term, definition });

test("Seiten tauschen, halbleer erkennen", () => {
  const alt = [P("Haus", "house"), P("tree", "Baum")];
  const neu = seitenTauschen(alt, 1);
  assert.deepEqual(neu[1], P("Baum", "tree"));
  assert.deepEqual(alt[1], P("tree", "Baum"), "die alte Liste bleibt");
  assert.ok(halbleer(P("x", "")) && halbleer(P("", "y")));
  assert.ok(!halbleer(P("x", "y")) && !halbleer(P("", "")));
});

test("an die Karte darüber anhängen", () => {
  const r = anVorigeHaengen([P("Novalis", "Heinrich von"), P("Ofterdingen, die blaue Blume", ""), P("Kant", "KrV")], 1);
  assert.deepEqual(r, [P("Novalis", "Heinrich von Ofterdingen, die blaue Blume"), P("Kant", "KrV")]);
  assert.equal(anVorigeHaengen(r, 0), r);
});

test("ab hier eine Zeile weiter: verrutschtes abwechselndes Lesen", () => {
  // „die blaue Blume“ war eine zweite Zeile der Definition von Novalis
  const verrutscht = [P("Novalis", "Heinrich von Ofterdingen"), P("die blaue Blume", "Eichendorff"),
    P("Taugenichts", "Hoffmann"), P("Der Sandmann", "")];
  const r = abHierVersetzen(verrutscht, 1);
  assert.deepEqual(r, [P("Novalis", "Heinrich von Ofterdingen die blaue Blume"),
    P("Eichendorff", "Taugenichts"), P("Hoffmann", "Der Sandmann")]);
  // in der ersten Zeile: das erste Stück wird eine eigene Karte
  assert.deepEqual(abHierVersetzen([P("Überschrift", "a"), P("b", "")], 0), [P("Überschrift", ""), P("a", "b")]);
});

test("Telefon-PDF über zwei Seiten: die erste Karte der neuen Seite bleibt eine eigene", () => {
  const z = (seite, y, text) => ({ seite, y, h: 10, teile: [{ text, x: 20, ende: 200 }] });
  const zeilen = [
    z(1, 100, "Novalis"), z(1, 114, "Heinrich von Ofterdingen"),
    z(1, 150, "Eichendorff"), z(1, 164, "Taugenichts"),
    z(1, 200, "Hoffmann"),                                   // Begriff unten auf Seite 1 …
    z(2, 40, "Der Sandmann"),                                 // … Definition oben auf Seite 2
    z(2, 76, "Grimm"), z(2, 90, "Märchen"),
    z(3, 40, "Kleist"), z(3, 54, "Michael Kohlhaas"),        // neue Karte oben auf Seite 3
  ];
  const e = paareAusZeilen(zeilen);
  assert.equal(e.spalte, "bloecke");
  assert.deepEqual(e.paare.map((p) => p.term), ["Novalis", "Eichendorff", "Hoffmann", "Grimm", "Kleist"]);
  assert.equal(e.paare[2].definition, "Der Sandmann");
  assert.equal(e.paare[3].definition, "Märchen");
});
