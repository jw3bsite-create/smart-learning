/* Fächer ins nächste Halbjahr mitnehmen (core/halbjahrwechsel.js), im Kern und auf zwei Geräten. */
import { test } from "node:test";
import assert from "node:assert/strict";
import * as h from "../src/core/halbjahrwechsel.js";
import { abiStand, neueLeistung, neuesNotenfach } from "../src/core/noten.js";
import { stellenImGeraet, stellenSatz, stellenVergleich } from "../src/core/stellen.js";
import { mitGeraeten, einig, warte } from "./hilfen/geraete.mjs";

const fach = (halbjahr, name, mehr = {}) => ({ ...neuesNotenfach({ halbjahr, fach: name }), id: halbjahr + name, ...mehr });
const namen = (l) => l.map((v) => v.fach);

test("Voriges Halbjahr ist das nächste frühere mit Fächern, nie ein späteres", () => {
  const alle = [fach("12.1", "Mathe"), fach("13.2", "Sport"), fach("12.2", "Weg", { deleted: true })];
  assert.deepEqual(["12.1", "12.2", "13.1", "13.2"].map((x) => h.vorigesHalbjahr(alle, x)), [null, "12.1", "12.1", "12.1"]);
  assert.deepEqual(namen(h.ausVorigem(alle, "13.1")), ["Mathe"], "was nur später steht, wird nicht angeboten");
  assert.deepEqual(h.ausVorigem(alle, "12.1"), []);
});

test("Fehlende Fächer: ohne Rücksicht auf Groß und Klein, mit Sorten und Gewichten, ohne Punkte", () => {
  const sorten = [{ id: "gfs", name: "GFS", art: "muendlich", gewicht: 3 }];
  const alle = [fach("12.1", "Mathe"), fach("12.1", "Ethik", { sorten, artGewicht: { schriftlich: 2, muendlich: 1, praktisch: 1 }, leistungen: [neueLeistung({ punkte: 9 })] }), fach("12.2", " mathe ")];
  const [e, ...rest] = h.fehlendeFaecher(alle, "12.2");
  assert.equal(rest.length, 0);
  assert.deepEqual([e.fach, e.sorten, e.artGewicht.schriftlich, e.leistungen, e.aehnlich], ["Ethik", sorten, 2, undefined, null]);
  assert.deepEqual(h.fehlendeFaecher(alle, "13.1"), [], "ein leeres Halbjahr fragt anders");
});

test("Eingeklammertes kommt eingeklammert mit, die Hochrechnung bleibt", () => {
  const mit = (punkte) => ({ leistungen: [neueLeistung({ punkte })] });
  const alle = [fach("12.1", "Mathe", mit(12)), fach("12.1", "Seminarkurs", { ...mit(6), eingeklammert: true })];
  const neu = h.ausVorigem(alle, "12.2").map((v) => neuesNotenfach({ halbjahr: "12.2", ...v }));
  assert.deepEqual(neu.map((n) => [n.fach, n.eingeklammert]), [["Mathe", undefined], ["Seminarkurs", true]]);
  const danach = [...alle, ...neu.map((n) => ({ ...n, ...mit(n.fach === "Mathe" ? 12 : 6) }))];
  assert.equal(abiStand(danach).hochgerechnet, abiStand(alle).hochgerechnet);
});

test("„Gehört nicht dazu“ gilt für ein Fach in einem Halbjahr", () => {
  const alle = [fach("12.1", "Mathe"), fach("12.1", "Ethik"), fach("12.1", "Chemie"), fach("12.2", "Mathe"), fach("13.1", "Mathe")];
  const antwort = { [h.ohneKennung("12.2", "Ethik")]: { zeit: 1 } };
  assert.deepEqual(namen(h.fehlendeFaecher(alle, "12.2", [], antwort)), ["Chemie"]);
  assert.deepEqual(h.fehlendeFaecher(alle, "13.1", [], antwort), [], "was in 12.2 fehlt, wird in 13.1 nicht vermisst");
  assert.deepEqual(namen(h.fehlendeFaecher([...alle, fach("12.2", "Ethik")], "13.1", [], antwort)), ["Ethik"]);
});

test("Ähnliche Namen gelten nicht als dasselbe, sie werden nur gezeigt", () => {
  const ein = (a, b, mehrA, mehrB) => h.fehlendeFaecher([fach("12.1", a, mehrA), fach("12.2", b, mehrB)], "12.2").map((v) => [v.fach, v.aehnlich]);
  assert.deepEqual(ein("Inf", "Informatik"), [["Inf", "Informatik"]]);
  assert.deepEqual(ein("IT", "Informatik"), [["IT", "Informatik"]], "ein übliches Paar (fachnamen.js)");
  assert.deepEqual(ein("Technik", "Informatik"), [["Technik", null]]);
  assert.deepEqual(ein("Technik", "Informatik", { subjectId: "f" }, { subjectId: "f" }), [["Technik", "Informatik"]]);
  assert.deepEqual(ein("Ethik", "Mathe"), [["Ethik", null]]);
});

test("Der Satz zur Hochrechnung nennt, was fehlt und zählt", () => {
  const zwei = [fach("12.1", "Ethik"), fach("12.1", "Chemie"), fach("12.1", "Mathe"), fach("12.2", "Mathe")];
  assert.equal(h.ohneSatz(zwei), "Ohne Chemie und Ethik gerechnet.");
  assert.equal(h.ohneSatz([...zwei, fach("12.1", "Sport")]), "Ohne 3 Fächer gerechnet.");
  assert.equal(h.ohneSatz(zwei.map((n) => (n.fach === "Chemie" ? { ...n, eingeklammert: true } : n))), "Ohne Ethik gerechnet.");
  assert.equal(h.ohneSatz(zwei.slice(0, 3)), "");
  assert.equal(h.aufzaehlung(["A", "B", "C", "D"]), "A, B und 2 weitere");
});

test("Antworten im Gerät und im Bestand: je Eintrag gilt der jüngere", () => {
  const lager = { "kk:halbjahre": { "halbjahr:12.2:ethik": { zeit: 100 }, "halbjahr:12.2:chemie": { zeit: 100 }, unfug: { zeit: 1 } } };
  const da = stellenImGeraet(Object.keys(lager), (s) => lager[s]);
  const v = stellenVergleich(da, [stellenSatz({ id: "halbjahr:12.2:ethik", inhalt: null, zeit: 200 }), stellenSatz({ id: "halbjahr:13.1", inhalt: { zeit: 50 }, zeit: 50 })]);
  assert.deepEqual([v.entfernen, v.setzen.map((s) => s.id), v.fehlen.map((f) => f.id)], [["halbjahr:12.2:ethik"], ["halbjahr:13.1"], ["halbjahr:12.2:chemie"]]);
});

/* eslint-disable no-undef -- A und b gibt es auf dem Gerät */
const anlegenDort = async () => (await A.notenfaecherAnlegen(wert)).map((n) => n.id);
const inHalbjahr = () => b.lesen().notenfaecher.filter((n) => n.halbjahr === "12.2").map((n) => n.fach).sort();
const vorlagen = (...l) => l.map((x) => ({ halbjahr: "12.2", fach: x }));

test("Zwei Antworten auf zwei Geräten löschen sich nicht gegenseitig", () => mitGeraeten(async ({ handy, pc }) => {
  const antworten = () => A.stellenSchreiben([{ id: wert, inhalt: { zeit: Date.now() }, zeit: Date.now() }]);
  await handy(antworten, h.ohneKennung("12.2", "Ethik"));
  await warte(5);
  await pc(antworten, h.ohneKennung("12.2", "Chemie"));
  await einig(handy, pc);
  const lies = async () => (await A.stellenLesen()).filter((e) => !e.deleted).map((e) => e.id).sort();
  assert.deepEqual(await handy(lies), ["halbjahr:12.2:chemie", "halbjahr:12.2:ethik"]);
  assert.deepEqual(await pc(lies), ["halbjahr:12.2:chemie", "halbjahr:12.2:ethik"]);
  await handy(() => A.stellenSchreiben([{ id: wert, inhalt: null, zeit: Date.now() }]), h.ohneKennung("12.2", "Chemie"));
  await einig(handy, pc);
  assert.deepEqual(await pc(lies), ["halbjahr:12.2:ethik"], "zurückgenommen gilt auch dort");
}));

test("Zurücknehmen stellt den Stand genau wieder her, auch am anderen Gerät", () => mitGeraeten(async ({ handy, pc }) => {
  await handy(anlegenDort, vorlagen("Mathe"));
  await einig(handy, pc);
  const stand = () => JSON.stringify(b.lesen().notenfaecher);
  const vorher = await handy(stand);
  const neu = await handy(anlegenDort, vorlagen("Ethik", "Chemie"));
  await einig(handy, pc);
  assert.deepEqual(await pc(inHalbjahr), ["Chemie", "Ethik", "Mathe"]);
  await handy(() => A.notenfaecherZuruecknehmen(wert), neu);
  assert.equal(await handy(stand), vorher);
  await einig(handy, pc);
  assert.deepEqual([await handy(inHalbjahr), await pc(inHalbjahr)], [["Mathe"], ["Mathe"]]);
}));

test("Zurücknehmen lässt stehen, worin schon Punkte sind", () => mitGeraeten(async ({ handy, pc }) => {
  const neu = await handy(anlegenDort, vorlagen("Ethik", "Chemie"));
  await einig(handy, pc);
  await pc(() => A.leistungAnlegen(wert, { punkte: 11 }), neu[0]);
  await einig(pc, handy);
  await handy(() => A.notenfaecherZuruecknehmen(wert), neu);
  await einig(handy, pc);
  assert.deepEqual([await handy(inHalbjahr), await pc(inHalbjahr)], [["Ethik"], ["Ethik"]]);
}));

test("Auf beiden Geräten übernommen: ein Fach; auf einem zurückgenommen bleibt das des anderen", () => mitGeraeten(async ({ handy, pc }) => {
  const [vomHandy, vomPc] = [await handy(anlegenDort, vorlagen("Ethik")), await pc(anlegenDort, vorlagen("Ethik"))];
  await einig(handy, pc, handy);
  assert.deepEqual([await handy(inHalbjahr), await pc(inHalbjahr)], [["Ethik"], ["Ethik"]]);
  await handy(() => A.notenfaecherZuruecknehmen(wert), vomHandy);
  await pc(() => A.notenfaecherZuruecknehmen(wert), vomPc);
  await einig(handy, pc, handy);
  assert.deepEqual([await handy(inHalbjahr), await pc(inHalbjahr)], [["Ethik"], ["Ethik"]], "lieber eines zu viel als eines verloren");
}));
