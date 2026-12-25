/* Ähnliche Stapel zum Vergleichen (core/aehnlich.js). */
import test from "node:test";
import assert from "node:assert/strict";
import { aehnlichSuche, aehnlicheStapel, bestandsMarke, doppeltVorschlag, fundName, istDoppelt } from "../src/core/aehnlich.js";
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

/* ----------------------- Der Vorschlag: nur wirklich Doppeltes ----------------------- */

const fund = (...stapel) => bestand(...stapel).filter(istDoppelt).map((p) => [p.a.id, p.b.id]);
const ANDERS = [NOCHMAL[0], ["Was spricht für die Lobbyarbeit?", LOBBY[1][1]], NOCHMAL[2], ["Was steht im Lobbyregister?", LOBBY[3][1]]];

test("wirklich doppelt: dasselbe Blatt anders formuliert ja, Verwandtes und Auszüge nein", () => {
  assert.deepEqual(fund(["neu", "Lobby in Berlin", 18, ANDERS], ["wahl", "Wahl", 1, WAHL], ["alt", "Lobbyismus", 13, LOBBY]), [["alt", "neu"]]);
  assert.deepEqual(fund(["a", "Lobbyismus", 1, LOBBY], ["b", "Lobbyismus", 2, NOCHMAL]), [], "drei von vier sind verwandt, das zeigt nur die Seite");
  assert.deepEqual(fund(["a", "Lobbyismus", 1, LOBBY], ["b", "Lobbyismus (2)", 2, WAHL]), [], "der Name allein genügt nicht");
  assert.deepEqual(fund(["a", "Lobby", 1, LOBBY], ["b", "Alles", 2, [...LOBBY, ...WAHL]]), [], "ein Auszug aus einem größeren ist kein Doppel");
  const uebersetze = (worte) => worte.map((w) => ["Übersetze ins Spanische.", w]);
  assert.deepEqual(fund(["a", "Verben", 1, uebersetze(["laufen", "gehen", "essen"])], ["b", "Orte", 2, uebersetze(["Haus", "Schule", "Strand"])]), [], "gleiche Frage, andere Antwort");
});

test("in Stücken gesucht kommt dasselbe heraus", () => {
  const liste = [["a", LOBBY], ["b", ANDERS], ["c", WAHL]];
  const stapel = liste.map(([id], i) => ({ id, title: id, createdAt: i })), karten = new Map(liste.map(([id, k]) => [id, k.map(([term, definition], i) => ({ id: id + i, setId: id, term, definition }))]));
  const suche = aehnlichSuche(stapel, karten);
  let stuecke = 0, x = suche.next();
  while (!x.done) { stuecke += 1; x = suche.next(); }
  assert.ok(stuecke > 2);
  assert.deepEqual(x.value, aehnlicheStapel(stapel, karten));
});

test("ein Eintrag für alle Funde, Weggetipptes kommt nicht wieder", () => {
  const stapel = Array.from({ length: 26 }, (_, i) => ({ id: "s" + i, title: "Blatt " + i, subjectId: i < 22 ? "ggk" : "m" }));
  const fachVon = (id) => ({ name: id === "ggk" ? "GGK" : "Mathe" });
  const paar = (i) => ["s" + (2 * i), "s" + (2 * i + 1)], v = (funde, mehr) => doppeltVorschlag(funde, { stapel, fachVon, ...mehr });
  const zehn = Array.from({ length: 10 }, (_, i) => paar(i));
  assert.deepEqual([v(zehn).titel, v(zehn).weg, v(zehn).namen.length], ["Zehn Stapel in GGK gibt es zweimal", "/aehnlich", 10]);
  assert.deepEqual([v([paar(0)]).titel, v([paar(0)]).text, v([paar(0)]).weg], ["Einen Stapel gibt es zweimal", "„Blatt 0“ in GGK. Vergleich, welcher bleiben soll.", "/aehnlich/s0/s1"]);
  assert.equal(v([paar(0), paar(11)]).titel, "Zwei Stapel gibt es zweimal", "in zwei Fächern steht kein Fach dabei");
  assert.equal(v([["s0", "s1"], ["s1", "s2"], ["s0", "s2"]]).titel, "Einen Stapel gibt es mehrmals");
  assert.equal(v([paar(0)], { weg: [fundName("s1", "s0")] }), null, "in welcher Reihenfolge auch immer");
  assert.equal(v([paar(0), paar(1)], { weg: [fundName(...paar(0))] }).weg, "/aehnlich/s2/s3", "nur der neue Fund");
  assert.equal(v([paar(0)], { stapel: stapel.slice(1) }), null, "einer ist gelöscht");
  assert.equal(v([paar(0)], { stapel: [{ ...stapel[0], ruht: { seit: Date.now(), tage: 30 } }, ...stapel.slice(1)] }), null, "einer ruht");
  for (const kaputt of [null, undefined, "x", [1, null, ["s0"]]]) assert.equal(v(kaputt), null);
});

test("die Marke ändert sich mit dem Bestand, nicht mit dem Lernen", () => {
  const s = [{ id: "a", updatedAt: 5 }], k = [{ id: "x", updatedAt: 9 }, { id: "y", updatedAt: 3 }];
  const m = bestandsMarke(s, k);
  assert.equal(bestandsMarke([...s], k.map((x) => ({ ...x }))), m);
  assert.notEqual(bestandsMarke(s, [k[0], { ...k[1], updatedAt: 4 }]), m);
  assert.notEqual(bestandsMarke(s, k.slice(0, 1)), m);
  assert.notEqual(bestandsMarke([{ id: "a", updatedAt: 6 }], k), m);
});

test("gleiche Vorlage, andere Zahlen oder Zeichen: verwandt, nicht doppelt", () => {
  /* Ein ganzer Bestand drumherum, sonst sind Wörter der Vorlage zu selten. */
  const rausch = Array.from({ length: 12 }, (_, i) => ["r" + i, "Blatt " + i, i, Array.from({ length: 15 }, (__, j) => ["Was ist wort" + i + "k" + j + "a bei sache" + i + "k" + j + "b?", "Das ist ein ding" + i + "k" + j + "c mit teil" + i + "k" + j + "d"])]);
  const doppelt = (eins, zwei) => bestand(...rausch, ["a", "Eins", 1, eins], ["b", "Zwei", 2, zwei]).some(istDoppelt);
  const blatt = (von, f) => Array.from({ length: 12 }, (_, i) => f((von + i * 7) % 9 + 1, (von * 3 + i * 4) % 9 + 1, (von + i) % 5 + 2, von + i));
  const vorlagen = {
    steigung: (p, q, r, n) => ["Berechne die Steigung der Geraden durch A(" + p + "|" + q + ") und B(" + r + "|" + p + ")", "m = " + n],
    ohm: (p, q, r) => ["Berechne den Widerstand bei U = " + p + " V und I = " + r + " A", "R = U / I = " + (p / r).toFixed(1).replace(".", ",") + " Ω"],
    ableiten: (p, q, r) => ["Leite ab: $f(x)=" + p + "x^3+" + q + "x^2-" + r + "x$", "$f'(x)=" + 3 * p + "x^2+" + 2 * q + "x-" + r + "$"],
  };
  for (const [name, f] of Object.entries(vorlagen)) {
    const eins = blatt(1, f);
    assert.equal(doppelt(eins, blatt(5, f)), false, name + ": andere Zahlen");
    assert.equal(doppelt(eins, eins), true, name + ": genaue Kopie");
    assert.equal(doppelt(eins, eins.map(([x, y]) => [x.replace("Berechne", "Bestimme").replace("Leite ab", "Bilde die Ableitung"), y])), true, name + ": umformuliert");
  }
  const loesen = (z) => blatt(1, (p, q, r) => ["Löse $x^2" + z + p + "x+" + q + "=0$ nach x auf", "$x_1=" + p + "$, $x_2=" + r + "$"]);
  assert.equal(doppelt(loesen("+"), loesen("-")), false, "nur das Vorzeichen ist anders");
  const winkel = blatt(1, (p) => ["Leite $" + p + "\\sin(x)$ ab", "$" + p + "\\cos(x)$"]);
  assert.equal(doppelt(winkel, blatt(1, (p) => ["Leite $" + p + "\\cos(x)$ ab", "$" + p + "\\sin(x)$"])), false, "nur Sinus und Kosinus sind vertauscht");
  /* Dieselbe Formel, einmal gesetzt und einmal getippt; Bindestriche und Aufzählungen sind keine Zeichen. */
  assert.equal(doppelt(loesen("-"), loesen("-").map(([x, y]) => [x.replace("$x^2-", "x² - ").replace("$ nach", " nach").replace("+", " + "), y])), true);
  const text = LOBBY.map(([x, y]) => [x, "- " + y + " z. B. im E-Mail-Verkehr seit 1949"]);
  assert.equal(doppelt(text, text.map(([x, y]) => [x, y.replace("- ", "• ").replace("z. B.", "etwa")])), true);
});
