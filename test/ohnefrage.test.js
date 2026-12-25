/* Wann einer Vorderseite die Frage fehlt (core/ohnefrage.js). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { ohneFrage } from "../src/core/ohnefrage.js";

const ANTWORT = "Diffusion von Wasser durch eine halbdurchlässige Membran";
const karte = (term, definition = ANTWORT, mehr = {}) => ({ term, definition, ...mehr });

test("Ein bis zwei Wörter ohne Frage werden gemeldet", () => {
  for (const vorn of ["Osmose", "Schwarze Romantik", "Kants Imperativ", " Zellatmung ", "Der Vormärz"]) assert.equal(ohneFrage(karte(vorn)), true, vorn);
  assert.equal(ohneFrage(karte("Osmose", "")), true, "auch ohne Antwort, etwa ein Entwurf aus einer Überschrift");
});

test("Fragen, Aufforderungen und Eindeutiges nicht", () => {
  for (const vorn of ["", "Osmose?", "Was passiert bei Osmose", "Nenne Beispiele", "Erkläre Osmose", "Erläutern Sie", "Berechne", "Definition Osmose",
    "Hauptstadt Australien", "Formel Kreisfläche", "Warum", "Osmose ist …", "Ziele:", "H2O", "1848", "a = b", "$E = mc^2$", "f(x) + 1"]) assert.equal(ohneFrage(karte(vorn)), false, vorn);
  assert.equal(ohneFrage(karte("Canberra", "Hauptstadt von Australien")), false, "eine kurze Antwort lässt kaum Zweifel");
});

test("Vokabeln, Lückentexte, Bilder und beidseitig Abgefragtes nicht", () => {
  const lang = karte("la maleta", "der Koffer, die Reisetasche, das Gepäck");
  assert.equal(ohneFrage(lang), true);
  assert.equal(ohneFrage(lang, { termLang: "es", defLang: "de" }), false);
  assert.equal(ohneFrage(lang, { title: "Vokabeln Lektion 3" }), false);
  assert.equal(ohneFrage(lang, { title: "Lektion 3" }, { name: "Spanisch" }), false);
  assert.equal(ohneFrage(lang, { richtungen: ["td", "dt"] }), false);
  assert.equal(ohneFrage(lang, { termLang: "de", defLang: "de", richtungen: ["td"], title: "Biologie" }, { name: "Biologie" }), true);
  assert.equal(ohneFrage(karte("Osmose", ANTWORT, { termImage: "b1" })), false);
  assert.equal(ohneFrage(karte("{{Osmose}}", ANTWORT, { art: "cloze" })), false);
  assert.equal(ohneFrage(karte("Kurvendiskussion", ANTWORT, { art: "mehrschritt" })), false);
});
