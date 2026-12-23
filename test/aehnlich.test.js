/* Ähnliche Stapel zum Vergleichen (core/aehnlich.js). */
import test from "node:test";
import assert from "node:assert/strict";
import { aehnlicheStapel } from "../src/core/aehnlich.js";
import { probebestand } from "../werkzeug/probe/bestand.js";

const TAG = 86400000;
function bestand(...stapel) {
  const karten = new Map();
  const liste = stapel.map(([id, title, tag, paare, mehr = {}]) => {
    karten.set(id, paare.map(([term, definition], i) => ({ id: id + i, setId: id, term, definition, order: i })));
    return { id, title, subjectId: "ggk", createdAt: tag * TAG, ...mehr };
  });
  return aehnlicheStapel(liste, karten);
}
const LOBBY = [["Was ist ein Lobbyverband?", "Er vertritt die Interessen seiner Mitglieder gegenüber der Politik."],
  ["Was spricht für Lobbyarbeit?", "Politiker bekommen Fachwissen, Gruppen eine Stimme."],
  ["Was spricht dagegen?", "Wer Geld hat, wird eher gehört."],
  ["Was regelt das Lobbyregister?", "Es legt offen, wer in wessen Auftrag auf den Bundestag einwirkt."]];
const NOCHMAL = [["Was versteht man unter einem Lobbyverband?", "Er vertritt gegenüber der Politik die Interessen seiner Mitglieder."],
  ["Welche Argumente sprechen für Lobbyarbeit?", "Politiker bekommen Fachwissen und Gruppen eine Stimme."],
  ["Was spricht dagegen?", "Wer Geld hat, wird eher gehört."], ["Was ist eine Drehtür?", "Der Wechsel zwischen Amt und Wirtschaft."]];
const WAHL = [["Was ist die Sperrklausel?", "Fünf Prozent der Zweitstimmen."], ["Was ist eine Koalition?", "Parteien schließen sich zusammen."],
  ["Was ist die Zweitstimme?", "Sie bestimmt die Sitze im Bundestag."], ["Was ist ein Überhangmandat?", "Mehr Direktmandate als Sitze nach Zweitstimmen."]];

test("zweimal dasselbe Blatt, anders formuliert: gefunden, der ältere links", () => {
  const [p, ...rest] = bestand(["neu", "Lobby in Berlin", 18, NOCHMAL], ["wahl", "Bundestagswahl", 1, WAHL], ["alt", "Lobbyismus", 13, LOBBY]);
  assert.equal(rest.length, 0, "die Wahl gleicht keinem, obwohl jede Frage mit „Was ist“ beginnt");
  assert.deepEqual([p.a.id, p.b.id], ["alt", "neu"]);
  assert.deepEqual(p.paare.map((x) => [x.a.id, x.b.id]), [["alt0", "neu0"], ["alt1", "neu1"], ["alt2", "neu2"]]);
  assert.deepEqual(p.paare.map((x) => [x.gleich, x.antwortGleich]), [[false, false], [false, false], [true, true]]);
  assert.deepEqual([p.nurA.map((k) => k.id), p.nurB.map((k) => k.id), p.anteil], [["alt3"], ["neu3"], 0.75]);
});

test("gleicher Name im selben Fach genügt, in verschiedenen Fächern nicht", () => {
  const zwei = (mehr) => bestand(["a", "Lobbyismus", 13, LOBBY], ["b", "Lobbyismus (2)", 18, WAHL, mehr]);
  assert.deepEqual(zwei().map((p) => [p.paare.length, p.nurA.length, p.nurB.length]), [[0, 4, 4]]);
  assert.deepEqual(zwei({ subjectId: "deutsch" }), []);
  assert.deepEqual(bestand(["a", "Lobbyismus", 13, LOBBY], ["b", "Lobbyismus", 18, []]), [], "ein leerer ist kein Doppel");
});

test("eine einzelne gemeinsame Karte macht zwei Stapel nicht ähnlich", () => {
  assert.deepEqual(bestand(["a", "Lobbyismus", 13, LOBBY], ["b", "Wahl", 18, [...WAHL, LOBBY[0]]]), []);
});

test("im erfundenen Bestand gleicht sich nichts, und auch viele Karten gehen flink", () => {
  const pruefe = (b) => {
    const nach = new Map(b.sets.map((s) => [s.id, []]));
    for (const k of b.cards) nach.get(k.setId).push(k);
    const von = performance.now(), paare = aehnlicheStapel(b.sets, nach);
    return { paare, ms: performance.now() - von };
  };
  const { paare, ms } = pruefe(probebestand({ gross: true }));
  assert.deepEqual(paare.map((p) => p.a.title + " / " + p.b.title), []);
  assert.ok(ms < 1500, "dauerte " + Math.round(ms) + " ms");
});
