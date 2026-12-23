/*
 * Urteil in den Übungsmodi (core/text.js, `urteilen`): kurz automatisch,
 * lang selbst, mit Pflichtbegriffen nach Begriffen (01.12.2026).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { pruefe, urteilen, pflichtListe, istLangeAntwort } from "../src/core/text.js";
import { stapeldateiLesen, alsStapeldatei, tabelleLesen, trennerRaten } from "../src/core/stapeldatei.js";

const lang = "erzeugt bildhafte Ausdrücke, indem es die Bedeutung überträgt. Beispiel: Flut der Eindrücke";

test("kurze Antworten wie bisher", () => {
  assert.equal(urteilen("Paris", "Paris").status, "richtig");
  assert.equal(urteilen("Pariss", "Paris").status, "fast");
  assert.equal(urteilen("Rom", "Paris").status, "falsch");
  assert.equal(urteilen("x = 3", "x = -3").status, "falsch");   // Rechnungen streng
  assert.equal(istLangeAntwort("2x + 3 = 7 und x = 2"), false);
});

test("lange Antworten bewertet der Mensch, außer sie stimmen wortgleich", () => {
  assert.equal(urteilen("bildhafte Übertragung ohne wie", lang).status, "selbst");
  assert.equal(urteilen(lang, lang).status, "richtig");
  assert.equal(urteilen("", lang).status, "falsch");
});

test("Pflichtbegriffe: alle genannt, in beliebiger Reihenfolge, kleine Tippfehler erlaubt", () => {
  const p = "Übertragung, ohne Vergleichswort";
  const gut = urteilen("ein Bild ohne Vergleichswort, also eine Ubertragung", lang, { pflicht: p });
  assert.equal(gut.status, "richtig");
  const halb = urteilen("eine Übertragung, bildhaft", lang, { pflicht: p });
  assert.equal(halb.status, "falsch");
  assert.deepEqual(halb.pflicht.fehlt, ["ohne Vergleichswort"]);
  assert.equal(urteilen("Ubertragunk ohne Vergleichswort", lang, { pflicht: p }).status, "richtig");
  assert.equal(urteilen("Ubertragunk ohne Vergleichswort", lang, { pflicht: p, tippfehlerErlauben: false }).status, "falsch");
  assert.deepEqual(pflichtListe(" a, b ;c\n"), ["a", "b", "c"]);
});

test("Stapeldatei trägt Pflichtbegriffe hin und zurück", () => {
  const datei = JSON.stringify({ format: "anchor-stapel", fassung: 1, titel: "T", karten: [
    { vorderseite: "Metapher", rueckseite: lang, pflichtbegriffe: ["Übertragung", "ohne Vergleichswort"] }] });
  const s = stapeldateiLesen(datei).stapel;
  assert.equal(s.karten[0].pflicht, "Übertragung, ohne Vergleichswort");
  const zurueck = JSON.parse(alsStapeldatei({ title: "T" }, [{ term: "Metapher", definition: lang, pflicht: s.karten[0].pflicht }]));
  assert.equal(zurueck.karten[0].pflichtbegriffe, "Übertragung, ohne Vergleichswort");
});

/* ------------------------------------------------------------------ */
/* Tabellen in „Stapeldatei einlesen“ (01.12.2026)                   */


test("Tabelle mit Kopfzeile Thema: Abschnitte, leeres Thema übernimmt das obere", () => {
  const csv = "Thema;Begriff;Erklärung\nStilmittel;Metapher;\"bildhaft; übertragen\"\n;Anapher;Wiederholung am Anfang\nEpochen;Romantik;um 1800\n";
  const r = stapeldateiLesen(csv, { dateiname: "Deutsch_Stilmittel.csv" });
  assert.deepEqual(r.fehler, []);
  assert.equal(r.stapel.titel, "Deutsch Stilmittel");
  assert.deepEqual(r.stapel.karten.map((k) => [k.abschnitt, k.term, k.definition]), [
    ["Stilmittel", "Metapher", "bildhaft; übertragen"],
    ["Stilmittel", "Anapher", "Wiederholung am Anfang"],
    ["Epochen", "Romantik", "um 1800"],
  ]);
});

test("Tabelle ohne Kopfzeile: drei Spalten = Thema zuerst, zwei = nur Karten", () => {
  const drei = tabelleLesen("Afrika\tKenia\tNairobi\nAfrika\tGhana\tAccra");
  assert.equal(drei.stapel.karten[1].abschnitt, "Afrika");
  assert.equal(drei.stapel.karten[1].term, "Ghana");
  assert.ok(drei.hinweise.some((h) => /Thema/.test(h)));
  const zwei = tabelleLesen("Haus,house\n\"Baum, groß\",tree");
  assert.deepEqual(zwei.stapel.karten.map((k) => k.term), ["Haus", "Baum, groß"]);
  assert.equal(zwei.stapel.karten[0].abschnitt, undefined);
});

test("Tabelle: Pflichtbegriffe, Lückentext, unvollständige Zeilen", () => {
  const r = tabelleLesen("Frage;Antwort;Pflichtbegriffe\nWas ist FSRS?;ein Planer;Planer\nDie {{Kettenregel}} gilt.;\nnur vorn;\n");
  assert.equal(r.stapel.karten.length, 2);
  assert.equal(r.stapel.karten[0].pflicht, "Planer");
  assert.equal(r.stapel.karten[1].art, "cloze");
  assert.ok(r.hinweise.some((h) => /Eine Zeile/.test(h)));
  assert.equal(trennerRaten("a\tb;c"), "\t");
  assert.equal(trennerRaten("\"a,b\";c"), ";");
  assert.ok(tabelleLesen("nur Text ohne alles").fehler.length);
  // JSON geht weiter den alten Weg
  assert.ok(stapeldateiLesen("{ kaputt").fehler[0].includes("JSON"));
});

test("ein Bruchstück einer langen Antwort ist nicht fast richtig", () => {
  assert.equal(pruefe("b", "Bundesverfassungsgericht").status, "falsch");
  assert.equal(pruefe("gericht", "Bundesverfassungsgericht").status, "falsch");
  assert.equal(pruefe("Bundesverfassung", "Bundesverfassungsgericht").status, "fast");
});

test("Kommazahlen sind eine Antwort, und wer alles hinschreibt, hat recht", () => {
  assert.equal(pruefe("1,5 Liter", "1,5 Liter").status, "richtig");
  assert.equal(pruefe("5 Liter", "1,5 Liter").status, "falsch");
  assert.equal(pruefe("im Jahr 1798", "im Jahr 1789").status, "falsch");
  assert.equal(pruefe("im Jar 1789", "im Jahr 1789").status, "fast");
  assert.equal(pruefe("etwa 3,14", "etwa 3,14").status, "richtig");
  assert.equal(pruefe("gehen, laufen", "gehen, laufen").status, "richtig");
  assert.equal(pruefe("laufen", "gehen, laufen / spazieren").status, "richtig");
  assert.equal(pruefe("rennen", "gehen, laufen").status, "falsch");
  assert.equal(pruefe("...", "...").status, "richtig");
});
