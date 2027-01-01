/* Der erste Start (core/erststart.js): wann er erscheint und was er anlegt. */
import test from "node:test";
import assert from "node:assert/strict";
import { FACHVORSCHLAEGE, HINWEISE, erststartLage, fachDazu, fehlendeFaecher, kontoAnbieten, nachEinrichtung, probeSatz, schrittDavor } from "../src/core/erststart.js";
import { KONFIDENZ, NOTEN } from "../src/core/fsrs.js";
import { istPersoenlicherMerker } from "../src/core/konto.js";

const neu = { stand: null, abi: "fragen", leer: true, stapelDa: false };

test("er erscheint nur ohne Bestand und ohne frühere Antwort", () => {
  assert.equal(erststartLage(neu), "einrichten");
  assert.equal(erststartLage({ ...neu, abi: "warten" }), "warten");
  assert.equal(erststartLage({ ...neu, abi: null }), null, "wer das Jahr schon beantwortet hat, ist nicht neu");
  assert.equal(erststartLage({ ...neu, leer: false }), null, "mit Karten nie von selbst, auch ohne Abiturjahr");
  assert.equal(erststartLage({ ...neu, leer: false, abi: "warten" }), null);
});

test("mittendrin geschlossen geht es an derselben Stelle weiter", () => {
  for (const schritt of ["schon", "konto", "abi", "faecher", "karten", "probe"])
    assert.equal(erststartLage({ ...neu, stand: { schritt } }), "einrichten", schritt);
  /* Fächer und Jahr sind geschrieben, der Rest steht noch aus. */
  assert.equal(erststartLage({ stand: { schritt: "karten" }, abi: null, leer: false, stapelDa: false }), "einrichten");
  assert.equal(erststartLage({ stand: { schritt: "hinweise" }, abi: null, leer: false, stapelDa: true }), "hinweise");
  assert.equal(erststartLage({ ...neu, stand: { schritt: "fertig" } }), null);
  assert.equal(erststartLage({ ...neu, stand: { schritt: "unbekannt" } }), "einrichten", "Fremdes zählt wie nichts");
});

test("der Home-Bildschirm kommt nur am Telefon und nur im Browser, auch mit eigenen Karten", () => {
  assert.equal(nachEinrichtung({ amHandy: true, alsApp: false }), "home");
  assert.equal(nachEinrichtung({ amHandy: true, alsApp: true }), "hinweise");
  assert.equal(nachEinrichtung({ amHandy: false, alsApp: false }), "hinweise");
  const home = { stand: { schritt: "home" }, abi: null, leer: false, stapelDa: true };
  assert.equal(erststartLage(home), "home");
  assert.equal(erststartLage({ ...home, alsApp: true }), "hinweise", "auf Android öffnet die App denselben Speicher");
});

test("kommen Stapel über ein Konto, endet er; legt er selbst einen an, bleibt er bis zum Wechsel", () => {
  const mitten = { stand: { schritt: "karten" }, abi: null, leer: false, stapelDa: true };
  assert.equal(erststartLage(mitten), null);
  assert.equal(erststartLage({ ...mitten, laeuft: true }), "einrichten");
});

test("Fächer entstehen ohne Doppelte, auch unter anderem Namen", () => {
  const da = [{ name: "Mathe" }, { name: "Gemeinschaftskunde" }, { name: "Chemie", deleted: true }];
  assert.deepEqual(fehlendeFaecher(["Mathematik", "GGK", "Chemie", "chemie ", "Kunst", ""], da), ["Chemie", "Kunst"]);
  assert.deepEqual(fehlendeFaecher([], da), []);
});

test("ein eigenes Fach wählt die Kachel, die es schon gibt", () => {
  assert.deepEqual(fachDazu({}, " mathe "), { faecher: ["Mathematik"], eigene: [] });
  const kunst = fachDazu({ faecher: ["Deutsch"] }, "Kunst");
  assert.deepEqual(kunst, { faecher: ["Deutsch", "Kunst"], eigene: ["Kunst"] });
  assert.deepEqual(fachDazu(kunst, "kunst"), kunst);
  assert.deepEqual(fachDazu(kunst, "  "), kunst);
  assert.equal(new Set(FACHVORSCHLAEGE.map((f) => f.farbe)).size, FACHVORSCHLAEGE.length, "jede Farbe einmal");
});

test("Zurück führt bis zum Willkommen, der Satz nach der Probe passt zur Antwort", () => {
  let s = "probe"; const weg = [];
  while ((s = schrittDavor(s))) weg.push(s);
  assert.deepEqual(weg, ["karten", "faecher", "abi", "willkommen"]);
  assert.match(probeSatz({ konfidenz: KONFIDENZ.SICHER, note: NOTEN.GUT }), /Sicher und richtig/);
  assert.match(probeSatz({ konfidenz: KONFIDENZ.SICHER, note: NOTEN.NOCHMAL }), /aber falsch/);
  assert.match(probeSatz({ konfidenz: KONFIDENZ.KEINE_AHNUNG, note: NOTEN.LEICHT }), /doch gewusst/);
  assert.deepEqual(HINWEISE.map((h) => h.reiter), [3, 1, 2, 0, 4], "Stapel, Fächer, Abrufen, Start, Mehr");
});

test("das Konto kommt nach drei Runden, einmal und nie in einer Runde", () => {
  const runde = { modus: "abrufen" }, drei = [runde, runde, runde];
  const lage = { sitzungen: drei, gefragt: false, angemeldet: false, rundeOffen: false };
  assert.equal(kontoAnbieten(lage), true);
  assert.equal(kontoAnbieten({ ...lage, sitzungen: [runde, runde, { modus: "test" }, { ...runde, beispiel: true }] }), false);
  assert.equal(kontoAnbieten({ ...lage, gefragt: true }), false);
  assert.equal(kontoAnbieten({ ...lage, angemeldet: true }), false);
  assert.equal(kontoAnbieten({ ...lage, angemeldet: null }), false, "solange es noch nicht feststeht");
  assert.equal(kontoAnbieten({ ...lage, rundeOffen: true }), false);
  assert.ok(istPersoenlicherMerker("kk:erststart") && istPersoenlicherMerker("kk:kontoAngebot"), "ein anderes Konto beginnt neu");
});
