/*
 * Neue Karten prüfen: Eingelesenes wartet, bis man entschieden hat, wofür man
 * es braucht. Was nur bis zu einer Klausur gebraucht wird, kommt nach deren
 * Tag nicht mehr dran. Alles von früher bleibt unverändert im Plan.
 */

import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";
import * as db from "../src/core/db.js";
import { erzeugeBestand } from "../src/core/bestand.js";
import { inForm } from "../src/core/form.js";
import { istRelevant, neuerEntwurf, neueKarte } from "../src/core/model.js";
import { mitAbgelaufenen, vergangeneKlausuren } from "../src/core/klausuren.js";
import { entwurfHerkunft, klausurenFuerStapel, neueKarten, pruefBilanz, pruefenText, woherText, wofuerAenderung, wofuerVorher } from "../src/core/neuekarten.js";
import { kartenFolge } from "../src/core/stapelseite.js";
import { baueSitzung, heuteAnstehend } from "../src/core/warteschlange.js";

const TAG = 86400000;
const JETZT = new Date("2027-01-14T10:00:00").getTime();
const tag = (n) => new Date(new Date(JETZT).setHours(0, 0, 0, 0) + n * TAG).getTime();
const karte = (id, mehr = {}) => ({ ...neueKarte("s", "Frage " + id, "Antwort", 0), id, ...mehr });

test("Wartendes kommt nicht dran, Karten von früher unverändert", () => {
  assert.equal(istRelevant(karte("alt")), true);
  assert.equal(istRelevant(karte("neu", { wartet: { seit: 1, woher: "quizlet" } })), false);
  assert.equal(istRelevant(karte("ja", { wartet: null, zweck: "abi" })), true);
  const fach = { id: "f", name: "GGK", neuProTag: 20, zielRetention: 0.9, richtungen: ["td"] };
  const s = { id: "s", subjectId: "f" };
  const lage = { karten: [karte("alt"), karte("neu", { wartet: { seit: 1, woher: "" } }), karte("weg", { nichtRelevant: true })],
    zustaende: {}, stapelVon: () => s, faecherVon: () => [fach], fach };
  assert.equal(heuteAnstehend(lage).gesamt, 1);
  assert.deepEqual(baueSitzung({ ...lage, umfang: 10 }).aufgaben.map((a) => a.karte.id), ["alt"]);
});

test("Bis zur Klausur: am Tag selbst noch, danach nicht mehr", () => {
  const k = karte("k", { zweck: "klausur", zweckKlausur: "kl" });
  const am = (datum, mehr = {}) => mitAbgelaufenen([k, karte("alt")], vergangeneKlausuren([{ id: "f", klausuren: [{ id: "kl", datum }], ...mehr }], JETZT)).filter(istRelevant).map((x) => x.id);
  assert.deepEqual(am(tag(1)), ["k", "alt"]);
  assert.deepEqual(am(tag(0)), ["k", "alt"], "am Tag der Klausur zählt sie noch");
  assert.deepEqual(am(tag(-1)), ["alt"]);
  assert.deepEqual(am(null), ["k", "alt"], "ohne Datum ist nichts vorbei");
  assert.deepEqual(am(tag(-1), { klausuren: [] }), ["k", "alt"], "ist die Klausur gelöscht, bleibt die Karte");
  /* Fürs Abi behalten: auch wenn die Klausur noch danebensteht. */
  assert.equal(mitAbgelaufenen([{ ...k, zweck: "abi" }], new Set(["kl"])).filter(istRelevant).length, 1);
  /* Ohne Betroffene bleibt es dieselbe Liste, sonst zeichnete alles neu. */
  const liste = [karte("alt")];
  assert.equal(mitAbgelaufenen(liste, new Set(["kl"])), liste);
});

test("Die Reihe: erst Karten in ihrer Folge, dann Entwürfe", () => {
  const w = (seit) => ({ wartet: { seit, woher: "text" } });
  const karten = [karte("b", { ...w(2), order: 0 }), karte("a2", { ...w(1), order: 2 }), karte("a1", { ...w(1), order: 1 }), karte("fertig"), karte("fremd", { ...w(1), setId: "x" }), karte("weg", { ...w(1), deleted: true })];
  const entwuerfe = [{ ...neuerEntwurf({ setId: "s", term: "zwei" }), id: "e2", createdAt: 5 }, { ...neuerEntwurf({ setId: "s", term: "eins" }), id: "e1", createdAt: 4 }];
  const stapel = [{ id: "s" }, { id: "x" }, { id: "tot", deleted: true }];
  assert.deepEqual(neueKarten({ karten, entwuerfe, stapel, setId: "s" }).map((e) => e.id), ["a1", "a2", "b", "e1", "e2"]);
  assert.equal(neueKarten({ karten, entwuerfe, stapel }).length, 6);
  assert.equal(neueKarten({ karten, entwuerfe, stapel, setId: "tot" }).length, 0);
  assert.equal(pruefenText(1), "Eine neue Karte prüfen");
  assert.equal(pruefenText(12), "12 neue Karten prüfen");
});

test("Entscheiden und zurücknehmen", () => {
  const k = karte("k", { wartet: { seit: 7, woher: "foto" } });
  assert.deepEqual(wofuerAenderung("abi"), { wartet: null, nichtRelevant: false, zweck: "abi", zweckKlausur: null });
  assert.deepEqual(wofuerAenderung("kurz", "kl"), { wartet: null, nichtRelevant: false, zweck: "klausur", zweckKlausur: "kl" });
  assert.deepEqual(wofuerAenderung("weg"), { wartet: null, nichtRelevant: true });
  assert.deepEqual({ ...k, ...wofuerAenderung("weg"), ...wofuerVorher(k) }.wartet, k.wartet);
  assert.equal({ ...k, ...wofuerAenderung("kurz", "kl"), ...wofuerVorher(k) }.zweckKlausur, null);
});

test("Welche Klausur gemeint ist", () => {
  const stapel = [{ id: "s", subjectId: "f" }, { id: "t", subjectId: "f" }];
  const kl = (id, n, stapelIds = []) => ({ id, name: id, datum: tag(n), ordnerIds: [], stapelIds });
  const fach = { id: "f", klausuren: [kl("spaet", 40), kl("nur t", 5, ["t"]), kl("vorbei", -3)] };
  const { passend, andere } = klausurenFuerStapel(stapel[0], fach, stapel, [], JETZT);
  assert.deepEqual([passend.map((k) => k.id), andere.map((k) => k.id)], [["spaet"], ["nur t"]]);
  assert.deepEqual(klausurenFuerStapel(stapel[0], null, stapel, [], JETZT), { passend: [], andere: [] });
});

test("Woher eine Karte kommt und wer die Antwort schrieb", () => {
  assert.equal(woherText({ wartet: { seit: 1, woher: "Arbeitsblatt Wahlrecht" } }), "Aus: Arbeitsblatt Wahlrecht");
  assert.equal(woherText({ wartet: { seit: 1, woher: "quizlet" } }), "Aus Quizlet");
  assert.equal(woherText({ wartet: { seit: 1, woher: "constructor" } }), "Aus: constructor");
  assert.equal(woherText({ wartet: { seit: 1, woher: "" } }), "");
  const e = neuerEntwurf({ setId: "s", term: "Frage", vorschlag: "Die Steigung." });
  assert.equal(entwurfHerkunft(e, "die Steigung"), "ki_uebernommen");
  assert.equal(entwurfHerkunft(e, "Wie steil es ist"), "ki_vorderseite");
  assert.equal(entwurfHerkunft({ ...e, vorschlag: "", herkunft: "datei" }, "Wie steil"), "selbst");
});

test("Der Satz am Ende", () => {
  assert.equal(pruefBilanz({ abi: 8, kurz: 3, weg: 1 }), "8 Karten fürs Abi, 3 bis zur Klausur. Eine kommt nicht dran.");
  assert.equal(pruefBilanz({ kurz: 1 }), "Eine Karte bis zur Klausur.");
  assert.equal(pruefBilanz({ weg: 2 }), "2 Karten kommen nicht dran.");
  assert.equal(pruefBilanz({ abi: 1, offen: 2 }), "Eine Karte fürs Abi. 2 warten noch auf deine Antwort.");
});

test("Auf der Stapelseite stehen Wartende weder in der Liste noch bei „kommt nicht dran“", () => {
  const f = kartenFolge({ karten: [karte("a"), karte("w", { wartet: { seit: 1, woher: "" } }), karte("h", { nichtRelevant: true })] });
  assert.deepEqual([f.karten.map((k) => k.id), f.heraus.map((k) => k.id)], [["a"], ["h"]]);
});

test("Von außen: falsche Felder werden gerichtet, richtige bleiben", () => {
  const gut = karte("k", { zweck: "klausur", zweckKlausur: "kl", wartet: { seit: 5, woher: "Blatt" } });
  assert.equal(inForm("cards", gut), gut);
  const alt = karte("alt");
  assert.equal(inForm("cards", alt), alt);
  const schief = inForm("cards", karte("k", { zweck: "bosheit", wartet: { seit: "gestern", woher: { a: 1 } } }));
  assert.equal(schief.zweck, null);
  assert.equal(typeof schief.wartet.seit, "number");
  assert.equal(typeof schief.wartet.woher, "string");
});

/* -------------------------- Gegen die Datenbank -------------------------- */

beforeEach(async () => { await db._zuruecksetzen(); globalThis.indexedDB = new IDBFactory(); });
const oeffnen = async () => { const b = erzeugeBestand(); await b.aktionen.laden(); return b; };

test("Eingelesenes wartet, Getipptes nicht, und alles übersteht einen Neustart", async () => {
  let b = await oeffnen();
  const s = await b.aktionen.stapelAnlegen("Wahlrecht");
  await b.aktionen.kartenAnlegenViele(s.id, [{ term: "selbst", definition: "getippt" }]);
  await b.aktionen.kartenAnlegenViele(s.id, [{ term: "a", definition: "1" }, { term: "b", definition: "2" }], { woher: "Blatt" });
  await b.aktionen.kartenAnlegenViele(s.id, [{ term: "c", definition: "3" }], { woher: "" });
  assert.deepEqual(b.lesen().karten.map((k) => k.wartet?.woher), [undefined, "Blatt", "Blatt", ""]);
  const zwei = b.lesen().karten.filter((k) => k.wartet?.woher === "Blatt");
  assert.equal(await b.aktionen.kartenAendernViele(zwei.map((k) => k.id), wofuerAenderung("abi")), 2);
  await db._zuruecksetzen();
  b = await oeffnen();
  assert.deepEqual(b.lesen().karten.sort((x, y) => x.order - y.order).map(istRelevant), [true, true, true, false]);
  /* Zurück, jede Karte auf ihren Stand davor. */
  await b.aktionen.kartenAendernViele(zwei.map((k) => k.id), (k) => wofuerVorher(zwei.find((x) => x.id === k.id)));
  assert.equal(b.lesen().karten.filter(istRelevant).length, 1);
});

test("Entwurf übernehmen und zurück: eine Karte, dann wieder keine", async () => {
  const b = await oeffnen();
  const s = await b.aktionen.stapelAnlegen("Wahlrecht");
  const e = neuerEntwurf({ setId: s.id, term: "Warum eine Sperrklausel?", vorschlag: "Gegen Zersplitterung" });
  await b.aktionen.entwuerfeAnlegen([e]);
  const k = await b.aktionen.entwurfUebernehmen(e, "Damit eine Mehrheit zustande kommt", "ki_vorderseite", wofuerAenderung("kurz", "kl"));
  assert.deepEqual([k.zweck, k.zweckKlausur, k.created_by, istRelevant(k)], ["klausur", "kl", "ki_vorderseite", true]);
  assert.equal(b.lesen().entwuerfe.length, 0);
  await b.aktionen.entwurfZurueck({ ...e, eigene: "Damit eine Mehrheit zustande kommt" }, k.id);
  assert.equal(b.lesen().karten.length, 0);
  assert.equal(b.lesen().entwuerfe[0].eigene, "Damit eine Mehrheit zustande kommt");
  const korb = await b.aktionen.papierkorbLesen();
  assert.equal(korb.karten.length, 0, "die zurückgenommene Karte liegt nicht im Papierkorb");
  /* Verworfen und zurückgeholt. */
  await b.aktionen.entwurfVerwerfen(e.id);
  await b.aktionen.entwurfZurueck(e);
  assert.equal(b.lesen().entwuerfe.length, 1);
});
