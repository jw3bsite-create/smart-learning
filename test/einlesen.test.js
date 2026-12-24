import test from "node:test";
import assert from "node:assert/strict";
import { listeLesen, gelesenSatz, mitInhalt } from "../src/core/einlesen.js";
import { alleTauschen } from "../src/core/durchsicht.js";

test("Anchor errät das Trennzeichen, eine Wahl geht vor", () => {
  const text = "Haus: das, maison\nBaum: der, arbre";
  assert.equal(listeLesen(text).art, "komma");
  assert.deepEqual(listeLesen(text, { lesart: "doppelpunkt" }).paare[0], { term: "Haus", definition: "das, maison" });
  assert.deepEqual(listeLesen("a | b", { lesart: "eigen", eigen: "|" }).paare, [{ term: "a", definition: "b" }]);
  assert.equal(listeLesen("a=1;b=2", { lesart: "gleich", zeile: "semikolon" }).paare.length, 2);
});

test("Abwechselnde Zeilen, Anki und ein bloßer Link", () => {
  assert.deepEqual(listeLesen("la casa\ndas Haus", { lesart: "abwechselnd" }).paare, [{ term: "la casa", definition: "das Haus" }]);
  const anki = listeLesen("#separator:tab\n#html:true\nHaus\tmaison\tHinweis");
  assert.equal(anki.art, "anki");
  assert.equal(anki.paare[0].hint, "Hinweis");
  const link = listeLesen("https://quizlet.com/de/123/franzoesisch");
  assert.deepEqual([link.art, link.link, link.paare.length], ["link", "https://quizlet.com/de/123/franzoesisch", 0]);
  assert.equal(listeLesen("  ").art, "leer");
});

test("Der Satz dazu nennt, was fehlt", () => {
  const g = listeLesen("Haus\tmaison\nHaus\tmaison\nohne Antwort");
  assert.equal(gelesenSatz(g), "Zwischen Frage und Antwort steht ein Tabulator. 1 Zeile ohne Antwort fehlt hier. 1 doppelte Karte ist schon weg.");
});

test("Eine Zahl am Anfang bleibt, wenn sie keine Nummerierung ist", () => {
  assert.equal(listeLesen("1. Weltkrieg\t1914\n2. Weltkrieg\t1939\nMauerfall\t1989").paare[0].term, "1. Weltkrieg");
  assert.equal(listeLesen("1. Haus\tmaison\n2. Baum\tarbre\n3. Hund\tchien").paare[2].term, "Hund");
});

test("Leeres fällt weg, Seiten lassen sich alle tauschen", () => {
  assert.equal(mitInhalt([{ term: " ", definition: "" }, { term: "a", definition: "" }]).length, 1);
  assert.deepEqual(alleTauschen([{ term: "a", definition: "b" }]), [{ term: "b", definition: "a" }]);
});

test("Eine Formel über mehrere Zeilen zerschneidet keine Karte", () => {
  const text = "Mitternachtsformel\t$$\nx = \\frac{-b}{2a}\n$$\nPythagoras\t$$a^2 + b^2 = c^2$$";
  assert.deepEqual(listeLesen(text).paare, [
    { term: "Mitternachtsformel", definition: "$$x = \\frac{-b}{2a}$$" },
    { term: "Pythagoras", definition: "$$a^2 + b^2 = c^2$$" },
  ]);
  assert.equal(listeLesen("teuer\t$$\nbillig = gut\t$$").paare.length, 2, "zwei Preisstufen sind keine Formel");
});
