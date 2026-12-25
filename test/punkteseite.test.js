/* Die Punkte-Seite: Säulen, Ausprobiertes, Gewichte. Die Regeln selbst prüft noten.test.js. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { fachPunkte, halbjahrSchnitt, abiStand, neuesNotenfach, neueLeistung } from "../src/core/noten.js";
import * as p from "../src/core/punkteseite.js";

const fach = (name, halbjahr, leistungen, zusatz = {}) => ({ ...neuesNotenfach({ halbjahr, fach: name }), id: name + halbjahr,
  leistungen: leistungen.map(([art, punkte, sorte], i) => ({ ...neueLeistung({ art, punkte, sorte }), id: name + i })), ...zusatz });
const KA = (x) => ["schriftlich", x, "klassenarbeit"], T = (x) => ["schriftlich", x, "test"], M = (x) => ["muendlich", x], P = (x) => ["praktisch", x];
const chemie = fach("Chemie", "12.1", [KA(9), P(12)]), deutsch = fach("Deutsch", "12.1", [KA(10), KA(8), T(11), M(14), P(15)]);
const seminar = fach("Seminarkurs", "12.1", [P(10)], { eingeklammert: true }), alle = [seminar, chemie, deutsch];

test("Die Punkte je Lernfach nehmen dieselbe Zuordnung wie die Fachkarte", () => {
  const lern = [{ id: "c", name: "Chemie" }, { id: "i", name: "Informatik" }, { id: "d", name: "Deutsch" }];
  const it = (halbjahr, name, punkte, subjectId) => fach(name, halbjahr, punkte === null ? [] : [KA(punkte)], { subjectId });
  assert.deepEqual(p.punkteJeFach([it("12.1", "Chemie", 8, null), it("12.2", "Chemie", 10, "c")], lern), { c: 9 }, "auch ohne Verknüpfung");
  assert.deepEqual(p.punkteJeFach([it("12.2", "Informatik", 5, null), it("12.2", "IT", 12, "i")], lern), { i: 12 }, "das verknüpfte geht vor");
  assert.deepEqual(p.punkteJeFach([it("12.1", "Deutsch", null, "d"), { ...it("12.1", "Chemie", 8, "c"), deleted: true }], lern), {});
  assert.deepEqual(p.punkteJeFach(undefined, lern), {});
});

test("Kürzel bleiben kurz und kommen nur einmal vor", () => {
  assert.deepEqual(p.kuerzel(["Chemie", "GMT", "Ethik", "Spanisch", "Sport", "Seminarkurs", "Spielen"]), ["Ch", "GMT", "Eth", "Sp", "Spo", "Sem", "Spi"]);
  assert.deepEqual(p.kuerzel(["Informatik", "Italienisch", "IT"], ["IT", null, undefined]), ["IT", "Ita", "IT"], "ein eigenes Kürzel geht vor");
  assert.deepEqual(["Klassenarbeit 2", "Test 1", "Mündlich 3", "GFS 1", "Referat 2"].map(p.leistungKurz), ["KA 2", "T 1", "Mdl 3", "GFS 1", "Ref 2"]);
});
test("Ziehen rechnet den Schnitt neu und ändert die Daten nicht", () => {
  const vorher = JSON.stringify(alle), l = p.halbjahrLage({ alle, halbjahr: "12.1", probe: { [chemie.id]: 13 } });
  assert.equal(l.vorher, halbjahrSchnitt(alle)); assert.equal(l.schnitt, (13 + fachPunkte(deutsch).punkte) / 2);
  assert.deepEqual(l.saeulen.map((s) => [s.name, s.punkte, s.sonst, s.probiert, s.klammer]),
    [["Chemie", 13, 11, true, false], ["Deutsch", 13, 13, false, false], ["Seminarkurs", 10, 10, false, true]]);
  assert.equal(JSON.stringify(alle), vorher);
});
test("Ein leeres Halbjahr zeigt das vorige blass dahinter und was nötig ist", () => {
  const l = p.halbjahrLage({ alle, halbjahr: "13.1", ziele: { abi: 700 } });
  assert.equal(l.leer, true); assert.equal(l.hinter, "12.1"); assert.equal(l.saeulen[0].id, null); assert.equal(l.saeulen[0].sonst, 11);
  assert.ok(l.ziel.wert > 0 && l.ziel.automatisch);
  assert.equal(p.halbjahrLage({ alle: [], halbjahr: "12.1" }).saeulen.length, 0);
});
test("„Auch mit lauter 15 nicht mehr“ steht nur da, wo es stimmt", () => {
  const satz = (faecher, laufend = "12.2") => p.rotSatz(faecher, laufend), stark = "Rot holst du auch mit lauter 15 nicht mehr.", offen = "Rot ist dir bisher entgangen.";
  const vorbei = fach("Mathe", "12.1", [KA(9)]), laeuft = fach("Mathe", "12.2", [KA(9)]);
  assert.equal(satz([vorbei]), stark, "12.1 ist vorbei");
  assert.equal(satz([vorbei], "12.1"), offen, "eine 15 holt noch etwas auf");
  assert.equal(satz([vorbei, laeuft]), offen, "im laufenden Halbjahr kommt vielleicht noch etwas");
  assert.equal(satz([{ ...laeuft, ausstehend: { anzahl: 1, sorte: "klassenarbeit" } }]), stark, "gesagt, was noch kommt");
  assert.equal(satz([{ ...laeuft, endpunkte: 9 }]), stark, "das Zeugnis steht fest");
  assert.equal(satz([{ ...laeuft, eingeklammert: true }, vorbei]), stark, "Eingeklammertes zählt nicht");
  assert.equal(satz([fach("Mathe", "12.2", [KA(15)]), vorbei]), stark, "bei 15 ist nichts entgangen");
  assert.equal(satz([fach("Mathe", "12.2", [KA(15)])]), ""); assert.equal(satz([]), "");
});
test("Das Abi als Säulen ergibt ohne Ausprobieren genau die Hochrechnung", () => {
  const stand = abiStand(alle, 840, "12.1"), l = p.abiLage({ alle, ziele: { abi: 840 }, laufend: "12.1" });
  assert.ok(Math.abs(l.wert - stand.hochgerechnet) < 1e-9);
  assert.deepEqual(l.saeulen.map((s) => s.lage), ["laufend", "offen", "offen", "offen", "offen"]);
  assert.equal(p.abiLage({ alle, laufend: "12.2" }).saeulen[0].lage, "fest");
  assert.ok(Math.abs(p.abiLage({ alle, laufend: "12.1", probe: { 4: 15 } }).wert - l.wert - 20 * (15 - stand.schnitt)) < 1e-9);
  assert.equal(p.abiLage({ alle: [], laufend: "12.1" }).wert, null);
});
test("Die Breite einer Säule ist ihr Anteil, zusammen hundert Prozent", () => {
  const a = [...p.anteile(deutsch).values()];
  assert.ok(Math.abs(a.reduce((x, y) => x + y, 0) - 1) < 1e-9);
  assert.ok(Math.abs(a[0] - 1 / 2.5 / 3) < 1e-9 && Math.abs(a[2] - 0.5 / 2.5 / 3) < 1e-9 && Math.abs(a[3] - 1 / 3) < 1e-9);
  /* Gegenprobe: Mit den Anteilen gewichtet kommt der genaue Schnitt heraus. */
  assert.ok(Math.abs(deutsch.leistungen.reduce((s, l, i) => s + l.punkte * a[i], 0) - fachPunkte(deutsch).genau) < 1e-9);
  assert.equal(p.anteile(fach("Leer", "12.1", [["schriftlich", null]])).get("Leer0"), null);
});
test("„Was brauche ich?“ nennt die kleinste Punktzahl für eine Stufe mehr", () => {
  const { eintrag, punkte } = p.planBeginn(chemie), mit = (x) => p.fachLage(chemie, { geplant: { eintrag, punkte: x } });
  assert.equal(eintrag.id, "klassenarbeit"); assert.equal(mit(punkte).punkte, 12); assert.equal(mit(punkte - 1).punkte, 11);
  assert.equal(mit(punkte).ohne, 11); assert.equal(mit(punkte).saeulen.at(-1).kurz, "Neu");
  assert.equal(p.planBeginn(fach("Voll", "12.1", [KA(15)])).punkte, 15);
  assert.equal(p.planBeginn(fach("Neu", "12.1", [])).punkte, 10);
});
test("Auch mit festen Zeugnispunkten sieht man, was Ausprobiertes bewirkt", () => {
  const n = { ...chemie, endpunkte: 14 };
  assert.equal(p.fachLage(n).punkte, 14); assert.equal(p.fachLage(n, { werte: { Chemie0: 15 } }).punkte, 14); assert.equal(p.fachLage(n, { werte: { Chemie0: 15 } }).ohne, 11);
});
test("Der Balken: Fünferschritte, mindestens zehn, zusammen immer hundert", () => {
  assert.deepEqual(p.schieben([50, 50], 0, 12), [60, 40]); assert.deepEqual(p.schieben([50, 50], 0, 99), [90, 10]);
  assert.deepEqual(p.schieben([40, 30, 30], 1, 11), [40, 40, 20]);
  for (const d of [-90, -20, 7, 60]) for (const i of [0, 1]) {
    const a = p.schieben([34, 33, 33], i, d); assert.ok(Math.abs(a.reduce((x, y) => x + y, 0) - 100) < 1e-9 && Math.min(...a) >= 10, a.join());
  }
});
test("Gewichte und Prozente gehen ohne Verlust hin und her", () => {
  for (const s of [10, 35, 60, 90]) assert.deepEqual(p.teileVon({ ...fach("X", "12.1", [KA(9), M(9)]), artGewicht: p.gewichteAus(["schriftlich", "muendlich"], [s, 100 - s]) }).prozente, [s, 100 - s]);
  const drei = { ...deutsch, artGewicht: p.gewichteAus(["schriftlich", "muendlich", "praktisch"], [50, 30, 20]) };
  assert.deepEqual(p.teileVon(drei).prozente, [50, 30, 20]); assert.equal(p.gewichtungsText(drei), "50 : 30 : 20");
  assert.equal(p.gewichteAus(["schriftlich", "muendlich"], [60, 40]).praktisch, 1);
  assert.equal(p.gewichtungsText(deutsch), "alle gleich"); assert.equal(p.gewichtungsText({ ...chemie, artGewicht: { schriftlich: 2, muendlich: 1, praktisch: 1 } }), "2 : 1");
});
test("Für alle Fächer: ein Verhältnis gilt überall, drei Gewichte je Fach", () => {
  const zwei = p.fuerAlleFaecher({ ...chemie, artGewicht: { schriftlich: 1.5, muendlich: 1, praktisch: 1 } }, alle);
  assert.equal(Math.round(zwei.verhaeltnis), 60); assert.ok(zwei.aenderungen.every((a) => a.aenderung.artGewichtEigen === false));
  assert.equal(p.fuerAlleFaecher(chemie, alle).verhaeltnis, null);
  const drei = p.fuerAlleFaecher({ ...chemie, artGewicht: { schriftlich: 3, muendlich: 2, praktisch: 1 } }, alle);
  assert.equal(drei.verhaeltnis, undefined); assert.deepEqual(drei.aenderungen[0].aenderung.artGewicht, { schriftlich: 3, muendlich: 2, praktisch: 1 });
});
test("Der Satz zum Ziel sagt nur beim einzelnen Fach, dass es nicht mehr geht", () => {
  assert.match(p.bedarfSatz(chemie, alle, 15), /nicht mehr erreichbar/); assert.match(p.bedarfSatz(chemie, alle, 12), /brauchst du in der nächsten/);
  assert.match(p.bedarfSatz(deutsch, alle, 12), /über deinem Ziel/); assert.match(p.bedarfSatz(seminar, alle, 12), /zählt nirgends mit/);
  assert.equal(p.bedarfSatz(chemie, alle, null), "");
});
test("Fächer ohne Lernfach bekommen eine eigene, überall gleiche Farbe", () => {
  const f = p.notenFarben([...alle, fach("Ethik", "12.1", []), fach("Ethik", "12.2", [])], [{ id: "f", name: "chemie ", farbe: "#111111" }], ["#111111", "#222222", "#333333"]);
  assert.equal(f.get(chemie.id), "#111111"); assert.equal(f.get("Ethik12.1"), f.get("Ethik12.2")); assert.notEqual(f.get("Ethik12.1"), f.get(deutsch.id));
});
