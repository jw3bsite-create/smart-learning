/* Fortschritt und Einschätzung (core/rueckblick.js). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { abstandName, behalten, behaltenText, behaltenVerlauf, einschaetzung, gefuehlJeFach, gefuehlSatz, gefuehlText, jahrText, raumText, raumZeit, reiheText, rueckblick, standText, stapelStaende, tageszeile, uebungText, wasSitzt, zuletztGeuebt } from "../src/core/rueckblick.js";
import { aufteilen, lerntagBeginn, tagesSchluessel } from "../src/core/util.js";

const TAG = 86400000;
const NAMEN = { karten: "Karteikarten", abrufen: "Abrufen", fragen: "Schnellrunde", meteor: "Meteor" };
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
  /* Unter fünf Sekunden legt die Stoppuhr keinen Block an. */
  const r = rueckblick([], [{ zeit: heute + 60e3, flag: "normal" }, { zeit: heute - 3600e3, flag: "practice" }, { zeit: heute - TAG - 1000, flag: "implausible" }], "tag", jetzt);
  assert.deepEqual(r.slice(-3).map((x) => [raumZeit(x), raumText(x)]), [["0 Min.", "Nichts gelernt"], ["unter 1 Min.", "Nur geübt"], ["unter 1 Min.", "1 Abruf"]]);
  assert.equal(raumZeit(rueckblick([{ beginn: heute + 60e3, sekunden: 600, art: "lernen" }], [], "tag", jetzt)[13]), "10 Min.");
  assert.equal(raumZeit(rueckblick([{ beginn: heute + 60e3, sekunden: 600, art: "erstellen" }], [], "tag", jetzt)[13]), "0 Min.", "Karten schreiben ist kein Lernen");
  assert.equal(jahrText([{ beginn: heute, sekunden: 600, art: "erstellen" }], jetzt), "Dieses Jahr 10 Min. an Karten geschrieben.");
  assert.equal(jahrText([{ beginn: heute, sekunden: 600, art: "lernen" }], jetzt), "Dieses Jahr 10 Min. gelernt.");
});

test("Vierzig Abrufe ohne Messung sind nicht „unter 1 Min.“", () => {
  /* Bis zum 24.12.2026 lief die Stoppuhr auf der Startseite nicht; nachgerechnet wird das nicht. */
  const heutige = (n) => raumZeit(rueckblick([], Array.from({ length: n }, (_, i) => ({ zeit: heute + i * 30e3, flag: "normal" })), "tag", jetzt)[13]);
  assert.deepEqual([0, 1, 3, 4, 40].map(heutige), ["0 Min.", "unter 1 Min.", "unter 1 Min.", "nicht gemessen", "nicht gemessen"]);
});

test("Tageszeile: beginnt am ersten Lerntag, zeigt aber mindestens vier Wochen", () => {
  const jeTag = new Map([[tagesSchluessel(jetzt), 20], [tagesSchluessel(jetzt - 2 * TAG), 6]]);
  const t = tageszeile(jeTag, { pensum: 15, mindest: 5, jetzt });
  assert.equal(t.length, 28);
  assert.deepEqual([t[27].laenge, t[27].text], [1, "Dienstag, 1. Dezember, 20 Antworten"]);
  assert.match(t[25].text, /6 Antworten, Tag gehalten$/);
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

test("Wo das Gefühl täuscht: nur ein Fach mit genug sicheren Antworten, das merklich unter dem Schnitt liegt", () => {
  const faecher = ["a", "b", "c"].map((id) => ({ id, name: id.toUpperCase() }));
  const e = (treffer, ...jeFach) => ({ treffer, stufen: { 1: { anzahl: jeFach.reduce((n, k) => n + k[2], 0) } }, jeFach: jeFach.map(([id, t, sicher]) => ({ id, treffer: t, sicher })) });
  const satz = (x) => gefuehlSatz(x, gefuehlJeFach(x, faecher).taeuscht).join("");
  const klar = e(0.86, ["a", 0.9, 30], ["b", 47 / 60, 60], ["c", 0.5, 4], ["weg", 0.1, 50]);
  const g = gefuehlJeFach(klar, faecher);
  assert.deepEqual([g.genug.map((k) => k.id), g.wenig.map((k) => k.id), g.taeuscht.id, g.taeuscht.falsch], [["b", "a"], ["c"], "b", 13]);
  assert.equal(satz(klar), "Meist kannst du deinem Gefühl trauen, in B täuscht es dich am ehesten.");
  assert.equal(satz(e(0.92, ["a", 0.9, 30], ["b", 0.94, 30])), "Auf dein Gefühl ist Verlass.");
  assert.equal(satz(e(0.6, ["a", 0.5, 30], ["b", 0.7, 30])), "Du hältst dich für sicherer, als du bist, am ehesten in A.");
  assert.match(satz(e(1, ["a", 1, 3])), /ab 20 sicheren Antworten/);
  assert.match(satz(e(null)), /noch nie sicher/);
});

/* `zahl` Abfragen im Abstand von `tage`: `gewusst` davon richtig, bei `sass` saß die Karte schon davor. */
const paare = (tage, zahl, gewusst, sass = zahl) => Array.from({ length: zahl }, (_, i) => [
  { cardId: tage + "-" + i, zeit: jetzt - 100 * TAG, flag: "normal", bewertung: i < sass ? 3 : 1 },
  { cardId: tage + "-" + i, zeit: jetzt - (100 - tage) * TAG, flag: "normal", bewertung: i < gewusst ? 3 : 1 }]).flat();

test("Behalten zeigt nur Abstände mit mindestens zwanzig Abfragen", () => {
  const k = behalten([...paare(1, 19, 19), ...paare(6, 20, 15), ...paare(25, 30, 12)]);
  assert.deepEqual(k.map((x) => [x.tage, x.gesamt, Math.round(x.quote * 100)]), [[7, 20, 75], [30, 30, 40]]);
  const zurueck = paare(6, 20, 20);
  zurueck[1].deleted = true;
  assert.deepEqual(behalten(zurueck), [], "eine zurückgenommene Antwort zählt nicht");
  assert.deepEqual([1, 7, 30, 90, 365].map((t) => abstandName(t).kurz), ["1 Tag", "7 Tage", "1 Monat", "3 Monate", "1 Jahr"]);
});

test("Was du behältst: Der Satz sagt, was die Linien zeigen", () => {
  const lage = (...teile) => { const k = behalten(teile.flatMap((t) => paare(...t))); return [behaltenVerlauf(k), behaltenText(k)]; };
  const [faellt, satzFaellt] = lage([1, 100, 90], [25, 50, 30]);
  assert.deepEqual(faellt, { art: "faellt", ausgelesen: false });
  assert.equal(satzFaellt, "So oft wusstest du eine Karte nach einem Monat noch: 60 %. Nach einem Tag waren es 90 %. Dass es weniger wird, ist eingeplant.");

  const [gleich, satzGleich] = lage([1, 100, 84], [6, 50, 41], [25, 50, 43]);
  assert.deepEqual(gleich, { art: "gleich", ausgelesen: false });
  assert.match(satzGleich, /noch: 86 %\. Nach einem Tag waren es 84 %\. Es bleibt also etwa gleich\.$/);

  assert.match(lage([1, 100, 84], [6, 50, 25], [25, 50, 43])[1], /Dazwischen schwankt es\.$/, "gleiche Enden, aber nicht gleich");
  for (const [a, b, c] of [[70, 98, 64], [90, 30, 70], [60, 98, 66]])
    assert.match(lage([1, 100, a], [6, 100, b], [25, 100, c])[1], /Dazwischen schwankt es\.$/, [a, b, c] + ": die Enden allein täuschen");
  assert.equal(lage([1, 100, 90], [6, 100, 70], [14, 100, 76], [25, 100, 60])[0].art, "faellt", "ein kleiner Ausreißer ändert die Richtung nicht");

  /* Es steigt, weil nach einem Tag vor allem kommt, was davor danebenging. */
  const [steigt, satzSteigt] = lage([1, 100, 61, 30], [25, 50, 43, 48]);
  assert.deepEqual(steigt, { art: "steigt", ausgelesen: true });
  assert.match(satzSteigt, /noch: 86 %\. Nach einem Tag waren es 61 %\. .*vor allem Karten dran, die schon gut saßen\.$/);
  assert.doesNotMatch(satzSteigt, /eingeplant/);

  /* Saßen davor gleich viele, oder auch danach nur wenige, gibt die Rechnung den Grund nicht her. */
  for (const sass of [[80, 40], [10, 20]]) {
    const [ohne, satz] = lage([1, 100, 61, sass[0]], [25, 50, 43, sass[1]]);
    assert.deepEqual(ohne, { art: "steigt", ausgelesen: false });
    assert.doesNotMatch(satz, /saßen/);
  }
  assert.match(lage([1, 25, 20], [25, 19, 19])[1], /^So oft wusstest du eine Karte nach einem Tag noch: 80 %\. Für andere/);
  assert.deepEqual(lage([1, 19, 19]), [{ art: "keine", ausgelesen: false }, "Wie viel du nach Tagen, Wochen und Monaten noch weißt, steht hier, sobald es zu einem Abstand 20 Abfragen gibt."]);
});

test("Behalten: Ob eine Karte saß, sagt die erste Antwort des Lerntags davor, nicht die Wiederholung danach", () => {
  const folge = (id) => [[0, 1], [0.01, 3], [1, 3], [8, 3]].map(([tag, bewertung]) => ({ cardId: id, zeit: jetzt - (50 - tag) * TAG, flag: "normal", bewertung }));
  const k = behalten(Array.from({ length: 20 }, (_, i) => folge("k" + i)).flat());
  assert.deepEqual(k.map((x) => [x.tage, x.sass]), [[1, 0], [7, 20]]);
});

test("Was sitzt: Die vier Stufen ergeben zusammen jede Abfrage im Plan", () => {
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
  assert.deepEqual(wasSitzt([], {}, stapelVon).stufen.map((x) => x.anzahl), [0, 0, 0, 0]);
});

test("Anteile nach dem größten Rest ergeben immer hundert", () => {
  assert.deepEqual(aufteilen(100, [1, 1, 1]), [34, 33, 33]);
  assert.deepEqual(aufteilen(100, [597, 53, 60, 45]), [79, 7, 8, 6]);
  assert.deepEqual(aufteilen(100, [0, 0, 0]), [100, 0, 0]);
  assert.deepEqual(aufteilen(100, [0, 999, 1]), [0, 100, 0]);
  for (let i = 1; i < 300; i += 1) assert.equal(aufteilen(100, [i, (i * 7) % 31, (i * i) % 53, 0]).reduce((a, b) => a + b, 0), 100, "bei " + i);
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

test("Zuletzt geübt: Gelöschtes in je einer Zeile, Runden im Abrufen beim Fach", () => {
  const s = (id, setId, zeit, subjectId) => ({ id, setId, zeit, subjectId, modus: setId ? "karten" : "abrufen" });
  const wo = { stapelVon: (id) => (id === "a" ? { title: "A" } : null), fachVon: (id) => (id === "m" ? { name: "Mathe" } : null) };
  const zeilen = zuletztGeuebt([s("1", "a", 1), s("2", "x", 2), s("3", "a", 4 + 2 * TAG), s("4", "y", 3), s("5", "x", 5),
    s("6", null, 6, "m"), s("7", null, 7, null), s("8", null, 8, "weg"), s("9", null, 0, "weg")], wo);
  assert.deepEqual(zeilen.map((z) => [z.id, z.name, uebungText(z, NAMEN)]), [["3", "A", "Karteikarten"], ["8", "Gelöschtes Fach", "2 Übungen"],
    ["7", "Alle Fächer", "Abrufen"], ["6", "Mathe", "Abrufen"], ["5", "2 gelöschte Stapel", "3 Übungen"], ["1", "A", "Karteikarten"]]);
});

test("Zuletzt geübt: gleiche Runden eines Tages stehen in einer Zeile", () => {
  const wo = { stapelVon: () => ({ title: "A" }), fachVon: () => ({ name: "Mathe" }) };
  const abruf = (id, zeit, richtig, gesamt, dauer, mehr) => ({ id, setId: null, subjectId: null, modus: "abrufen", zeit, richtig, gesamt, dauer, ...mehr });
  const mittag = new Date(2026, 10, 30, 12, 0).getTime();
  const zeilen = zuletztGeuebt([abruf("1", mittag, 5, 6, 33600), abruf("2", mittag + 60e3, 4, 5, 30800), abruf("3", mittag + 120e3, 5, 5, 46700), abruf("4", mittag + 180e3, 4, 5, 20000),
    abruf("m", mittag + 90e3, 3, 4, 33600, { subjectId: "m" }), abruf("f", mittag + 100e3, 2, 3, 95000, { modus: "fragen" }),
    abruf("davor", mittag - TAG, 1, 2, 400), abruf("t1", mittag - 2 * TAG, 3, 4, 0, { setId: "a", modus: "meteor", punkte: 36 })], wo);
  assert.deepEqual(zeilen.map((z) => [z.id, z.name, z.zeit, uebungText(z, NAMEN)]), [
    ["4", "Alle Fächer", mittag + 180e3, "Abrufen, 4 Runden, 18 von 21 richtig"],
    ["f", "Alle Fächer", mittag + 100e3, "Schnellrunde, 2 von 3 richtig, 2 Min."],
    ["m", "Mathe", mittag + 90e3, "Abrufen, 3 von 4 richtig, 34 Sek."],
    ["davor", "Alle Fächer", mittag - TAG, "Abrufen, 1 von 2 richtig"],
    ["t1", "A", mittag - 2 * TAG, "Meteor, 3 von 4 richtig, 36 Punkte"]]);
});
