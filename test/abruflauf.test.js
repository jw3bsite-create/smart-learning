/*
 * Der Ablauf im Abrufen ohne Oberfläche (core/abruflauf.js, rundenbau.js,
 * rundenende.js): was nach jedem Schritt gilt. Hält fest, wie sich das
 * Abrufen vor dem Umbau vom Dezember 2026 verhielt.
 */

import { tauchText } from "../src/core/tauchgang.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { neuerLauf, aktuelle, einschaetzen, antwortFertig, weiterschreiben, schrittPruefen, hakenUm, stimmtGenau, haeltInne,
  flagFuer, nachBewertung, ergebnisNachtragen, spaeterErneut, karteHeraus, karteErneuern, balkenStuecke, beantwortet, umfangSetzen, nochDazu, wiederInRunde } from "../src/core/abruflauf.js";
import { rundeBauen, rundeBeginnen, rundeNachziehen, mitErster, mitAugenblick } from "../src/core/rundenbau.js";
import { rundenLinien, tageKurz, terminKurz, wannUnterNote } from "../src/core/rundenende.js";
import { endeDerKarte } from "../src/core/klausuren.js";
import { stapelStand } from "../src/core/warteschlange.js";
import { rundeSchnappschuss, rundenOrt, ankerWeg, rundeBegonnen } from "../src/core/runde.js";
import { NOTEN, KONFIDENZ, neuerZustand } from "../src/core/fsrs.js";
import { WERTE, werteFuer } from "../src/core/wiedervorlage.js";
import { lerntagBeginn } from "../src/core/util.js";

const TAG = 86400000;
const JETZT = new Date(2026, 11, 22, 15).getTime();
const stapel = { id: "s1", subjectId: "ma", title: "Ableitungen" };
const stapelVon = (id) => (id === "s1" ? stapel : null);
const ids = ["a", "b", "c", "d", "e", "f"];
const karten = ids.map((id) => ({ id, setId: "s1", term: "Frage " + id, definition: "Antwort " + id }));
const aufgabe = (id, extra = {}) => ({ karte: karten.find((k) => k.id === id), stapel, richtung: "td", fachId: "ma", schluessel: id + ":td", ...extra });
const lauf = (liste = ["a", "b", "c"], wahl = {}) => neuerLauf({ aufgaben: liste.map((id) => aufgabe(id)) }, { danach: true, ...wahl });
const bewerten = (l, note, mehr = {}) => nachBewertung(l, note, { danach: true, zeitMs: 3000, stapelMs: 5000, referenzMs: 5000, jetzt: JETZT, werte: WERTE, ...mehr });

test("Ein Tipp schätzt ein und deckt auf; ohne ihn sind es zwei Schritte", () => {
  const ein = einschaetzen(lauf(), KONFIDENZ.SICHER, { danach: true, einTipp: true });
  assert.equal(ein.phase, "aufgedeckt");
  assert.equal(ein.konfidenz, KONFIDENZ.SICHER);
  const zwei = antwortFertig({ ...lauf(), eingabe: "halb" }, { danach: true });
  assert.equal(zwei.phase, "konfidenz");
  assert.equal(weiterschreiben(zwei, { danach: true }).phase, "tippen");
  assert.equal(weiterschreiben(zwei, { danach: true }).eingabe, "halb");
  assert.equal(weiterschreiben(zwei, { danach: true, rechenweg: true }).phase, "konfidenz");
  assert.equal(einschaetzen(zwei, KONFIDENZ.UNSICHER, { danach: true }).phase, "aufgedeckt");
});

test("Alte Reihenfolge (M2 aus): erst einschätzen, dann tippen", () => {
  const l = neuerLauf({ aufgaben: [aufgabe("a")] }, { danach: false });
  assert.equal(l.phase, "konfidenz");
  const t = einschaetzen(l, KONFIDENZ.SICHER, { danach: false, einTipp: true });
  assert.equal(t.phase, "tippen");
  assert.equal(antwortFertig(t, { danach: false }).phase, "aufgedeckt");
});

test("Nach der Bewertung ist alles leer, was zur Karte gehörte", () => {
  let l = einschaetzen({ ...lauf(), eingabe: "x" }, 1, { danach: true, einTipp: true });
  l = hakenUm(hakenUm(hakenUm(l, 0), 1), 0);
  assert.deepEqual(l.haken, [1]);
  const n = bewerten({ ...l, mitHinweis: true, masken: { m: "y" } }, NOTEN.GUT, { angaben: { antwortzeit: 4000 } });
  assert.equal(aktuelle(n).schluessel, "b:td");
  assert.deepEqual([n.phase, n.eingabe, n.konfidenz, n.haken, n.masken, n.mitHinweis], ["tippen", "", null, [], {}, false]);
  assert.equal(n.ergebnisse[0].konfidenz, 1);
  assert.equal(n.ergebnisse[0].antwortzeit, 4000);
  assert.equal(l.stelle, 0, "der alte Lauf bleibt, wie er war: das ist Rückgängig");
});

test("Falsches kommt in der Runde wieder, ohne Einschätzung, und zählt nicht doppelt", () => {
  let l = bewerten(einschaetzen(lauf(ids), 1, { danach: true, einTipp: true }), NOTEN.NOCHMAL);
  assert.equal(l.aufgaben.length, 7);
  const i = l.aufgaben.findIndex((a) => a.wiederholung);
  assert.equal(l.aufgaben[i].schluessel, "a:td");
  assert.equal(l.aufgaben[i].grund, "falsch");
  assert.equal(balkenStuecke(l).noch, 6, "fünf andere und die Wiedervorlage");
  while (l.stelle < i) l = bewerten({ ...l, phase: "aufgedeckt" }, NOTEN.GUT);
  assert.equal(l.phase, "tippen");
  assert.equal(antwortFertig(l, { danach: true }).phase, "aufgedeckt", "die Wiedervorlage fragt nicht nach der Sicherheit");
  assert.equal(einschaetzen(l, 1, { danach: true, einTipp: true }).phase, "tippen");
  assert.equal(spaeterErneut(l, 0), false);
  const danach = bewerten({ ...l, phase: "aufgedeckt" }, NOTEN.GUT);
  assert.equal(spaeterErneut(danach, 0), true, "die erste Bewertung ist jetzt fest");
});

test("Wie eine Antwort zählt", () => {
  const l = lauf(["a"]);
  assert.equal(flagFuer(l, NOTEN.GUT), "normal");
  assert.equal(flagFuer({ ...l, cram: true }, NOTEN.GUT), "cram");
  assert.equal(flagFuer({ ...l, zusatz: "vorziehen" }, NOTEN.GUT), "practice");
  assert.equal(flagFuer({ ...l, aufgaben: [aufgabe("a", { vorgezogen: true })] }, NOTEN.NOCHMAL), "practice");
  const langsam = { ...l, aufgaben: [aufgabe("a", { grund: "langsam", wiederholung: 1 })] };
  assert.equal(flagFuer(langsam, NOTEN.GUT), "practice");
  assert.equal(flagFuer(langsam, NOTEN.NOCHMAL), "normal", "ein echter Fehler");
});

test("Rechenweg: Schritt für Schritt, gleichwertige Schreibweisen gelten", () => {
  const schritte = [{ antwort: "2x" }, { antwort: "x = -3" }];
  let l = schrittPruefen({ ...lauf(["a"]), eingabe: "2*x" }, schritte, { danach: true });
  assert.deepEqual([l.schrittNr, l.eingabe, l.schrittErgebnisse], [1, "", [true]]);
  l = schrittPruefen({ ...l, eingabe: "x = 3" }, schritte, { danach: true });
  assert.equal(l.phase, "konfidenz");
  assert.deepEqual(l.schrittErgebnisse, [true, false]);
  assert.equal(stimmtGenau(l, { art: "mehrschritt" }), false);
  assert.equal(stimmtGenau({ ...l, eingabe: "antwort A" }, { art: "basis", loesung: "Antwort a" }), true);
});

test("Innehalten nur bei „Sicher“ und nicht gewusst", () => {
  const l = { ...lauf(["a"]), konfidenz: KONFIDENZ.SICHER, phase: "aufgedeckt" };
  assert.equal(haeltInne(l, NOTEN.NOCHMAL, true), true);
  assert.equal(haeltInne(l, NOTEN.NOCHMAL, false), false);
  assert.equal(haeltInne(l, NOTEN.SCHWER, true), false);
  assert.equal(haeltInne({ ...l, konfidenz: KONFIDENZ.UNSICHER }, NOTEN.NOCHMAL, true), false);
  assert.equal(haeltInne({ ...l, cram: true }, NOTEN.NOCHMAL, true), false);
});

test("Herausnehmen, erneuern, nachtragen", () => {
  let l = bewerten({ ...lauf(ids), phase: "aufgedeckt" }, NOTEN.NOCHMAL);
  l = karteHeraus(l, "a", { danach: true });
  assert.equal(l.aufgaben.length, 6, "die Wiedervorlage ist weg, die Antwort bleibt");
  assert.equal(aktuelle(l).schluessel, "b:td");
  const ohneB = karteHeraus({ ...l, eingabe: "getippt" }, "b", { danach: true });
  assert.equal(aktuelle(ohneB).schluessel, "c:td");
  assert.equal(ohneB.eingabe, "");
  assert.equal(karteHeraus(lauf(["a"]), "a", { danach: true }).fertig, true);
  assert.equal(aktuelle(karteErneuern(ohneB, { id: "c", term: "neu" })).karte.term, "neu");
  const e = ergebnisNachtragen(l, JETZT, { verbucht: { x: 1 }, zuSchnell: false }).ergebnisse[0];
  assert.deepEqual([e.note, e.verbucht, e.zuSchnell], [NOTEN.NOCHMAL, { x: 1 }, false]);
  assert.equal(ergebnisNachtragen(l, JETZT + 1, { verbucht: { x: 1 } }).ergebnisse[0].verbucht, undefined, "eine andere Antwort");
});

test("Balken: kurz ein Stück je Karte, lang eins für fünf", () => {
  const kurz = balkenStuecke(bewerten({ ...lauf(ids.slice(0, 5)), phase: "aufgedeckt" }, NOTEN.GUT));
  assert.deepEqual(kurz.stuecke, [1, 0, 0, 0, 0]);
  assert.equal(kurz.lang, false);
  const viele = Array.from({ length: 23 }, (_, i) => ({ ...aufgabe("a"), schluessel: "k" + i + ":td" }));
  const lang = balkenStuecke(neuerLauf({ aufgaben: viele }, { danach: true }));
  assert.deepEqual([lang.lang, lang.noch, lang.stuecke.length], [true, 23, 5]);
  const riesig = balkenStuecke(neuerLauf({ aufgaben: Array.from({ length: 300 }, (_, i) => ({ ...aufgabe("a"), schluessel: "k" + i })) }));
  assert.ok(riesig.stuecke.length <= 12);
  const fertig = balkenStuecke({ ...bewerten({ ...lauf(["a"]), phase: "aufgedeckt" }, NOTEN.GUT) });
  assert.deepEqual([fertig.noch, fertig.stuecke], [0, [1]]);
});

/* ------------------------------ Rundenbau ------------------------------- */

const faellig = (id, vor = TAG) => ({ ...neuerZustand(id, "td", "s1", "ma", JETZT - 9 * TAG), state: 2, reps: 3, stability: 5, difficulty: 5,
  last_review: JETZT - 6 * TAG, due: JETZT - vor });
const zustaende = Object.fromEntries(ids.map((id) => [id + ":td", faellig(id)]));
const faecher = [{ id: "ma", name: "Mathe", neuProTag: 5 }];
const plan = { karten, zustaende, stapelVon, faecher, stapel: [stapel], ordner: [], groesse: "klein" };

test("Rundengröße, Tagesportion, Brücke", () => {
  assert.equal(rundeBauen(plan).aufgaben.length, 5);
  assert.equal(rundeBauen({ ...plan, groesse: "frei" }).aufgaben.length, 6);
  assert.equal(rundeBauen({ ...plan, groesse: "frei", portion: 2 }).aufgaben.length, 2);
  const spaeter = { ...zustaende, "b:td": { ...zustaende["b:td"], due: Date.now() + 5 * TAG } };
  const b = rundeBauen({ ...plan, zustaende: spaeter, bruecke: ["b:td", "a:td", "weg:td"] });
  assert.deepEqual(b.aufgaben.map((a) => [a.schluessel, a.vorgezogen]), [["b:td", true], ["a:td", false]]);
});

test("Die Karte der Startseite steht vorn, auch wenn der Plan sie nicht zog", () => {
  const s = mitErster({ aufgaben: [aufgabe("a"), aufgabe("b")] }, "f:td", plan);
  assert.deepEqual(s.aufgaben.map((a) => a.schluessel), ["f:td", "a:td"]);
  assert.deepEqual(mitErster({ aufgaben: [aufgabe("a"), aufgabe("b")] }, "b:td", plan).aufgaben.map((a) => a.schluessel), ["b:td", "a:td"]);
});

const schluessel = (l) => l.aufgaben.map((a) => a.schluessel[0] + (a.wiederholung ? "+" : "")).join("");

test("Umfang mitten in der Runde: Beantwortetes zählt mit, offene Karte und Wiedervorlagen bleiben", () => {
  let l = { ...lauf(["a", "b", "c", "d", "e"]), stelle: 0, phase: "aufgedeckt" };
  l = { ...bewerten(l, NOTEN.NOCHMAL), phase: "aufgedeckt" };
  l = { ...bewerten(l, NOTEN.GUT), eingabe: "halb" };
  assert.equal(schluessel(l), "abcdea+");
  assert.equal(beantwortet(l), 2);
  const klein = umfangSetzen(l, 3);
  assert.equal(schluessel(klein), "abca+", "zwei beantwortet, die offene und was noch einmal kommt");
  assert.deepEqual([klein.eingabe, klein.stelle, klein.wv.folge.map((x) => x.id)], ["halb", 2, ["a:td", "b:td", "c:td", "a:td"]]);
  assert.equal(schluessel(umfangSetzen(l, 1)), "abca+", "die offene Karte bleibt immer");
  const gross = umfangSetzen(l, 100, [aufgabe("f")], "frei");
  assert.equal(schluessel(gross), "abcdea+f");
  assert.equal(gross.wv.folge.length, gross.aufgaben.length);
  assert.equal(gross.groesse, "frei");
  assert.equal(schluessel(bewerten({ ...gross, phase: "aufgedeckt" }, NOTEN.GUT)), "abcdea+f", "die Runde geht normal weiter");
  assert.equal(schluessel(umfangSetzen(lauf(["a"]), 2, [aufgabe("b"), aufgabe("c")])), "ab", "auch vor der ersten Antwort");
});

test("Größer wird die Runde nur aus dem Plan, und neue Karten nur bis zum Tageslimit", () => {
  const alt = { state: 2, last_review: 1, reps: 3 };
  const l = lauf(["a"]);                                  // a ist neu und noch offen
  const plan = { aufgaben: [aufgabe("b", { zustand: alt }), aufgabe("c"), aufgabe("d")] };   // heute zwei neue erlaubt
  assert.deepEqual(nochDazu(l, plan).map((a) => a.schluessel), ["b:td", "c:td"]);
  assert.deepEqual(nochDazu(lauf(["a", "b"]), { aufgaben: [aufgabe("a"), aufgabe("b")] }), []);
});

test("Heute geht es genau dort weiter, morgen mit der offenen Karte", () => {
  const ort = rundenOrt({});
  let l = bewerten({ ...neuerLauf({ aufgaben: ids.map((id) => aufgabe(id, { zustand: zustaende[id + ":td"] })) }, { danach: true, groesse: "gross" }), phase: "aufgedeckt" }, NOTEN.GUT);
  l = { ...l, eingabe: "angefangen" };
  const s = JSON.parse(JSON.stringify(rundeSchnappschuss({ id: "r1", ...ort, titel: "Abrufen", sitzung: l, ...l, zeit: JETZT })));
  const heute = rundeBeginnen(plan, { gespeichert: s, danach: true, zeit: JETZT + 60000 });
  assert.equal(heute.id, "r1");
  assert.deepEqual([heute.lauf.stelle, heute.lauf.eingabe, heute.lauf.groesse], [1, "angefangen", "gross"]);
  const morgen = rundeBeginnen(plan, { gespeichert: s, danach: true, zeit: JETZT + TAG });
  assert.equal(morgen.id, "r1");
  assert.deepEqual([morgen.lauf.stelle, morgen.lauf.eingabe, aktuelle(morgen.lauf).schluessel], [0, "angefangen", "b:td"]);
  assert.equal(morgen.lauf.aufgaben.length, 5);
});

test("Was inzwischen anderswo abgerufen wurde, fragt die alte Runde nicht noch einmal", () => {
  const l = neuerLauf({ aufgaben: ids.map((id) => aufgabe(id, { zustand: zustaende[id + ":td"] })) }, { danach: true });
  const s = rundeSchnappschuss({ id: "r1", ...rundenOrt({}), titel: "Abrufen", sitzung: l, ...l, zeit: JETZT });
  const inzwischen = { ...zustaende, "a:td": { ...zustaende["a:td"], last_review: JETZT + 1000 }, "c:td": { ...zustaende["c:td"], last_review: JETZT + 2000 } };
  const r = rundeBeginnen({ ...plan, zustaende: inzwischen }, { gespeichert: s, danach: true, zeit: JETZT + 5000 });
  assert.deepEqual(r.lauf.aufgaben.map((a) => a.schluessel), ["b:td", "d:td", "e:td", "f:td"]);
});

test("Neu geladen mitten in der Lösung: Die Uhr der Karte läuft weiter", () => {
  const auf = einschaetzen(lauf(["a", "b"]), 1, { danach: true, einTipp: true });
  const plan = { karten, zustaende: {}, stapelVon, faecher: [], groesse: "klein" };
  const uhren = (l, zeit, zustaende = {}) => rundeBeginnen({ ...plan, zustaende }, { danach: true, zeit,
    gespeichert: rundeSchnappschuss({ id: "r1", ...rundenOrt({}), sitzung: l, ...l, erinnert: 900, beginn: JETZT, zeit: JETZT + 1000 }) }).uhren;
  assert.deepEqual(uhren(auf, JETZT + 5000), { beginn: JETZT, erinnert: 900 });
  assert.equal(uhren(auf, JETZT - 5000).beginn, JETZT - 5000, "die Uhr des anderen Geräts geht vor");
  assert.deepEqual(uhren(lauf(["a", "b"]), JETZT + 5000), { beginn: null, erinnert: null }, "die Frage steht wieder neu da");
  assert.equal(uhren(auf, JETZT + 5000, { "a:td": { ...faellig("a"), last_review: JETZT + 2000 } }).beginn, null, "eine andere Karte");
});

test("Rundenende: Was zu schnell war, zählt nicht und steht auch so da", () => {
  const zustand = { "a:td": { ...faellig("a"), due: JETZT + 12 * TAG }, "b:td": { ...faellig("b"), due: JETZT + 12 * TAG }, "c:td": { ...faellig("c"), due: JETZT + 12 * TAG } };
  const vorher = { verbucht: { vorher: faellig("a"), zustand: {} } };
  const linien = rundenLinien([{ schluessel: "a:td", note: 3, zuSchnell: true }, { schluessel: "b:td", note: 3, ...vorher },
    { schluessel: "c:td", note: 1, zuSchnell: true }, { schluessel: "c:td", note: 3, ...vorher }], zustand, JETZT);
  assert.deepEqual(linien.map((l) => l.wann), ["nicht gezählt", "12 Tage", "12 Tage"], "kam sie danach richtig dran, gilt das");
});

test("„Hält“ und „fester“ gelten nur für gewertete Antworten, die in der Runde nie falsch waren", () => {
  const beginn = lerntagBeginn(JETZT), in30 = Object.fromEntries(ids.map((id) => [id + ":td", { ...faellig(id), due: beginn + 30 * TAG + 3600000 }]));
  const e = (id, note, mehr) => ({ schluessel: id + ":td", note, flag: "normal", verbucht: { vorher: faellig(id), zustand: {} }, ...mehr });
  const linien = rundenLinien([e("a", 1), e("a", 3), e("b", 3, { flag: "practice" }), e("c", 3), e("c", 3, { flag: "practice" }), e("d", 3), e("d", 1), e("e", 3, { zuSchnell: true })], in30, JETZT);
  assert.deepEqual(linien.map((l) => [l.haelt, l.tiefer]), [[false, false], [false, false], [true, true], [false, false], [false, false]]);
  assert.equal(tauchText(linien).satz, "Vier Karten, eine hält länger als zwei Wochen.");
  assert.equal(tauchText(linien.slice(0, 1)).satz, "Eine Karte abgerufen, bald kommt sie wieder.");
  assert.equal(tauchText(linien.slice(0, 2)).satz, "Zwei Karten abgerufen, bald kommen sie wieder.");
});

test("Startseite und groß: Aus dem Augenblick gilt nur, was zur selben offenen Karte gehört", () => {
  const nehmen = (gespeichert, mit, wahl = {}) => {
    const zeit = wahl.zeit ?? JETZT + 60000, plan = { karten, zustaende: wahl.zustaende || {}, stapelVon, faecher: [], groesse: "klein" };
    return mitAugenblick(rundeBeginnen(plan, { gespeichert, danach: true, zeit }), mit, { gespeichert, zeit });
  };
  const l = bewerten({ ...lauf(["a", "b", "c"]), phase: "aufgedeckt" }, NOTEN.GUT);
  const offen = { ...einschaetzen(l, 1, { danach: true, einTipp: true }), haken: [1] }, uhren = { beginn: JETZT, erinnert: 4000 };
  const s = rundeSchnappschuss({ id: "r1", ...rundenOrt({}), sitzung: offen, ...offen, haken: [], zeit: JETZT });
  const mit = { id: "r1", uhren, lauf: { ...offen, innehalten: { note: 1, ab: JETZT } } };
  const da = nehmen(s, mit);
  assert.deepEqual([aktuelle(da.lauf).schluessel, da.lauf.haken, da.lauf.innehalten?.note, da.uhren], ["b:td", [1], 1, uhren]);
  /* Am anderen Gerät ist b beantwortet, mit und ohne dessen Stand der Runde. */
  const dort = bewerten(offen, NOTEN.GUT), weiter = rundeSchnappschuss({ id: "r1", ...rundenOrt({}), sitzung: dort, ...dort, zeit: JETZT + 30000 });
  for (const x of [nehmen(weiter, mit), nehmen(s, mit, { zustaende: { "b:td": { ...faellig("b"), last_review: JETZT + 30000 } } })])
    assert.deepEqual([aktuelle(x.lauf).schluessel, x.lauf.phase, x.lauf.haken, x.uhren.erinnert], ["c:td", "tippen", [], null]);
  const morgen = nehmen(s, mit, { zeit: JETZT + 14 * 3600000 });
  assert.deepEqual([aktuelle(morgen.lauf).schluessel, morgen.lauf.phase, morgen.lauf.ergebnisse.length, morgen.uhren.erinnert], ["b:td", "tippen", 0, null]);
  assert.equal(nehmen(s, { ...mit, id: "r2" }).uhren.erinnert, null, "eine andere Runde");
  assert.equal(nehmen(s, null).lauf.stelle, 1);
});

test("Offene Runde, am anderen Gerät ging es weiter: Dort Beantwortetes fällt weg, Eigenes und die offene Karte bleiben", () => {
  const spaeter = JETZT + 60000, stand = (id, wann) => ({ ...faellig(id), last_review: wann });
  const ziehen = (mit, zustaende, gespeichert = null, zeit = spaeter) => rundeNachziehen({ karten, zustaende, stapelVon, faecher: [], groesse: "klein" }, { mit, gespeichert, danach: true, zeit });
  const schnapp = (l, zeit) => rundeSchnappschuss({ id: "r1", ...rundenOrt({}), sitzung: l, ...l, zeit });
  const offene = (x) => x.lauf.aufgaben.slice(x.lauf.stelle).map((a) => a.karte.id).join("");
  /* a ging hier daneben und kommt noch einmal; b liegt aufgedeckt da. */
  const nachA = bewerten({ ...lauf(["a", "b", "c", "d"]), phase: "aufgedeckt" }, NOTEN.NOCHMAL);
  const hier = { id: "r1", uhren: { beginn: JETZT }, lauf: { ...einschaetzen(nachA, 1, { danach: true, einTipp: true }), haken: [1] } };
  const eigen = { "a:td": stand("a", JETZT) };
  assert.equal(ziehen(hier, eigen), null, "die eigene Antwort ist keine fremde");

  const nurD = ziehen(hier, { ...eigen, "d:td": stand("d", JETZT + 9000) });
  assert.deepEqual([aktuelle(nurD.lauf).schluessel, nurD.lauf.phase, nurD.lauf.haken, nurD.weiter], ["b:td", "aufgedeckt", [1], false]);
  assert.ok(!offene(nurD).includes("d") && offene(nurD).includes("a"), offene(nurD));

  const nurB = ziehen(hier, { ...eigen, "b:td": stand("b", JETZT + 9000) });
  assert.deepEqual([nurB.lauf.phase, nurB.weiter, nurB.lauf.ergebnisse.length], ["tippen", true, 1]);
  assert.ok(!offene(nurB).includes("b") && offene(nurB).includes("a"), offene(nurB));

  /* Mit dem Schnappschuss von dort: Auch was dort daneben ging, kommt hier wieder. */
  const dort = bewerten({ ...nachA, phase: "aufgedeckt" }, NOTEN.NOCHMAL, { jetzt: JETZT + 9000 });
  const mitB = ziehen(hier, { ...eigen, "b:td": stand("b", JETZT + 9000) }, schnapp(dort, JETZT + 9001));
  assert.deepEqual([mitB.vonDort, mitB.weiter, mitB.lauf.stelle, mitB.lauf.ergebnisse.length, mitB.id], [true, true, 2, 2, "r1"]);
  assert.ok(offene(mitB).includes("b") && offene(mitB).includes("a"), offene(mitB));

  /* Kommt er erst danach, holt er nach, was fehlt, und die offene Karte bleibt aufgedeckt. */
  const spaetB = ziehen({ ...hier, lauf: { ...einschaetzen(nurB.lauf, 1, { danach: true, einTipp: true }), haken: [2] } }, { ...eigen, "b:td": stand("b", JETZT + 9000) }, schnapp(dort, JETZT + 9001));
  assert.deepEqual([aktuelle(nurB.lauf).schluessel, aktuelle(spaetB.lauf).schluessel, spaetB.lauf.phase, spaetB.lauf.haken, spaetB.weiter, spaetB.lauf.stelle], ["c:td", "c:td", "aufgedeckt", [2], false, 2]);
  assert.ok(offene(spaetB).includes("b"), offene(spaetB));

  /* Beide machten weiter: Der Schnappschuss kennt a nicht, also gilt die Runde von hier. */
  const ohneA = schnapp({ ...lauf(["a", "b", "c", "d"]) }, JETZT + 9001);
  assert.equal(ziehen(hier, eigen, ohneA), null);
  assert.equal(ziehen(hier, { ...eigen, "b:td": stand("b", JETZT + 9000) }, ohneA).vonDort, false);
  /* Nur angesehen, dort schon begonnen: Es geht die Runde von dort weiter. */
  const neu = ziehen({ id: null, uhren: {}, lauf: lauf(["a", "b", "c", "d"]) }, eigen, schnapp(nachA, JETZT + 1));
  assert.deepEqual([neu.id, neu.weiter, aktuelle(neu.lauf).schluessel], ["r1", true, "b:td"]);
});

test("Orte: Die Basis behält die Form gespeicherter Runden", () => {
  assert.deepEqual(rundenOrt({}), { basis: "|alle||", weg: "/abrufen/alle" });
  assert.deepEqual(rundenOrt({ fachId: "ma", stapelAuswahl: ["s1"], ganz: true }), { basis: "ma|||s1|ganz", weg: "/abrufen/ma/stapel/s1/ganz" });
  assert.equal(rundenOrt({ bruecke: ["a:td"] }).weg, "/abrufen/alle/bruecke/a%3Atd");
  assert.equal(rundenOrt({ faecherIds: ["ma", "de"] }).weg, "/abrufen/alle/faecher/ma,de");
});

test("Der Anker nimmt seine eigene begonnene Runde, nicht die eines Stapels und keine nur geöffnete", () => {
  let l = lauf(["a", "b"]);
  const nur = rundeSchnappschuss({ id: "0", ...rundenOrt({ faecherIds: ["ma"] }), titel: "x", sitzung: l, ...l, zeit: JETZT });
  assert.equal(rundeBegonnen(nur), false);
  assert.equal(ankerWeg([nur], JETZT), "/abrufen/alle");
  l = bewerten({ ...l, phase: "aufgedeckt" }, NOTEN.GUT);
  const s = (id, ort) => rundeSchnappschuss({ id, ...rundenOrt(ort), titel: "x", sitzung: l, ...l, zeit: JETZT });
  assert.equal(ankerWeg([s("1", { fachId: "ma", stapelAuswahl: ["s1"] })], JETZT), "/abrufen/alle");
  assert.equal(ankerWeg([s("1", { bruecke: ["a:td"] }), s("2", { faecherIds: ["ma"] })], JETZT), "/abrufen/alle/faecher/ma");
  assert.equal(ankerWeg(null, JETZT), "/abrufen/alle");
});

/* --------------------------------- Ende --------------------------------- */

test("Am Ende sinken genau die gekonnten Linien", () => {
  const beginn = lerntagBeginn(JETZT);
  const stand = (tage) => ({ ...faellig("x"), due: beginn + tage * TAG + 3600000 });
  const ergebnisse = [
    { schluessel: "a:td", note: 3, verbucht: { vorher: faellig("a"), zustand: {} } },
    { schluessel: "b:td", note: 1, verbucht: { vorher: faellig("b"), zustand: {} } },
    { schluessel: "b:td", note: 3, verbucht: { vorher: {}, zustand: {} } },
    { schluessel: "c:td", note: 1, verbucht: { vorher: faellig("c"), zustand: {} } },
  ];
  const linien = rundenLinien(ergebnisse, { "a:td": stand(18), "b:td": stand(2), "c:td": faellig("c") }, JETZT);
  assert.deepEqual(linien.map((l) => [l.alt, l.neu, l.tiefer]), [[0, 18, true], [0, 2, false], [0, 0, false]], "b war in dieser Runde falsch");
  const neu = rundenLinien([{ schluessel: "a:td", note: 3, verbucht: { vorher: null, zustand: {} } }], { "a:td": { ...faellig("a"), due: JETZT + 600000 } }, JETZT);
  assert.deepEqual([neu[0].alt, neu[0].wann, neu[0].tiefer], [-1, "10 Min.", false], "in zehn Minuten wieder da heißt nicht fester");
  assert.deepEqual([0, 1, 18, 163, 400].map(tageKurz), ["heute noch", "1 Tag", "18 Tage", "5 Monate", "1,1 Jahre"]);
});

test("Ein Termin in Worten: Minuten, heute noch, Tage nach Lerntagen", () => {
  const in_ = (ms) => terminKurz(JETZT + ms, JETZT);
  assert.deepEqual([60000, 6 * 60000, 10 * 60000, 5 * 3600000, TAG, 18 * TAG, 163 * TAG, -TAG, 0].map(in_),
    ["1 Min.", "6 Min.", "10 Min.", "heute noch", "1 Tag", "18 Tage", "5 Monate", "heute noch", "heute noch"]);
  const linien = rundenLinien([{ schluessel: "a:td", note: 1 }, { schluessel: "b:td", note: 3 }, { schluessel: "c:td", note: 3 }],
    { "a:td": { ...faellig("a"), due: JETZT + 9.4 * 60000 }, "b:td": { ...faellig("b"), due: JETZT + 12 * TAG }, "c:td": neuerZustand("c", "td", "s1", "ma", JETZT) }, JETZT);
  assert.deepEqual(linien.map((l) => l.wann), ["10 Min.", "12 Tage", "noch neu"]);
});

test("Unter der Note steht, wann die Karte wirklich wiederkommt, das Nähere zuerst", () => {
  const aufgaben = ["a", "b", "c", "d", "e"].map((id) => ({ karte: { id, setId: "s1", term: "F", definition: "A" }, stapel, richtung: "td", fachId: "ma", schluessel: id + ":td" }));
  const opt = { danach: true, zeitMs: 4000, stapelMs: 8000, referenzMs: 8000, jetzt: JETZT, werte: werteFuer(true) };
  const stand = { ...faellig("a"), due: JETZT + 19 * TAG }, lauf = neuerLauf({ aufgaben }, { danach: true });
  const sagt = (l, note, termin, mehr) => wannUnterNote(l, note, { termin, stand, opt: { ...opt, ...mehr } });

  assert.deepEqual([sagt(lauf, 1, 60000), sagt(lauf, 3, 600000), sagt(lauf, 3, 19 * TAG)], [["am Ende"], ["10 Min."], ["19 Tage"]]);
  assert.deepEqual(sagt(lauf, 3, 19 * TAG, { zeitMs: 20000 }), ["am Ende", "19 Tage"], "langsam, aber richtig: in dieser Runde und dann am Termin");

  /* Beim vierten „Nochmal“ kommt sie in dieser Runde nicht mehr. */
  let l = lauf, gefragt = 0;
  while (gefragt < 3) { const dran = aktuelle(l).schluessel === "a:td"; if (dran) { assert.deepEqual(sagt(l, 1, 60000).length, 1); gefragt += 1; } l = nachBewertung(l, dran ? 1 : 3, opt); }
  while (aktuelle(l).schluessel !== "a:td") l = nachBewertung(l, 3, opt);
  assert.deepEqual(sagt(l, 1, 60000), ["heute noch"]);
  assert.ok(nachBewertung(l, 1, opt).fertig);

  /* Der zweite Durchgang einer langsamen Karte ist Übung: Der Termin bleibt. */
  let zweiter = nachBewertung(lauf, 3, { ...opt, zeitMs: 20000 });
  while (aktuelle(zweiter).schluessel !== "a:td") zweiter = nachBewertung(zweiter, 3, opt);
  assert.deepEqual(sagt(zweiter, 3, 40 * TAG), ["19 Tage"]);
});

/* Die Auskunft auf dem Knopf gegen das, was dann geschieht: Die Runde läuft in
   üblichem Tempo mit „Gut“ weiter, bis die Karte wiederkommt oder die Runde endet. */
test("„in 8 Karten“, „am Ende“ und „1 Min.“ auf dem Knopf treffen ein", () => {
  const viele = Array.from({ length: 30 }, (_, i) => ({ karte: { id: "k" + i, setId: "s1", term: "F", definition: "A" }, stapel, richtung: "td", fachId: "ma", schluessel: "k" + i + ":td" }));
  const gesehen = new Set();
  for (const spaet of [true, false]) for (const stapelMs of [1500, 2500, 5000, 8000, 12000, 20000, 45000]) for (const n of [1, 2, 4, 6, 9, 14, 25]) for (const langsam of [false, true]) {
    const werte = werteFuer(spaet), tempo = stapelMs + werte.NACH_AUFDECKEN_MS;
    const opt = { danach: true, zeitMs: stapelMs, stapelMs, referenzMs: stapelMs, jetzt: JETZT, werte };
    const l = neuerLauf({ aufgaben: viele.slice(0, n) }, { danach: true });
    for (const note of [1, 2, 3, 4]) {
      const eigen = { ...opt, zeitMs: langsam ? stapelMs * 2 : stapelMs }, sagt = wiederInRunde(l, note, eigen);
      let zeit = JETZT, x = nachBewertung(l, note, eigen), dazwischen = 0;
      while (!x.fertig && aktuelle(x).schluessel !== "k0:td") { zeit += tempo; dazwischen += 1; x = nachBewertung(x, 3, { ...opt, jetzt: zeit }); }
      const wo = [note, n, stapelMs, spaet, langsam].join("/") + ": " + sagt;
      gesehen.add(String(sagt).replace(/\d+/, "N"));
      if (sagt === null) { assert.ok(x.fertig, wo); continue; }
      assert.ok(!x.fertig, wo);
      if (sagt === "gleich") assert.equal(dazwischen, 0, wo);
      else if (sagt === "am Ende") assert.equal(x.stelle, x.aufgaben.length - 1, wo);
      else if (sagt.endsWith("Karten")) assert.equal(sagt, "in " + dazwischen + " Karten", wo);
      else assert.ok(zeit - JETZT >= werte.ZEIT_FALSCH_MS && zeit - JETZT < werte.ZEIT_FALSCH_MS + tempo && sagt === "1 Min.", wo + " nach " + (zeit - JETZT) + " ms");
    }
  }
  assert.deepEqual([...gesehen].sort(), ["N Min.", "am Ende", "gleich", "in N Karten", "null"]);
});

/* Zufällige Runden: bewerten, herausnehmen, vergrößern, verkleinern, in jeder
   Reihenfolge. Fester Anfang, damit ein Fehler sich wiederholen lässt. */
test("Was auch geschieht: Aufgaben und Folge bleiben beieinander, Falsches kommt wieder, die Runde endet", () => {
  let z = 20261223;
  const zufall = () => { z = (z * 1103515245 + 12345) % 2147483648; return z / 2147483648; };
  const viele = Array.from({ length: 40 }, (_, i) => ({ karte: { id: "k" + i, setId: "s1", term: "F" + i, definition: "A" + i },
    stapel, richtung: "td", fachId: "ma", schluessel: "k" + i + ":td" }));
  for (let runde = 0; runde < 600; runde++) {
    const werte = werteFuer(zufall() < 0.5), n = 1 + Math.floor(zufall() * 14);
    let l = neuerLauf({ aufgaben: viele.slice(0, n) }, { danach: true }), uhr = JETZT, schritte = 0;
    const heraus = new Set(), umfang = zufall() < 0.4;
    while (!l.fertig) {
      assert.ok(++schritte < 400, "Runde " + runde + " endet nicht");
      const wurf = zufall(), a = aktuelle(l);
      assert.ok(a, "Runde " + runde + ": an der Stelle steht nichts");
      if (wurf < 0.05) { l = karteHeraus(l, a.karte.id, { danach: true }); heraus.add(a.schluessel); }
      else if (wurf < 0.1 && umfang) l = umfangSetzen(l, 1 + Math.floor(zufall() * 25), viele.filter((x) => !heraus.has(x.schluessel) && !l.aufgaben.some((y) => y.schluessel === x.schluessel)));
      else {
        const note = zufall() < 0.35 ? NOTEN.NOCHMAL : NOTEN.GUT;
        uhr += zufall() * 90000;
        l = nachBewertung(l, note, { danach: true, zeitMs: zufall() * 30000, stapelMs: 5000, referenzMs: 5000, jetzt: uhr, werte });
        const vor = l.aufgaben.slice(l.stelle);
        if (note === NOTEN.NOCHMAL && !l.wv.problem.includes(a.schluessel))
          assert.ok(vor.some((x) => x.schluessel === a.schluessel), "Runde " + runde + ": Falsches kommt nicht wieder");
        if (!l.fertig && vor.some((x) => x.schluessel !== a.schluessel)) assert.notEqual(vor[0].schluessel, a.schluessel, "Runde " + runde + ": zweimal hintereinander");
      }
      if (l.wv) assert.deepEqual(l.aufgaben.map((x) => x.schluessel), l.wv.folge.map((x) => x.id), "Runde " + runde);
      assert.ok(l.aufgaben.slice(l.fertig ? l.aufgaben.length : l.stelle).every((x) => !heraus.has(x.schluessel)), "Herausgenommenes bleibt draußen");
    }
  }
});

test("Nur bis zur Klausur: Nach ihr nennt weder der Knopf noch der Stapel einen Termin", () => {
  const karte = { id: "a", setId: "s1", term: "F", definition: "A", zweck: "klausur", zweckKlausur: "k1" }, fach = { id: "ma", klausuren: [{ id: "k1", datum: JETZT + 5 * TAG }] };
  const ende = endeDerKarte(karte, fach), opt = { danach: true, zeitMs: 4000, stapelMs: 8000, referenzMs: 8000, jetzt: JETZT, werte: werteFuer(true) };
  assert.equal(ende, JETZT + 6 * TAG);
  assert.equal(endeDerKarte({ ...karte, zweck: "abi" }, fach), Infinity);
  assert.equal(endeDerKarte(karte, { id: "ma", klausuren: [] }), Infinity, "ohne Klausur bleibt die Karte im Plan");
  const lauf = neuerLauf({ aufgaben: [{ karte, stapel, richtung: "td", fachId: "ma", schluessel: "a:td" }] }, { danach: true });
  const sagt = (tage) => wannUnterNote(lauf, 3, { termin: tage * TAG, stand: faellig("a"), opt, ende });
  assert.deepEqual([sagt(4), sagt(19)], [["4 Tage"], ["nicht mehr"]]);
  const stand = { ...faellig("a"), due: JETZT + 19 * TAG };
  assert.equal(rundenLinien([{ schluessel: "a:td", note: 3 }], { "a:td": stand }, JETZT, () => ende)[0].wann, "nicht mehr");
  assert.equal(stapelStand([karte], { "a:td": stand }, stapel, JETZT, fach).naechste, null);
  assert.equal(stapelStand([{ ...karte, zweck: "abi" }], { "a:td": stand }, stapel, JETZT, fach).naechste, stand.due);
});
