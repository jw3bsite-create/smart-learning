/* Die Fächer: Karten, Brieftasche und Ausblick (core/faecherseite.js). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { ausblick, brieftasche, fachAngabe, fachPunkteStand, infoText, lageSatz, rechtsText, namenMass, zugWeg, SCHRITT, SCHRITT_ENG } from "../src/core/faecherseite.js";
import { heuteAnstehend } from "../src/core/warteschlange.js";

const TAG = 86400000;
const zeit = new Date(2026, 11, 22, 12).getTime();
const mathe = { id: "m", name: "Mathe", neuProTag: 5, zielRetention: 0.9 };
const faecher = [mathe, { id: "d", name: "Deutsch", neuProTag: 5, zielRetention: 0.9 }];
const stapel = [{ id: "a", title: "A", subjectId: "m" }, { id: "b", title: "B", subjectId: "m" }, { id: "x", title: "X", subjectId: "d" },
  { id: "r", title: "R", subjectId: "m", ruht: { seit: zeit - TAG, tage: 30 } }];
const karte = (id, setId, mehr = {}) => ({ id, setId, term: id, definition: id, order: 1, ...mehr });
const karten = [karte("a1", "a"), karte("a2", "a"), karte("b1", "b"), karte("x1", "x"), karte("r1", "r")];
const kartenVon = (id) => karten.filter((k) => k.setId === id);
const z = (tage, stability) => ({ due: zeit + tage * TAG, stability, difficulty: 5, reps: 3, lapses: 0, state: 2, last_review: zeit - 3 * TAG, eingefuehrt: zeit - 9 * TAG });
const zustaende = { "a1:td": z(-1, 5), "a2:td": z(4, 12), "b1:td": z(9, 60), "x1:td": z(-1, 5), "r1:td": z(1, 40) };

test("Die Karte zählt nur ihr Fach und nennt dieselbe Zahl wie das Abrufen", () => {
  const a = fachAngabe({ fach: mathe, stapel, kartenVon, zustaende, faecher, zeit });
  const wie = heuteAnstehend({ karten, zustaende, stapelVon: (id) => stapel.find((s) => s.id === id), faecherVon: () => faecher, fach: mathe, zeit });
  assert.deepEqual([a.heute, a.faellig, a.neu], [wie.gesamt, wie.faellig, wie.neu]);
  assert.deepEqual([a.stapel, a.zahl, a.heute], [3, 4, 1]);
  assert.equal(a.sitzt, 3 / 4);
  /* Ein ruhender Stapel hat keinen nächsten Termin. */
  assert.equal(a.naechste, zeit + 4 * TAG);
});

test("Ein leeres Fach hat keinen Anteil und keine Zahl", () => {
  const a = fachAngabe({ fach: { id: "l", name: "Leer" }, stapel, kartenVon, zustaende, faecher, zeit });
  assert.deepEqual([a.zahl, a.heute, a.sitzt, rechtsText(a), infoText(a)], [0, 0, null, "Noch leer", "Noch kein Stapel"]);
});

test("Rechts steht die nahe Klausur, sonst was heute wartet", () => {
  assert.equal(rechtsText({ tage: 23, faellig: 5, neu: 0, zahl: 9 }), "Klausur in 23 Tagen");
  assert.equal(rechtsText({ tage: 1, faellig: 5, neu: 0, zahl: 9 }), "Klausur morgen");
  assert.equal(rechtsText({ tage: 60, faellig: 5, neu: 2, zahl: 9 }), "5 fällig, 2 neu");
  assert.equal(rechtsText({ tage: null, faellig: 0, neu: 0, zahl: 9 }), "");
  assert.equal(infoText({ tage: 23, stapel: 1, zahl: 1 }), "Klausur in 23 Tagen, Ein Stapel, eine Karte");
});

test("Die Zahl steht nur neben den Namen, wenn überall beides hinpasst, und kein Name wird abgeschnitten", () => {
  assert.deepEqual(namenMass([{ name: 150, zahl: 120 }, { name: 100, zahl: 120 }], 332), { unten: false, eng: [1, 1] });
  assert.deepEqual(namenMass([{ name: 260, zahl: 60 }, { name: 100, zahl: 120 }], 332), { unten: true, eng: [1, 1] });
  assert.deepEqual(namenMass([{ name: 320, zahl: 0 }, { name: 100, zahl: 120 }], 332), { unten: false, eng: [0.9, 1] }, "ohne Zahl stört ein langer Name niemanden");
  assert.deepEqual(namenMass([{ name: 900, zahl: 10 }, { name: 0, zahl: 0 }], 332), { unten: true, eng: [0.8, 1] });
});

test("Punkte: laufendes Halbjahr zuerst, sonst das jüngste davor", () => {
  const n = (id, halbjahr, punkte) => ({ id, subjectId: "m", halbjahr, name: "Mathe",
    leistungen: punkte === null ? [] : [{ id: id + "l", art: "schriftlich", punkte, gewicht: 1 }] });
  const notenfaecher = [n("n1", "12.1", 9), n("n2", "12.2", null)];
  assert.equal(fachPunkteStand({ notenfaecher, fachId: "m", halbjahr: "12.1" }).punkte, 9);
  const zwei = fachPunkteStand({ notenfaecher, fachId: "m", halbjahr: "12.2" });
  assert.deepEqual([zwei.punkte, zwei.notenfachId], [9, "n2"]);
  assert.equal(fachPunkteStand({ notenfaecher, fachId: "d", halbjahr: "12.1" }).punkte, null);
});

test("Punkte ohne Verknüpfung gehören zum Fach mit demselben Namen", () => {
  const leistungen = [{ id: "l", art: "schriftlich", punkte: 11, gewicht: 1 }];
  const stand = (n, fachId = "m") => fachPunkteStand({ faecher, notenfaecher: [{ id: "n1", halbjahr: "12.1", leistungen, ...n }], fachId, halbjahr: "12.1" });
  assert.deepEqual(stand({ fach: " mathe ", subjectId: null }), { punkte: 11, ziel: null, notenfachId: "n1" });
  assert.equal(stand({ fach: "Mathe", subjectId: "gibtsnichtmehr" }).punkte, 11);
  assert.equal(stand({ fach: "Mathe", subjectId: "d" }).punkte, null, "die Verknüpfung sticht den Namen");
  assert.equal(stand({ fach: "Mathe", subjectId: "d" }, "d").punkte, 11);
});

test("Je Halbjahr gilt das verknüpfte Fach, der gleiche Name nur, wenn es keines gibt", () => {
  const lern = [{ id: "i", name: "Informatik", farbe: "#123456" }];
  const n = (id, halbjahr, fach, subjectId, punkte) => ({ id, halbjahr, fach, subjectId, leistungen: punkte === null ? [] : [{ id: "l", art: "schriftlich", punkte, gewicht: 1 }] });
  const stand = (notenfaecher, halbjahr = "12.2") => fachPunkteStand({ faecher: lern, notenfaecher, fachId: "i", halbjahr });
  const gleicherName = n("a", "12.2", "Informatik", null, 5), verknuepft = n("b", "12.2", "IT", "i", 12);
  assert.deepEqual(stand([gleicherName, verknuepft]), { punkte: 12, ziel: null, notenfachId: "b" });
  assert.deepEqual(stand([verknuepft, gleicherName]), { punkte: 12, ziel: null, notenfachId: "b" });
  /* In 12.1 gibt es kein verknüpftes, dort zählt der Name weiter. */
  const davor = n("c", "12.1", "Informatik", null, 9);
  assert.equal(stand([davor, gleicherName, verknuepft], "12.1").punkte, 9);
  assert.deepEqual(stand([davor, gleicherName, { ...verknuepft, leistungen: [] }]), { punkte: 9, ziel: null, notenfachId: "b" },
    "auch ohne Punkte ist das verknüpfte das Fach des Halbjahres");
});

test("Die Karten rücken zusammen, erst danach wird gescrollt", () => {
  assert.deepEqual(brieftasche({ anzahl: 6, platz: 560 }), { schritt: SCHRITT, letzte: 92, hoehe: 532, scrollt: false });
  const eng = brieftasche({ anzahl: 8, platz: 560 });
  assert.ok(eng.schritt < SCHRITT && eng.schritt > SCHRITT_ENG && !eng.scrollt, JSON.stringify(eng));
  const viele = brieftasche({ anzahl: 14, platz: 560 });
  assert.ok(viele.schritt === SCHRITT_ENG && viele.scrollt);
  assert.ok(brieftasche({ anzahl: 14, platz: 560, unten: true }).schritt > SCHRITT_ENG, "zwei Zeilen brauchen mehr Platz");
  assert.equal(brieftasche({ anzahl: 1, platz: 560 }).hoehe, 92);
  /* Größere Schrift braucht mehr Abstand. */
  assert.ok(brieftasche({ anzahl: 14, platz: 560, gr: 1.14 }).schritt > SCHRITT_ENG);
});

test("Der Zug wird nach 150 Punkten zäh und geht nie nach unten", () => {
  assert.deepEqual([zugWeg(-20), zugWeg(100), zugWeg(250)], [0, 100, 180]);
});

test("Ausblick: heute ist die Zahl von überall, Klausuren stehen am Tag", () => {
  const mit = [{ ...mathe, klausuren: [{ id: "k", name: "K", datum: new Date(2026, 11, 26).getTime(), ordnerIds: [], stapelIds: [] }] }];
  const t = ausblick({ zustaende: Object.values(zustaende), faecher: mit, offen: { gesamt: 7, faellig: 5, neu: 2 }, tage: 14, zeit });
  assert.equal(t.length, 14);
  assert.deepEqual([t[0].zahl, t[0].text], [7, "Heute, 5 fällig, 2 neu"]);
  assert.equal(ausblick({ zustaende: [], offen: { gesamt: 0, faellig: 0, neu: 0 }, zeit })[0].text, "Heute, nichts");
  assert.equal(t[1].text, "Morgen, eine Karte");
  assert.equal(t[4].text, "Samstag, eine Karte, Klausur in Mathe");
  assert.equal(t[8].text, "Mittwoch, 30.12., nichts");
  assert.deepEqual(t.slice(0, 3).map((x) => x.kurz), ["Di", "Mi", "Do"]);
});

test("Der Satz zur Lage steht nur, wenn etwas liegen blieb", () => {
  assert.equal(lageSatz({ gesamt: 9, ueberfaellig: 0 }), "");
  assert.equal(lageSatz({ gesamt: 9, ueberfaellig: 4 }), "4 davon warten schon länger.");
  assert.equal(lageSatz({ gesamt: 90, ueberfaellig: 60, portion: 40, heute: 40, rest: 50 }), "Davon genügen heute 40. Neue Karten warten, bis der Rückstand kleiner ist.");
  assert.equal(lageSatz({ gesamt: 50, ueberfaellig: 20, portion: 40, heute: 0, rest: 50 }), "Genug für heute. Neue Karten warten, bis der Rückstand kleiner ist.", "die Tagesportion ist geschafft");
  assert.equal(lageSatz({ gesamt: 50, neu: 3, ueberfaellig: 20, portion: 40, heute: 0, rest: 50 }), "Genug für heute.");
  assert.equal(lageSatz({ gesamt: 90, neu: 3, ueberfaellig: 60, portion: 40, heute: 40, rest: 50 }), "Davon genügen heute 40.", "in den übrigen Fächern kommen neue");
});
