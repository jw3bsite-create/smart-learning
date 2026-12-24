/* Fortschritt und Einschätzung (core/rueckblick.js). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { abstandName, behalten, einschaetzung, gefuehlText, jahrText, raumText, raumZeit, reiheText, rueckblick, standText, stapelStaende, tageszeile, wasSitzt, zuletztGeuebt } from "../src/core/rueckblick.js";
import { aufHundert, lerntagBeginn, tagesSchluessel, zeitLang } from "../src/core/util.js";

const TAG = 86400000;
const jetzt = new Date(2026, 11, 1, 15, 0).getTime();   // Dienstag, 1. Dezember, 15 Uhr
const heute = lerntagBeginn(jetzt);

test("Rückblick: vierzehn Lerntage, Abrufe nur aus dem Abrufweg", () => {
  const reviews = [
    { zeit: heute + 3600e3, flag: "normal" }, { zeit: heute + 3700e3, flag: "normal" },
    { zeit: heute + 3800e3, flag: "practice" }, { zeit: heute + 3900e3, flag: "normal", deleted: true },
    { zeit: heute - 1000, flag: "normal" },              // 3:59 Uhr: noch gestern
    { zeit: heute - 14 * TAG - 1000, flag: "normal" },   // vor dem Fenster
  ];
  const bloecke = [{ beginn: heute + 60e3, sekunden: 600, art: "lernen" }, { beginn: heute + 120e3, sekunden: 60, art: "erstellen" },
    { beginn: heute - 5000e3, sekunden: 1200, art: "lernen" }];
  const r = rueckblick(bloecke, reviews, "tag", jetzt);
  assert.equal(r.length, 14);
  assert.deepEqual(r.slice(-2).map((x) => [x.abrufe, x.lernen, x.laenge]), [[1, 1200, 1], [2, 600, 0.5]]);
  assert.equal(raumText(r[13]), "2 Abrufe, 1 Min. an Karten geschrieben");
  assert.equal(raumText(r[0]), "Nichts gelernt");
  assert.equal(r.reduce((n, x) => n + x.abrufe, 0), 3);
  assert.equal(rueckblick(bloecke, reviews, "monat", jetzt).length, 12);
  assert.equal(rueckblick(null, [], "tag", jetzt).length, 14);   // Zeiten noch nicht geladen
  assert.equal(jahrText(bloecke, jetzt), "Dieses Jahr 30 Min. gelernt und 1 Min. an Karten geschrieben.");
  assert.equal(jahrText([], jetzt), "");
});

test("Nach einem einzigen Abruf steht „unter 1 Min.“, ohne jede Antwort „0 Min.“", () => {
  /* Unter fünf Sekunden legt die Stoppuhr keinen Block an, auf der Startseite misst sie gar nicht. */
  const r = rueckblick([], [{ zeit: heute + 60e3, flag: "normal" }, { zeit: heute - 3600e3, flag: "practice" }, { zeit: heute - TAG - 1000, flag: "implausible" }], "tag", jetzt);
  assert.deepEqual(r.slice(-3).map((x) => [raumZeit(x), raumText(x)]), [["0 Min.", "Nichts gelernt"], ["unter 1 Min.", "Nur geübt"], ["unter 1 Min.", "1 Abruf"]]);
  assert.equal(raumZeit(rueckblick([{ beginn: heute + 60e3, sekunden: 600, art: "lernen" }], [], "tag", jetzt)[13]), "10 Min.");
  assert.equal(raumZeit(rueckblick([{ beginn: heute + 60e3, sekunden: 600, art: "erstellen" }], [], "tag", jetzt)[13]), "0 Min.", "Karten schreiben ist kein Lernen");
  assert.equal(jahrText([{ beginn: heute, sekunden: 600, art: "erstellen" }], jetzt), "Dieses Jahr 10 Min. an Karten geschrieben.");
  assert.equal(jahrText([{ beginn: heute, sekunden: 600, art: "lernen" }], jetzt), "Dieses Jahr 10 Min. gelernt.");
});

test("Tageszeile: beginnt am ersten Lerntag, zeigt aber mindestens vier Wochen", () => {
  const jeTag = new Map([[tagesSchluessel(jetzt), 20], [tagesSchluessel(jetzt - 2 * TAG), 6]]);
  const t = tageszeile(jeTag, { pensum: 15, mindest: 5, jetzt });
  assert.equal(t.length, 28);
  assert.deepEqual([t[27].laenge, t[27].text], [1, "Dienstag, 1. Dezember, 20 Abrufe"]);
  assert.match(t[25].text, /6 Abrufe, Tag gehalten$/);
  assert.match(t[26].text, /, nichts$/);
  jeTag.set(tagesSchluessel(jetzt - 60 * TAG), 3);
  assert.equal(tageszeile(jeTag, { pensum: 15, mindest: 5, jetzt }).length, 61);
  assert.equal(tageszeile(new Map(), { pensum: 15, mindest: 5, jetzt }).length, 28);
});

test("Tage in Folge: was heute noch fehlt, längste Reihe, Ruhetage", () => {
  const s = { laenge: 3, heuteAbrufe: 2, fehlendHeute: 13, ruhetageUebrig: 1 };
  const opt = { pensum: 15, mindest: 5, beste: 9 };
  assert.equal(reiheText(s, opt), "Heute 2 von 15, ab 5 zählt der Tag. Deine längste Reihe waren 9 Tage. Ein Ruhetag ist diesen Monat noch frei.");
  assert.match(reiheText({ ...s, heuteGeschafft: true, ruhetageUebrig: 0 }, { ...opt, beste: 3 }), /^Heute ist geschafft\. Die Ruhetage sind/);
  assert.match(reiheText({ ...s, heuteGehalten: true }, opt), /^Heute ist gehalten, bis zum vollen Tag fehlen 13\./);
});

test("Einschätzung: vor und nach dem Antworten werden nie gemischt", () => {
  const r = (konfidenz, bewertung, tage, mehr = {}) => ({ zeit: jetzt - tage * TAG, flag: "normal", konfidenz, bewertung, subjectId: "f", ...mehr });
  const danach = { massnahmen: ["m2"] };
  const alle = [r(1, 3, 1, danach), r(1, 1, 1, danach), r(3, 1, 1, danach), r(1, 3, 40), r(1, 3, 40), { ...r(1, 3, 1), flag: "practice" }, { ...r(1, 3, 1), flag: "implausible" }];
  const e = einschaetzung(alle, { jetzt });
  assert.deepEqual([e.teil, e.beide, e.gesamt, e.treffer], ["danach", true, 3, 0.5]);
  assert.deepEqual(e.jeFach, [{ id: "f", treffer: 0.5, sicher: 2 }]);
  assert.deepEqual([e.geuebt, e.durchgeklickt, e.entwicklung], [1, 1, null]);
  assert.equal(einschaetzung(alle, { jetzt, wahl: "davor" }).treffer, 1);
  assert.equal(einschaetzung([], { jetzt }).treffer, null);
  const viele = [...Array(6)].flatMap((_, i) => [r(1, i ? 3 : 1, 2, danach), r(1, i > 2 ? 3 : 1, 50, danach)]);
  assert.deepEqual(einschaetzung(viele, { jetzt }).entwicklung, { frueher: 0.5, jetzt: 1 - 1 / 6 });
  assert.match(gefuehlText(0.95), /Verlass/);
  assert.match(gefuehlText(0.5), /sicherer, als du bist/);
});

test("Behalten zeigt nur Abstände mit genug Antworten", () => {
  const karte = (id, tage) => [{ cardId: id, zeit: jetzt - 100 * TAG, flag: "normal", bewertung: 3 }, { cardId: id, zeit: jetzt - (100 - tage) * TAG, flag: "normal", bewertung: id === "a" ? 1 : 3 }];
  const k = behalten([...karte("a", 6), ...karte("b", 6), ...karte("c", 6), ...karte("d", 25)]);
  assert.deepEqual(k.map((x) => [x.tage, Math.round(x.quote * 100)]), [[7, 67]]);
  assert.deepEqual([1, 7, 30, 90, 365].map((t) => abstandName(t).kurz), ["1 Tag", "7 Tage", "1 Monat", "3 Monate", "1 Jahr"]);
});

test("Was sitzt: Die vier Stufen ergeben zusammen jede Abfrage im Plan und genau hundert Prozent", () => {
  const stapel = [{ id: "a", subjectId: "f", termLang: "de" }, { id: "ruht", subjectId: "f", ruht: { seit: 1, tage: 9 } }, { id: "los", subjectId: null }];
  const stapelVon = (id) => stapel.find((s) => s.id === id) || null;
  const karte = (id, setId = "a", mehr = {}) => ({ id, setId, term: "x", definition: "y", ...mehr });
  const karten = [karte("neu1"), karte("neu2"), karte("neu3"), karte("neu4", "a", { art: "cloze", term: "{{eins}} und {{zwei}}" }), karte("auf"), karte("ver"), karte("fest"),
    karte("r", "ruht"), karte("l", "los"), karte("weg", "a", { nichtRelevant: true })];
  const z = (stability) => ({ reps: 3, state: 2, stability });
  const zustaende = { "auf:td": z(2), "ver:td": z(12), "fest:td": z(90), "geloescht:td": z(90), "weg:td": z(90), "r:td": z(90) };
  const s = wasSitzt(karten, zustaende, stapelVon);
  assert.equal(s.gesamt, 8, "acht Abfragen: die Lücken zählen einzeln, Ruhendes, Abgehaktes und Fachloses nicht");
  assert.deepEqual(s.stufen.map((x) => [x.name, x.anzahl]), [["Ungesehen", 5], ["Im Aufbau", 1], ["Vertraut", 1], ["Fest", 1]]);
  assert.equal(s.stufen.reduce((n, x) => n + x.anzahl, 0), s.gesamt);
  assert.equal(s.stufen.reduce((n, x) => n + x.prozent, 0), 100, "einzeln gerundet wären es 102");
  assert.deepEqual(wasSitzt([], {}, stapelVon).stufen.map((x) => x.anzahl + x.prozent), [0, 0, 0, 0]);
});

test("Anteile nach dem größten Rest ergeben immer hundert", () => {
  assert.deepEqual(aufHundert([1, 1, 1]), [34, 33, 33]);
  assert.deepEqual(aufHundert([597, 53, 60, 45]), [79, 7, 8, 6]);
  assert.deepEqual(aufHundert([0, 0, 0]), [0, 0, 0]);
  assert.deepEqual(aufHundert([0, 999, 1]), [0, 100, 0]);
  for (let i = 1; i < 300; i += 1) assert.equal(aufHundert([i, (i * 7) % 31, (i * i) % 53, 0]).reduce((a, b) => a + b, 0), 100, "bei " + i);
});

test("Je Stapel steht, wie viele Karten fest und wie viele vertraut sind", () => {
  const karte = (id, setId, mehr = {}) => ({ id, setId, term: "x", definition: "y", ...mehr });
  const z = (stability) => ({ reps: 3, state: 2, stability });
  const stapel = [{ id: "viel", title: "B" }, { id: "leer", title: "L" }, { id: "beide", title: "C", richtungen: ["td", "dt"] }, { id: "fest", title: "A" }, { id: "aufgaben", title: "D" }];
  const karten = new Map([["viel", ["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((id) => karte("v" + id, "viel")).concat(karte("weg", "viel", { nichtRelevant: true }))],
    ["beide", [karte("b1", "beide"), karte("b2", "beide")]], ["fest", [karte("f1", "fest"), karte("f2", "fest")]], ["aufgaben", [karte("g", "aufgaben", { art: "aufgabe" })]]]);
  const zustaende = { ...Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8].map((i) => ["v" + i + ":td", z(12)])), "weg:td": z(90),
    "b1:td": z(90), "b1:dt": z(12), "b2:td": z(90), "b2:dt": z(90), "f1:td": z(90) };
  const l = stapelStaende(stapel, karten, zustaende);
  assert.deepEqual(l.map((s) => [s.stapel.id, standText(s)]), [["beide", "1 von 2 fest, 1 vertraut"], ["fest", "1 von 2 fest"], ["viel", "0 von 9 fest, 8 vertraut"]],
    "je Karte zählt die schwächere Richtung, das Festeste steht oben; ohne Karten und nur mit Aufgaben fehlt der Stapel");
});

test("zuletzt geübt: Gelöschtes in je einer Zeile, Runden im Abrufen beim Fach", () => {
  const s = (id, setId, zeit, subjectId) => ({ id, setId, zeit, subjectId });
  const wo = { stapelVon: (id) => (id === "a" ? { title: "A" } : null), fachVon: (id) => (id === "m" ? { name: "Mathe" } : null) };
  const zeilen = zuletztGeuebt([s("1", "a", 1), s("2", "x", 2), s("3", "a", 4), s("4", "y", 3), s("5", "x", 5),
    s("6", null, 6, "m"), s("7", null, 7, null), s("8", null, 8, "weg"), s("9", null, 0, "weg")], wo);
  assert.deepEqual(zeilen.map((z) => [z.s.id, z.name, z.uebungen]), [["8", "Gelöschtes Fach", 2], ["7", "Alle Fächer", 1], ["6", "Mathe", 1],
    ["5", "2 gelöschte Stapel", 3], ["3", "A", 1], ["1", "A", 1]]);
  assert.equal(zeitLang(0) + zeitLang(40) + zeitLang(undefined), "", "keine „0.0 s“");
  assert.equal(zeitLang(12340), "12,3 s");
  assert.equal(zeitLang(245000), "4:05 min");
});
