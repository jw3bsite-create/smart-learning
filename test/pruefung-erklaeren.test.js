import test from "node:test";
import assert from "node:assert/strict";
import { abgabe, endeVon, kriterienAus, kriterienVon, phaseVon, restText } from "../src/core/pruefung.js";
import { fassungText, genugRunden, lageText, lageVon } from "../src/core/erklaeren.js";
import { mitFassung, neueErklaerung, neuePruefung } from "../src/core/model.js";

test("Prüfung: nach Ablauf zählt das Ende der Zeit, nicht das Wiederöffnen", () => {
  const p = { ...neuePruefung({ titel: "T", minuten: 90 }), begonnen: 1000 };
  assert.equal(phaseVon(p), "laeuft");
  assert.equal(endeVon(p), 1000 + 90 * 60000);
  assert.equal(abgabe(p, "x", 1000 + 5 * 60000).gebrauchteZeit, 5 * 60000);
  assert.equal(abgabe(p, "x", 1000 + 3000 * 60000).gebrauchteZeit, 90 * 60000);
  const ohne = { ...p, minuten: 0 };
  assert.equal(endeVon(ohne), 0);
  assert.equal(abgabe(ohne, "x", 1000 + 200 * 60000).gebrauchteZeit, 200 * 60000);
});

test("Prüfung: das eigene Urteil sticht das des Sprachmodells", () => {
  const p = { ...neuePruefung({ titel: "T", kriterien: ["A", "B", "C"] }), selbstpruefung: { 0: "ja" },
    ergebnis: [{ kriterium: "A", stand: "nein", stelle: "" }, { kriterium: "B", stand: "unklar", stelle: "dort" }] };
  assert.deepEqual(kriterienVon(p).map((k) => k.stand), ["ja", "unklar", "offen"]);
  assert.equal(kriterienVon(p)[1].stelle, "dort");
});

test("Prüfung: Restzeit und Kriterien aus Zeilen", () => {
  assert.equal(restText(90 * 60000), "1:30:00");
  assert.equal(restText(9 * 60000 + 5000), "9:05");
  assert.equal(restText(-5), "0:00");
  assert.deepEqual(kriterienAus("• Ableitung\n\n- Randwerte\n3 Punkte nennen"), ["Ableitung", "Randwerte", "3 Punkte nennen"]);
});

test("Erklären: nicht geprüft ist etwas anderes als nichts offen", () => {
  const leer = neueErklaerung({ thema: "Kettenregel" });
  assert.equal(lageVon(leer), "neu");
  const ohne = mitFassung(leer, "Zwei Wörter", null);
  assert.equal(lageText(ohne), "Nicht geprüft");
  assert.equal(fassungText(ohne.fassungen[0]), "2 Wörter, nicht geprüft");
  const offen = mitFassung(ohne, "Mehr dazu", [{ art: "luecke", stelle: "", frage: "Warum?" }]);
  assert.equal(lageText(offen), "1 offen");
  assert.equal(lageText(mitFassung(offen, "Alles", [])), "Nichts offen");
  assert.equal(genugRunden({ ...offen, runden: 5 }), true);
  assert.equal(genugRunden(offen), false);
});
