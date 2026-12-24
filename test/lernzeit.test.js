/*
 * Lernzeit: Die Zahl soll ehrlich sein. Geprüft wird vor allem, was NICHT
 * zählen darf — Pausen, Übersichtsseiten, Durchklicken.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  Stoppuhr, taetigkeitFuer, anDerFrage, STARTRUNDE, LEERLAUF, MINDEST, summe, verlauf,
  dauerText, zeitLang, wochenBeginn, kalenderwoche,
} from "../src/core/lernzeit.js";
import { GELOESCHT, GEMISCHT, jeFach } from "../src/core/fachzeit.js";

const SEK = 1000;
const MIN = 60 * SEK;
let zaehler = 0;
const neueUhr = () => new Stoppuhr({ kennung: () => "b" + (++zaehler) });
const abrufen = taetigkeitFuer(["abrufen"]);
const bearbeiten = taetigkeitFuer(["stapel", "s1", "bearbeiten"], () => "f1");

/* ============================== Was zählt ============================== */

test("Lernmodi zählen als Lernen, Bearbeiten als Erstellen", () => {
  assert.equal(taetigkeitFuer(["abrufen", "f2"]).art, "lernen");
  assert.equal(taetigkeitFuer(["abrufen", "f2"]).subjectId, "f2");
  for (const modus of ["karten", "lernen", "schreiben", "buchstabieren", "test", "zuordnen", "meteor"])
    assert.equal(taetigkeitFuer(["stapel", "s1", modus]).art, "lernen", modus);
  for (const weg of [["erklaeren"], ["pruefung"], ["tutor"], ["fragen"], ["vorab", "s1"]])
    assert.equal(taetigkeitFuer(weg).art, "lernen", weg.join("/"));
  assert.equal(bearbeiten.art, "erstellen");
  assert.equal(bearbeiten.subjectId, "f1", "das Fach kommt über den Stapel");
  assert.equal(taetigkeitFuer(["stapel", "s1", "entwuerfe"]).art, "erstellen");
});

test("Erklären, Prüfung und Tutor kennen ihr Fach aus dem, was offen ist", () => {
  const fachZu = (bereich, id) => ({ "erklaeren:x1": "f1", "pruefung:p1": "f2", "tutor:mathe": "f3" })[bereich + ":" + id];
  const fach = (...weg) => taetigkeitFuer(weg, (s) => (s === "s1" ? "f4" : null), fachZu).subjectId;
  assert.deepEqual([fach("erklaeren", "x1"), fach("pruefung", "p1"), fach("tutor", "mathe")], ["f1", "f2", "f3"]);
  assert.deepEqual([fach("erklaeren", "neu", "s1"), fach("pruefung", "neu", "s1"), fach("pruefung", "neu", "fach", "f5")], ["f4", "f4", "f5"]);
  assert.deepEqual([fach("erklaeren"), fach("erklaeren", "x9"), fach("pruefung", "neu"), taetigkeitFuer(["tutor", "mathe"]).subjectId], [null, null, null, null]);
});

test("Übersichten zählen nicht", () => {
  for (const weg of [[], ["start"], ["faecher"], ["fach", "f1"], ["stapel", "s1"], ["ordner", "o1"],
    ["statistik"], ["punkte"], ["einstellungen"], ["papierkorb"], ["suche", "x"], ["kalibrierung"]])
    assert.equal(taetigkeitFuer(weg), null, "/" + weg.join("/"));
});

test("Auf der Startseite zählt nur, was an der Frage selbst geschieht", () => {
  const ja = (h) => anDerFrage({ frage: true, ...h });
  for (const art of ["pointerdown", "touchstart", "input", "keydown"]) assert.ok(ja({ art, antwort: true }), art);
  for (const art of ["pointerdown", "touchstart", "scroll", "wheel", "keydown"]) assert.ok(!ja({ art }), art + " neben der Frage");
  assert.ok(!ja({ art: "scroll", antwort: true }), "Schauen ist kein Antworten");
  for (const taste of ["1", "2", "3", "4", "Enter", "w", "Ä"]) assert.ok(ja({ art: "keydown", taste }), "am PC antworten: " + taste);
  for (const taste of ["5", "Tab", "Escape", "ArrowDown", " ", "Shift", undefined]) assert.ok(!ja({ art: "keydown", taste }), String(taste));
  assert.ok(!anDerFrage({ art: "keydown", taste: "2", frage: false }), "ohne Frage kein Kürzel");
  const weg = taetigkeitFuer(["abrufen", "alle"]), uhr = neueUhr();
  assert.deepEqual(STARTRUNDE, weg, "groß geöffnet läuft derselbe Block weiter");
  uhr.regung(0, STARTRUNDE); uhr.regung(40 * SEK, STARTRUNDE); uhr.regung(60 * SEK, weg);
  assert.equal(uhr.anhalten()[0].sekunden, 60);
});

/* ============================== Die Stoppuhr ============================ */

test("durchgehendes Lernen wird ganz gezählt", () => {
  const uhr = neueUhr();
  for (let t = 0; t <= 10 * MIN; t += 30 * SEK) assert.deepEqual(uhr.regung(t, abrufen), []);
  const [b] = uhr.anhalten();
  assert.equal(b.sekunden, 600);
  assert.equal(b.art, "lernen");
});

test("eine lange Pause zählt nicht — auch nicht nachträglich", () => {
  const uhr = neueUhr();
  for (let t = 0; t <= 5 * MIN; t += 30 * SEK) uhr.regung(t, abrufen);   // 5 Min. gelernt
  const fertig = uhr.regung(5 * MIN + LEERLAUF + SEK, abrufen); // dann weg vom Tisch
  assert.equal(fertig.length, 1);
  assert.equal(fertig[0].sekunden, 300, "die Pause gehört nicht dazu");
  uhr.regung(5 * MIN + LEERLAUF + SEK + MIN, abrufen);
  const [zweiter] = uhr.anhalten();
  assert.equal(zweiter.sekunden, 60);
  assert.notEqual(zweiter.id, fertig[0].id);
});

test("eine kurze Denkpause gehört dazu", () => {
  const uhr = neueUhr();
  uhr.regung(0, abrufen);
  uhr.regung(LEERLAUF, abrufen);                           // genau an der Grenze
  assert.equal(uhr.anhalten()[0].sekunden, LEERLAUF / SEK);
});

test("offen ohne Handlung ergibt nichts", () => {
  const uhr = neueUhr();
  uhr.regung(0, abrufen);                                  // nur geöffnet
  assert.equal(uhr.stand(), null);
  assert.deepEqual(uhr.anhalten(), [], "ein einzelner Klick ist kein Lernen");
});

test("Durchklicken unter der Mindestdauer wird verworfen", () => {
  const uhr = neueUhr();
  uhr.regung(0, abrufen);
  uhr.regung(MINDEST - SEK, abrufen);
  assert.deepEqual(uhr.anhalten(), []);
});

test("ein Seitenwechsel schließt den Block und beginnt einen neuen", () => {
  const uhr = neueUhr();
  uhr.regung(0, abrufen);
  uhr.regung(LEERLAUF, abrufen);
  const fertig = uhr.regung(LEERLAUF + SEK, bearbeiten);
  assert.equal(fertig.length, 1);
  assert.equal(fertig[0].art, "lernen");
  assert.equal(fertig[0].sekunden, LEERLAUF / SEK);
  for (let t = LEERLAUF + MIN; t <= LEERLAUF + 3 * MIN; t += MIN) uhr.regung(t, bearbeiten);
  const [b] = uhr.anhalten();
  assert.equal(b.art, "erstellen");
  assert.equal(b.setId, "s1");
  assert.equal(b.sekunden, 179, "der erste Klick zaehlt erst ab seinem Zeitpunkt");
});

test("auf eine Übersicht zu wechseln hält die Uhr an", () => {
  const uhr = neueUhr();
  uhr.regung(0, abrufen);
  uhr.regung(MIN, abrufen);
  const fertig = uhr.regung(MIN + SEK, null);
  assert.equal(fertig[0].sekunden, 60);
  assert.equal(uhr.block, null);
  assert.deepEqual(uhr.regung(2 * MIN, null), [], "Klicken auf der Übersicht zählt nicht");
});

test("der laufende Block lässt sich zwischendurch sichern, unter derselben Kennung", () => {
  const uhr = neueUhr();
  uhr.regung(0, abrufen);
  uhr.regung(MIN, abrufen);
  const erst = uhr.stand();
  uhr.regung(2 * MIN, abrufen);
  const dann = uhr.stand();
  assert.equal(erst.id, dann.id);
  assert.equal(dann.sekunden, 120);
  assert.equal(uhr.anhalten()[0].id, erst.id, "am Ende wird derselbe Satz überschrieben, kein zweiter angelegt");
});

test("eine Uhr, die rückwärts geht, verkürzt nichts", () => {
  const uhr = neueUhr();
  uhr.regung(0, abrufen);
  uhr.regung(MIN, abrufen);
  uhr.regung(30 * SEK, abrufen);
  assert.equal(uhr.anhalten()[0].sekunden, 60);
});

/* ============================== Auswerten ============================== */

const block = (beginn, sekunden, art = "lernen", extra = {}) =>
  ({ id: "x" + (++zaehler), art, beginn, ende: beginn + sekunden * SEK, sekunden, deleted: false, ...extra });

const jetzt = new Date(2026, 8, 16, 18, 0).getTime();   // Mittwoch, 16. September 2026
const tag = (d, h = 17) => new Date(2026, 8, d, h).getTime();

test("die Woche beginnt am Montag", () => {
  assert.equal(new Date(wochenBeginn(jetzt)).getDate(), 14);
  assert.equal(new Date(wochenBeginn(tag(14, 0))).getDate(), 14);
  assert.equal(new Date(wochenBeginn(tag(13))).getDate(), 7, "Sonntag gehört zur alten Woche");
  assert.equal(kalenderwoche(jetzt), 38);
  assert.equal(kalenderwoche(new Date(2027, 0, 1).getTime()), 53);
});

test("Summen: heute, diese Woche, insgesamt; Gelöschtes zählt nicht", () => {
  const bloecke = [
    block(tag(16), 600), block(tag(16), 300, "erstellen"),
    block(tag(14), 1200),                  // Montag dieser Woche
    block(tag(13), 900),                   // Sonntag davor
    block(tag(2), 60),                     // Anfang des Monats
    block(new Date(2026, 0, 5).getTime(), 100),
    block(new Date(2025, 11, 31).getTime(), 5000),
    block(tag(16), 999, "lernen", { deleted: true }),
  ];
  assert.deepEqual(summe(bloecke, tag(16, 4)), { lernen: 600, erstellen: 300 });
  assert.deepEqual(summe(bloecke, wochenBeginn(jetzt)), { lernen: 1800, erstellen: 300 });
  assert.deepEqual(summe(bloecke), { lernen: 7860, erstellen: 300 });
});

test("der Verlauf hat die richtige Länge und endet heute", () => {
  const bloecke = [block(tag(16), 600), block(tag(3), 60), block(tag(2, 23), 30, "erstellen")];
  const tage = verlauf(bloecke, "tag", 14, jetzt);
  assert.equal(tage.length, 14);
  assert.equal(new Date(tage[13].beginn).getDate(), 16);
  assert.equal(new Date(tage[0].beginn).getDate(), 3);
  assert.equal(tage[13].lernen, 600);
  assert.equal(tage[0].lernen, 60);
  assert.equal(tage.reduce((s, t) => s + t.erstellen, 0), 0, "der 2. liegt außerhalb");

  const wochen = verlauf(bloecke, "woche", 3, jetzt);
  assert.equal(wochen[2].kurz, "KW 38");
  assert.equal(wochen[0].lernen + wochen[0].erstellen, 90, "2. und 3. September: KW 36");

  const monate = verlauf(bloecke, "monat", 12, jetzt);
  assert.equal(monate.length, 12);
  assert.equal(monate[11].kurz, "Sep");
  assert.equal(monate[0].kurz, "Okt");
  assert.deepEqual([monate[11].lernen, monate[11].erstellen], [660, 30]);
});

test("über die Zeitumstellung hinweg bleiben die Tage Tage", () => {
  const ende = new Date(2026, 9, 27, 12).getTime();       // nach der Umstellung am 25. Oktober
  const tage = verlauf([], "tag", 5, ende);
  // Der Lerntag beginnt um 4 Uhr (util.js) — vor und nach der Umstellung.
  for (const t of tage) assert.equal(new Date(t.beginn).getHours(), 4);
  assert.deepEqual(tage.map((t) => new Date(t.beginn).getDate()), [23, 24, 25, 26, 27]);
});

test("je Fach, das meiste zuerst, ohne Fach für sich", () => {
  const bloecke = [
    block(tag(16), 100, "lernen", { subjectId: "a" }),
    block(tag(16), 500, "lernen", { subjectId: "b" }),
    block(tag(16), 50, "erstellen", { subjectId: "a" }),
    block(tag(16), 70, "lernen", { setId: "s", subjectId: null }),
    block(tag(1), 9999, "lernen", { subjectId: "a" }),
  ];
  const liste = jeFach(bloecke, tag(10));
  assert.deepEqual(liste.map((f) => f.subjectId), ["b", "a", null]);
  assert.deepEqual(liste[1], { subjectId: "a", lernen: 100, erstellen: 50 });
  assert.equal(summe(bloecke).lernen, 10669);
  const ohneB = jeFach([...bloecke, block(tag(16), 30, "lernen", { subjectId: "c" })], tag(10), Infinity, { gibtEs: (id) => id === "a" });
  assert.deepEqual(ohneB, [{ subjectId: GELOESCHT, lernen: 530, erstellen: 0, anzahl: 2 }, { subjectId: "a", lernen: 100, erstellen: 50 },
    { subjectId: null, lernen: 70, erstellen: 0 }], "gelöschte Fächer in einer Zeile");
});

test("Dauern lesen sich natürlich", () => {
  assert.equal(dauerText(0), "0 Min.");
  assert.equal(dauerText(0.3), "unter 1 Min.", "auch ein Bruchteil ist nicht nichts");
  assert.deepEqual([dauerText(0, 1), dauerText(0, 9), dauerText(300, 9)], ["unter 1 Min.", "nicht gemessen", "5 Min."]);
  assert.equal(dauerText(40), "unter 1 Min.");
  assert.equal(dauerText(90), "2 Min.");
  assert.equal(dauerText(3600), "1 Std.");
  assert.equal(dauerText(3900), "1 Std. 5 Min.");
  assert.equal(dauerText(12 * 3600 + 600), "12 Std.");
  assert.equal(zeitLang(0) + zeitLang(40) + zeitLang(undefined), "", "da war nichts zu messen");
  assert.deepEqual([1000, 33600, 59400, 59600, 89000, 95000, 3900000].map(zeitLang), ["1 Sek.", "34 Sek.", "59 Sek.", "1 Min.", "1 Min.", "2 Min.", "1 Std. 5 Min."]);
});

test("„alle“ und das Fehlerheft sind kein Fach", () => {
  assert.equal(taetigkeitFuer(["abrufen", "alle", "faecher", "f1,f2"]).subjectId, null);
  assert.equal(taetigkeitFuer(["fragen", "nachpruefung"]).subjectId, null);
  assert.equal(taetigkeitFuer(["fragen", "fehler", "alle", "woche"]).subjectId, null);
  assert.equal(taetigkeitFuer(["fragen", "fehler", "f1", "woche"]).subjectId, "f1");
  assert.equal(taetigkeitFuer(["fragen", "f1"]).subjectId, "f1");
  const alt = [{ id: "x", art: "lernen", beginn: 1000, ende: 61000, subjectId: "alle" }];   // so liegt es noch in der Datenbank
  assert.deepEqual(jeFach([{ ...alt[0], sekunden: 60 }], 0, Infinity, { gibtEs: () => null }).map((z) => z.subjectId), [GEMISCHT]);
});
