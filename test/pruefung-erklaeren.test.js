import test from "node:test";
import assert from "node:assert/strict";
import { abgabe, endeVon, kriterienAus, kriterienVon, phaseVon, restText } from "../src/core/pruefung.js";
import { fassungText, genugRunden, lageText, lageVon } from "../src/core/erklaeren.js";
import { modellOrt, ohneModell } from "../src/core/modellort.js";
import { mitErgebnis, mitFassung, neueErklaerung, neuePruefung } from "../src/core/model.js";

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

test("Erklären: ohne Prüfung behalten verliert die offenen Fragen nicht und zählt nicht als Runde", () => {
  const luecke = { art: "luecke", stelle: "", frage: "Warum?" };
  const geprueft = mitFassung(neueErklaerung({ thema: "Kettenregel" }), "Erste", [luecke]);
  const ohne = mitFassung(geprueft, "Zweite", null);
  assert.deepEqual(ohne.offeneLuecken, [luecke]);
  assert.deepEqual([ohne.runden, ohne.fassungen.length, ohne.fassungen[1].lueckenZahl], [1, 2, null]);
  /* Dieselbe Fassung später doch geprüft: Sie steht danach einmal da, geprüft. */
  const danach = mitFassung(ohne, "Zweite", []);
  assert.deepEqual([danach.fassungen.length, danach.fassungen[1].lueckenZahl, danach.runden, lageVon(danach)], [2, 0, 2, "fertig"]);
  assert.equal(mitFassung(danach, "Zweite", null).fassungen[1].lueckenZahl, 0, "ein Urteil verschwindet nicht wieder");
});

test("Sprachmodell: Wo es nie antworten kann, wird nicht erst gefragt", () => {
  const lm = (adresse) => ({ angeschaltet: true, anbieter: "lmstudio", adresse });
  assert.equal(modellOrt(lm("http://localhost:1234/v1"), { telefon: false, sicher: true }), "fragen");
  assert.equal(modellOrt(lm("http://localhost:1234/v1"), { telefon: true, sicher: true }), "nie");
  assert.equal(modellOrt(lm("http://192.168.0.20:1234/v1"), { telefon: true, sicher: true }), "nie", "gemischter Inhalt");
  assert.equal(modellOrt(lm("http://192.168.0.20:1234/v1"), { telefon: true, sicher: false }), "fragen");
  assert.equal(modellOrt(lm("https://modell.beispiel.de/v1"), { telefon: true, sicher: true }), "fragen");
  assert.equal(ohneModell(lm("x"), "aus"), "");
  assert.match(ohneModell(lm("x"), "weg"), /läuft auf deinem PC und ist gerade nicht erreichbar/);
  assert.doesNotMatch(ohneModell({ anbieter: "openai" }, "weg"), /PC/);
});

test("Erklären: Ein spätes Ergebnis gehört zu seiner Fassung und verdrängt keine neuere", () => {
  const luecke = { art: "luecke", stelle: "", frage: "Warum?" };
  const beide = mitFassung(mitFassung(neueErklaerung({ thema: "T" }), "alt", null), "neu", null);
  const danach = mitErgebnis(beide, "alt", [luecke]);
  assert.deepEqual(danach.fassungen.map((f) => [f.text, f.lueckenZahl]), [["alt", 1], ["neu", null]]);
  assert.deepEqual([danach.offeneLuecken, danach.erledigt], [[luecke], false]);
  assert.equal(lageVon(mitErgebnis(beide, "alt", [])), "ungeprueft", "nichts offen gilt nur für die ältere");
  /* Die neuere ist schon geprüft: Ihre Rückmeldung bleibt. */
  const neuGeprueft = mitErgebnis(beide, "neu", []);
  assert.deepEqual([mitErgebnis(neuGeprueft, "alt", [luecke]).offeneLuecken, lageVon(mitErgebnis(neuGeprueft, "alt", [luecke]))], [[], "fertig"]);
  assert.equal(mitErgebnis(beide, "vom anderen Gerät ersetzt", [luecke]), beide);
});

test("Erklären: Geprüftes unverändert noch einmal geprüft gibt keine zweite Fassung", () => {
  const luecke = { art: "luecke", stelle: "", frage: "Warum?" };
  const einmal = mitErgebnis(mitFassung(neueErklaerung({ thema: "T" }), "Text", null), "Text", [luecke, luecke]);
  const zweimal = mitErgebnis(einmal, "Text", [luecke]);
  assert.deepEqual([zweimal.fassungen.length, zweimal.fassungen[0].lueckenZahl, zweimal.offeneLuecken.length, zweimal.runden], [1, 1, 1, 2]);
});
