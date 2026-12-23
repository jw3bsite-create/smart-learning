/*
 * Reaktionsgleichung des Tages (core/reaktionen.js, 01.12.2026).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  zerlege, gleicheFormel, anzeigeTeile, koeffizientenLesen, pruefeGleichung, hinweise,
  AUFGABEN, aufgabeDesTages, namenZeigen, aufgabePruefen, STUFEN, vorratFuer,
} from "../src/core/reaktionen.js";
import { chemieFach } from "../src/core/ordnen.js";
import { reaktionenPrompt } from "../src/core/reaktionenPrompt.js";

test("Formeln lesen: Indizes, Klammern, Kristallwasser, Ladungen", () => {
  assert.deepEqual(zerlege("H2O"), { atome: { H: 2, O: 1 }, ladung: 0 });
  assert.deepEqual(zerlege("Ca(OH)2").atome, { Ca: 1, O: 2, H: 2 });
  assert.deepEqual(zerlege("Al2(SO4)3").atome, { Al: 2, S: 3, O: 12 });
  assert.deepEqual(zerlege("CuSO4·5H2O").atome, { Cu: 1, S: 1, O: 9, H: 10 });
  assert.deepEqual(zerlege("Fe3+"), { atome: { Fe: 1 }, ladung: 3 });
  assert.deepEqual(zerlege("SO4^2-"), { atome: { S: 1, O: 4 }, ladung: -2 });
  assert.deepEqual(zerlege("SO42-"), { atome: { S: 1, O: 4 }, ladung: -2 });
  assert.deepEqual(zerlege("Cu^{2+}"), { atome: { Cu: 1 }, ladung: 2 });
  assert.deepEqual(zerlege("OH-"), { atome: { O: 1, H: 1 }, ladung: -1 });
  assert.deepEqual(zerlege("H₂O").atome, { H: 2, O: 1 });
  assert.equal(zerlege("h2o"), null);
  assert.equal(zerlege("Ca(OH"), null);
  assert.equal(zerlege(""), null);
});

test("gleiche Formel heißt gleiche Atome und Ladung", () => {
  assert.ok(gleicheFormel("H2O", "OH2"));
  assert.ok(gleicheFormel("C2H5OH", "C2H6O"));
  assert.ok(!gleicheFormel("H2O", "H2O2"));
  assert.ok(!gleicheFormel("Fe2+", "Fe3+"));
});

test("Anzeige: Index tief, Ladung hoch, Faktor normal", () => {
  assert.deepEqual(anzeigeTeile("Ca(OH)2"), [{ text: "Ca(OH)", art: "normal" }, { text: "2", art: "tief" }]);
  assert.deepEqual(anzeigeTeile("SO4^2-").slice(-2), [{ text: "4", art: "tief" }, { text: "2−", art: "hoch" }]);
  assert.deepEqual(anzeigeTeile("Ag+").at(-1), { text: "+", art: "hoch" });
});

test("Koeffizienten: leer heißt 1, Unsinn heißt null", () => {
  assert.deepEqual(koeffizientenLesen(["", "3", " 2 ", "0", "x", "1,5"]), [1, 3, 2, null, null, null]);
});

test("Prüfen an der Bilanz: ausgeglichen, kürzbar, ungleich", () => {
  const L = ["Fe", "O2"], R = ["Fe2O3"];
  assert.equal(pruefeGleichung(L, R, [4, 3, 2]).status, "ausgeglichen");
  assert.equal(pruefeGleichung(L, R, [8, 6, 4]).status, "kuerzbar");
  const falsch = pruefeGleichung(L, R, [2, 3, 2]);
  assert.equal(falsch.status, "ungleich");
  assert.deepEqual(falsch.bilanz.find((b) => b.element === "Fe"), { element: "Fe", links: 2, rechts: 4 });
  // Ladung muss auch stimmen
  assert.equal(pruefeGleichung(["Cu", "Ag+"], ["Cu2+", "Ag"], [1, 1, 1, 1]).status, "ungleich");
  assert.equal(pruefeGleichung(["Cu", "Ag+"], ["Cu2+", "Ag"], [1, 2, 1, 2]).status, "ausgeglichen");
  assert.equal(pruefeGleichung(L, ["Fe2O"], [1, 1, 1]).status, "ungleich");
  assert.equal(pruefeGleichung(L, ["xx"], [1, 1, 1]).status, "unlesbar");
});

test("jede Aufgabe im Vorrat ist mit ihrer Lösung ausgeglichen und nicht kürzbar", () => {
  const ids = new Set();
  for (const a of AUFGABEN) {
    assert.ok(!ids.has(a.id), "doppelte Kennung " + a.id); ids.add(a.id);
    assert.equal(pruefeGleichung(a.links, a.rechts, a.loesung).status, "ausgeglichen", a.id);
    if (a.fehlt !== undefined) assert.ok(a.rechts[a.fehlt], a.id);
    assert.deepEqual(aufgabePruefen(a), [], a.id);
  }
  assert.ok(AUFGABEN.length >= 10);
  assert.ok(AUFGABEN.some((a) => a.fehlt !== undefined), "auch Produkte ergänzen");
});

test("Aufgabe des Tages: wechselt mit dem Lerntag (ab 4 Uhr), Versatz blättert", () => {
  const morgen = new Date(2026, 11, 2, 10).getTime();
  const nachts = new Date(2026, 11, 2, 3).getTime();      // gehört noch zum 1.12.
  const tag1 = new Date(2026, 11, 1, 10).getTime();
  assert.equal(aufgabeDesTages(nachts).id, aufgabeDesTages(tag1).id);
  assert.notEqual(aufgabeDesTages(morgen).id, aufgabeDesTages(tag1).id);
  assert.equal(aufgabeDesTages(tag1, 1).id, aufgabeDesTages(morgen).id);
  assert.equal(aufgabeDesTages(tag1, -AUFGABEN.length).id, aufgabeDesTages(tag1).id);
});

test("nur mit einem Fach Chemie", () => {
  assert.equal(chemieFach([{ name: "Mathe" }]), null);
  assert.equal(chemieFach([{ name: "Chemie (2-stündig)", id: "c" }]).id, "c");
  assert.equal(chemieFach([{ name: "Chemie", deleted: true }]), null);
});

test("Hinweise: gestuft, aus der Aufgabe gerechnet, der letzte verrät eine Zahl", async () => {
  const { loesungsweg } = await import("../src/core/reaktionen.js");
  const rost = AUFGABEN.find((a) => a.id === "rost");
  const h = hinweise(rost);
  assert.equal(h[0], rost.hinweis);                          // der von Hand geschriebene zuerst
  assert.match(h[1], /Atomsorte/);
  assert.match(h[2], /Fang mit Fe an/);
  assert.match(h.at(-1), /Vor Fe gehört eine 4\./);
  const methan = AUFGABEN.find((a) => a.id === "methan");    // fehlt: H2O
  assert.match(hinweise(methan)[0], /besteht aus H und O/);
  assert.ok(!hinweise(methan).some((x) => /Vor H2O/.test(x)), "das fehlende Teilchen wird nicht genannt");
  assert.ok(hinweise(AUFGABEN.find((a) => a.id === "silber")).some((x) => /Ladung/.test(x)));
  for (const a of AUFGABEN) {
    for (const z of loesungsweg(a)) assert.ok(z.summe > 0, a.id + " " + z.element);
  }
  assert.deepEqual(loesungsweg(rost).find((z) => z.element === "Fe"), { element: "Fe", links: "4 · 1", rechts: "2 · 2", summe: 4 });
});

test("Namen: was reagiert, was entsteht; das fehlende Teilchen bleibt verdeckt", () => {
  const knallgas = AUFGABEN.find((a) => a.id === "knallgas");
  assert.deepEqual(namenZeigen(knallgas), ["Wasserstoff", "Sauerstoff", "Wasser"]);
  const methan = AUFGABEN.find((a) => a.id === "methan");    // fehlt: Wasser
  assert.deepEqual(namenZeigen(methan), ["Methan", "Sauerstoff", "Kohlenstoffdioxid", null]);
  assert.equal(namenZeigen(methan, true)[3], "Wasser");
  assert.equal(namenZeigen({ links: ["H2"], rechts: ["H2"] }), null, "ohne Namen nichts");
});

test("Aufgabe prüfen (für einen geschickten Pool): nennt jeden Mangel", () => {
  assert.deepEqual(aufgabePruefen({ id: "x", titel: "T", links: ["H2", "O2"], rechts: ["H2O"],
    loesung: [2, 1, 2], namen: ["Wasserstoff", "Sauerstoff", "Wasser"] }), []);
  const m = aufgabePruefen({ id: "y", links: ["H2", "O2"], rechts: ["H2O"], loesung: [4, 2, 4], namen: ["a"], fehlt: 3 });
  assert.ok(m.some((x) => /kuerzbar/.test(x)));
  assert.ok(m.some((x) => /fehlt zeigt/.test(x)));
  assert.ok(m.some((x) => /namen/.test(x)));
  assert.ok(m.some((x) => /titel/.test(x)));
  assert.ok(aufgabePruefen({ id: "z", titel: "T", links: ["h2o"], rechts: ["H"], loesung: [1, 1], namen: ["a", "b"] })
    .some((x) => /nicht lesbar/.test(x)));
});

test("Schwierigkeit: jede Aufgabe hat eine Stufe, jede Stufe genug Aufgaben, Kennungen eindeutig", () => {
  const ids = AUFGABEN.map((a) => a.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const a of AUFGABEN) assert.ok([1, 2, 3].includes(a.stufe), a.id);
  for (const s of STUFEN.filter((x) => x.stufe)) {
    const v = vorratFuer(s.id);
    assert.ok(v.length >= 5, s.id + " hat nur " + v.length);
    assert.ok(v.every((a) => a.stufe === s.stufe));
  }
  assert.equal(vorratFuer("alle").length, AUFGABEN.length);
  assert.equal(vorratFuer("unbekannt").length, AUFGABEN.length);
  // leere Stufe: lieber alle als nichts
  assert.equal(vorratFuer("schwer", [AUFGABEN[0]]).length, 1);
});

test("Aufgabe des Tages bleibt in der gewählten Stufe, auch beim Weiterblättern", () => {
  const leicht = vorratFuer("leicht");
  for (let v = 0; v < 30; v++) assert.equal(aufgabeDesTages(Date.now(), v, leicht).stufe, 1);
});

test("Stufe außerhalb 1–3 ist ein Mangel", () => {
  const a = { ...AUFGABEN[0], stufe: 4 };
  assert.ok(aufgabePruefen(a).some((m) => m.includes("stufe")));
});

test("Prompt für den Aufgabenpool: alle vorhandenen Kennungen, Stufe und Themen", () => {
  const p = reaktionenPrompt({ stufe: "schwer", themen: "Elektrolyse" });
  for (const a of AUFGABEN) assert.ok(p.includes(a.id), a.id);
  assert.ok(p.includes('"stufe": 3.'));
  assert.ok(p.includes("Gerade im Unterricht: Elektrolyse"));
  assert.ok(p.includes("Abiturniveau"));
  assert.ok(reaktionenPrompt().includes("60 Aufgaben"));
  // Die Beispiele im Prompt sind selbst gültige Aufgaben.
  const json = p.slice(p.indexOf("{\n  \"format\""), p.indexOf("(Die beiden Beispiele"));
  const pool = JSON.parse(json);
  for (const a of pool.aufgaben) assert.deepEqual(aufgabePruefen(a), [], a.id);
});

test("Pool einlesen: die elf bleiben, Dubletten und Mängel fallen heraus, Format bleibt lesbar", async () => {
  const { vorratAusPool, vorratDatei } = await import("../werkzeug/reaktionen-einlesen.mjs");
  const pool = [
    // dieselbe Reaktion wie „methan“, anders geordnet und geschrieben
    { id: "erdgas", stufe: 1, thema: "Verbrennung", titel: "Erdgas", links: ["O2", "CH4"], rechts: ["OH2", "CO2"],
      loesung: [2, 1, 2, 1], namen: ["Sauerstoff", "Methan", "Wasser", "Kohlenstoffdioxid"] },
    { id: "butan", stufe: 2, thema: "Verbrennung", titel: "Verbrennung von Butan", links: ["C4H10", "O2"],
      rechts: ["CO2", "H2O"], loesung: [2, 13, 8, 10], fehlt: 1,
      namen: ["Butan", "Sauerstoff", "Kohlenstoffdioxid", "Wasser"] },
    { id: "butan-2", stufe: 2, titel: "Butan noch einmal", links: ["C4H10", "O2"], rechts: ["CO2", "H2O"],
      loesung: [2, 13, 8, 10], namen: ["Butan", "Sauerstoff", "Kohlenstoffdioxid", "Wasser"] },
    { id: "falsch", stufe: 1, titel: "Falsch", links: ["H2", "O2"], rechts: ["H2O2"], loesung: [2, 1, 2],
      namen: ["a", "b", "c"] },
  ];
  const e = vorratAusPool(pool);
  assert.equal(e.vorrat.length, 12);
  assert.deepEqual(e.doppeltZuElf, [{ id: "erdgas", wie: "methan" }]);
  assert.deepEqual(e.doppeltImPool, [{ id: "butan-2", wie: "butan" }]);
  assert.equal(e.mangelhaft[0].id, "falsch");
  assert.equal(e.vorrat.find((a) => a.id === "butan").thema, undefined);   // Format der elf: ohne thema
  assert.ok(e.ersetzt.includes("rg-002"));
  // Die geschriebene Datei ist gültiges JavaScript mit denselben Aufgaben.
  const text = vorratDatei(e.vorrat).replace("export const AUFGABEN =", "return");
  const zurueck = new Function(text)();
  assert.deepEqual(zurueck, [...e.vorrat].sort((a, b) => a.stufe - b.stufe));
});

test("Pool im Format vom 3.12.2026: Formeln als { k, formel }, Namen aus der Liste, Hinweis zu den elf", async () => {
  const { vorratAusPool, poolAufgabe } = await import("../werkzeug/reaktionen-einlesen.mjs");
  const roh = {
    id: "rg-x", nr: 1, thema: "Redoxreaktionen", stufe: 1, aufgabe: "Zink in Kupfer(II)-sulfat-Lösung.",
    hinweis: "Zink ist unedler.", erklaerung: "Zwei Elektronen wandern.", koeffizienten: [1, 1, 1, 1],
    links: [{ k: 1, formel: "Zn" }, { k: 1, formel: "Cu^2+" }], rechts: [{ k: 1, formel: "Zn^2+" }, { k: 1, formel: "Cu" }],
  };
  const a = poolAufgabe(roh);
  assert.deepEqual(a.links, ["Zn", "Cu^2+"]);
  assert.deepEqual(a.namen, ["Zink", "Kupfer(II)-Ion", "Zink-Ion", "Kupfer"]);
  assert.equal(a.titel, "Zink in Kupfer(II)-sulfat-Lösung");
  const knall = { id: "rg-1", stufe: 1, aufgabe: "Knallgas.", hinweis: "O₂ ist zweiatomig.", erklaerung: "Zwei Wasser.",
    links: [{ k: 2, formel: "H2" }, { k: 1, formel: "O2" }], rechts: [{ k: 2, formel: "H2O" }] };
  const ohne = AUFGABEN.map(({ hinweis, erklaerung, ...rest }) => rest);   // eslint-disable-line no-unused-vars
  const e = vorratAusPool([roh, knall], ohne);
  assert.deepEqual(e.mangelhaft, []);
  const neu = e.vorrat.find((x) => x.id === "rg-x");
  assert.equal(neu.hinweis, "Zink ist unedler.");
  assert.equal(neu.thema, undefined);
  // Die elf bleiben, bekommen aber Hinweis und Erklärung aus dem Pool.
  const k = e.vorrat.find((x) => x.id === "knallgas");
  assert.equal(k.titel, "Knallgasreaktion");
  assert.equal(k.hinweis, "O₂ ist zweiatomig.");
  // Unbekannter Stoff ohne Namen: mangelhaft statt geraten.
  const fremd = vorratAusPool([{ ...roh, id: "rg-y", links: [{ k: 1, formel: "Xe" }], rechts: [{ k: 1, formel: "Xe" }] }]);
  assert.ok(fremd.mangelhaft[0].maengel.some((m) => m.startsWith("namen")));
});

test("Teilgleichungen: Elektronen tragen nur Ladung", () => {
  assert.deepEqual(zerlege("e^-"), { atome: {}, ladung: -1 });
  assert.deepEqual(zerlege("e-"), { atome: {}, ladung: -1 });
  assert.equal(zerlege("e+"), null);
  assert.equal(zerlege("e"), null);
  assert.equal(pruefeGleichung(["Fe"], ["Fe^3+", "e^-"], [1, 1, 3]).status, "ausgeglichen");
  assert.equal(pruefeGleichung(["Fe"], ["Fe^3+", "e^-"], [1, 1, 2]).status, "ungleich");
  const t = hinweise({ links: ["Fe"], rechts: ["Fe^3+", "e^-"], loesung: [1, 1, 3], hinweis: "Elektronen rechts." });
  assert.equal(t[0], "Elektronen rechts.");
  assert.ok(t.some((x) => x.startsWith("Eine Teilgleichung")));
});

test("Vorrat: jede Stufe gut gefüllt, Kennungen eindeutig", () => {
  for (const s of [1, 2, 3]) assert.ok(AUFGABEN.filter((a) => a.stufe === s).length >= 30, "Stufe " + s);
  assert.equal(new Set(AUFGABEN.map((a) => a.id)).size, AUFGABEN.length);
});
