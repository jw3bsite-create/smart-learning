/*
 * Abschnitte in einem Stapel: Zwischenüberschriften, die keine Karten sind.
 */

import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";
import * as db from "../src/core/db.js";
import { erzeugeBestand } from "../src/core/bestand.js";
import {
  gliederung, folgeVon, ausFolge, abschnittEntfernen, abschnittRuecken, abschnitteAusNamen,
  abschnittKennung, einfuegeStelle, abschnitteOrdnen,
} from "../src/core/abschnitte.js";
import { stapeldateiLesen, alsStapeldatei } from "../src/core/stapeldatei.js";

/* ============================ Die Regeln ================================ */

const abschnitte = [{ id: "m", titel: "Merkmale" }, { id: "w", titel: "Werke" }];
const karten = [
  { id: "k1", order: 0 },
  { id: "k2", order: 1, abschnitt: "w" },
  { id: "k3", order: 2, abschnitt: "m" },
  { id: "k4", order: 3, abschnitt: "weg" },          // Abschnitt gibt es nicht mehr
];

test("erst die Karten ohne Abschnitt, dann jeder Abschnitt mit seinen Karten", () => {
  assert.deepEqual(folgeVon(gliederung(karten, abschnitte)),
    ["k1", "k4", abschnittKennung("m"), "k3", abschnittKennung("w"), "k2"]);
});

test("eine Karte mit verschwundenem Abschnitt steht oben, nicht nirgends", () => {
  assert.ok(folgeVon(gliederung(karten, abschnitte)).includes("k4"));
});

test("ohne Abschnitte bleibt alles, wie es war", () => {
  assert.deepEqual(folgeVon(gliederung(karten.slice(0, 1), [])), ["k1"]);
  assert.deepEqual(folgeVon(gliederung([{ id: "a", order: 2 }, { id: "b", order: 1 }])), ["b", "a"]);
});

test("aus der gezogenen Folge: Reihenfolge und Abschnitt jeder Karte", () => {
  const { reihenfolge, abschnittVon } = ausFolge(
    ["k1", abschnittKennung("m"), "k3", "k4", abschnittKennung("w"), "k2"]);
  assert.deepEqual(reihenfolge, ["k1", "k3", "k4", "k2"]);
  assert.equal(abschnittVon.get("k1"), null);
  assert.equal(abschnittVon.get("k4"), "m", "unter die Überschrift gezogen heißt: dort hinein");
  assert.equal(abschnittVon.get("k2"), "w");
});

test("eine entfernte Überschrift gibt ihre Karten an den Abschnitt davor", () => {
  assert.deepEqual(abschnittEntfernen(abschnitte, "w"), { abschnitte: [abschnitte[0]], ziel: "m" });
  assert.equal(abschnittEntfernen(abschnitte, "m").ziel, null, "der erste gibt sie nach oben");
});

test("Abschnitte rücken, aber nicht über den Rand", () => {
  assert.deepEqual(abschnittRuecken(abschnitte, "w", -1).map((a) => a.id), ["w", "m"]);
  assert.deepEqual(abschnittRuecken(abschnitte, "m", -1).map((a) => a.id), ["m", "w"]);
});

test("aus Namen werden Abschnitte, gleiche Namen einer", () => {
  let n = 0;
  const { abschnitte: neu, idVon } = abschnitteAusNamen(
    ["Merkmale", "", "Werke", " Merkmale ", undefined], () => "a" + ++n);
  assert.deepEqual(neu.map((a) => a.titel), ["Merkmale", "Werke"]);
  assert.equal(idVon("Merkmale"), idVon(" Merkmale"));
  assert.equal(idVon(""), null);
});

/* ============================ Stapeldatei =============================== */

test("die Stapeldatei trägt Überschriften hin und zurück", () => {
  const datei = JSON.stringify({
    format: "anchor-stapel", fassung: 1, titel: "Romantik",
    karten: [
      { vorderseite: "Epoche", rueckseite: "um 1795 bis 1835" },
      { abschnitt: "Merkmale", vorderseite: "Sehnsuchtsmotiv", rueckseite: "blaue Blume" },
    ],
  });
  const { stapel, fehler } = stapeldateiLesen(datei);
  assert.deepEqual(fehler, []);
  assert.equal(stapel.karten[0].abschnitt, undefined);
  assert.equal(stapel.karten[1].abschnitt, "Merkmale");

  const zurueck = JSON.parse(alsStapeldatei(
    { title: "Romantik", abschnitte: [{ id: "m", titel: "Merkmale" }] },
    [{ term: "a", definition: "b", abschnitt: "m" }, { term: "c", definition: "d" }]));
  assert.equal(zurueck.karten[0].abschnitt, "Merkmale");
  assert.equal(zurueck.karten[1].abschnitt, undefined);
});

/* ========================= Der ganze Weg ================================ */

let uhr = Date.now();
const jetzt = () => uhr;

beforeEach(async () => {
  await db._zuruecksetzen();
  globalThis.indexedDB = new IDBFactory();
  uhr = Date.now();
});

async function oeffnen() {
  const b = erzeugeBestand({ jetzt });
  await b.aktionen.laden();
  return b;
}

test("Abschnitte überstehen den Neustart; Entfernen behält die Karten", async () => {
  const b = await oeffnen();
  const s = await b.aktionen.stapelAnlegen("Romantik");
  await b.aktionen.karteAnlegen(s.id, "Epoche", "1795–1835");
  const m = await b.aktionen.abschnittAnlegen(s.id, "Merkmale");
  await b.aktionen.karteAnlegen(s.id, "Sehnsucht", "blaue Blume", m.id);
  const w = await b.aktionen.abschnittAnlegen(s.id, "Werke");
  await b.aktionen.karteAnlegen(s.id, "Novalis", "Heinrich von Ofterdingen", w.id);
  // Eine Karte, nachträglich in den ersten Abschnitt gelegt, rückt nach vorn.
  await b.aktionen.karteAnlegen(s.id, "Ironie", "romantische Ironie", m.id);

  const namen = (bestand) => {
    const st = bestand.lesen();
    const derStapel = st.stapel.find((x) => x.id === s.id);
    const ks = st.karten.filter((k) => k.setId === s.id);
    return gliederung(ks, derStapel.abschnitte || [])
      .map((e) => (e.art === "karte" ? e.karte.term : "# " + e.abschnitt.titel));
  };
  assert.deepEqual(namen(b), ["Epoche", "# Merkmale", "Sehnsucht", "Ironie", "# Werke", "Novalis"]);

  // Die Übungsmodi fragen nach `order` ab: Die muss der Anzeige folgen.
  const nachOrder = b.lesen().karten.filter((k) => k.setId === s.id)
    .sort((x, y) => x.order - y.order).map((k) => k.term);
  assert.deepEqual(nachOrder, ["Epoche", "Sehnsucht", "Ironie", "Novalis"]);

  await db._zuruecksetzen();
  let n = await oeffnen();
  assert.deepEqual(namen(n), ["Epoche", "# Merkmale", "Sehnsucht", "Ironie", "# Werke", "Novalis"]);

  uhr += 1000;
  await n.aktionen.abschnittEntfernen(s.id, w.id);
  await db._zuruecksetzen();
  n = await oeffnen();
  assert.deepEqual(namen(n), ["Epoche", "# Merkmale", "Sehnsucht", "Ironie", "Novalis"],
    "Novalis ist noch da, jetzt unter „Merkmale“");
  assert.equal(n.lesen().karten.filter((k) => k.setId === s.id && !k.deleted).length, 4);
});

test("Ziehen unter eine andere Überschrift ordnet die Karte dort ein", async () => {
  const b = await oeffnen();
  const s = await b.aktionen.stapelAnlegen("Romantik");
  const k1 = await b.aktionen.karteAnlegen(s.id, "Epoche", "x");
  const m = await b.aktionen.abschnittAnlegen(s.id, "Merkmale");
  const folge = [abschnittKennung(m.id), k1.id];
  await b.aktionen.kartenGliedern(s.id, folge);
  assert.equal(b.lesen().karten.find((k) => k.id === k1.id).abschnitt, m.id);
});

test("eine Überschrift ziehen: Karten gehören der davor, Abschnitte ordnen sich neu", async () => {
  const b = await oeffnen();
  const s = await b.aktionen.stapelAnlegen("Romantik");
  const k1 = await b.aktionen.karteAnlegen(s.id, "Sehnsucht", "x");
  const m = await b.aktionen.abschnittAnlegen(s.id, "Merkmale");
  const w = await b.aktionen.abschnittAnlegen(s.id, "Werke");
  const k2 = await b.aktionen.karteAnlegen(s.id, "Novalis", "x", w.id);
  // „Werke“ über „Merkmale“ und über Sehnsucht gezogen
  await b.aktionen.kartenGliedern(s.id, [abschnittKennung(w.id), k1.id, abschnittKennung(m.id), k2.id]);
  const st = b.lesen().stapel.find((x) => x.id === s.id);
  assert.deepEqual(st.abschnitte.map((a) => a.titel), ["Werke", "Merkmale"]);
  assert.equal(b.lesen().karten.find((k) => k.id === k1.id).abschnitt, w.id);
  assert.equal(b.lesen().karten.find((k) => k.id === k2.id).abschnitt, m.id);
  assert.deepEqual(ausFolge([abschnittKennung("a"), "x", abschnittKennung("b")]).abschnitte, ["a", "b"]);
  assert.deepEqual(abschnitteOrdnen([{ id: "a" }, { id: "b" }, { id: "c" }], ["c", "a"]).map((x) => x.id), ["c", "a", "b"]);
});

test("eine Sektion direkt unter einer Karte: Was danach kommt, gehört ihr, der Rest bleibt unberührt", async () => {
  const b = await oeffnen();
  const s = await b.aktionen.stapelAnlegen("Romantik");
  const [k1, k2] = [await b.aktionen.karteAnlegen(s.id, "eins", "x"), await b.aktionen.karteAnlegen(s.id, "zwei", "x")];
  const w = await b.aktionen.abschnittAnlegen(s.id, "Werke");
  const k3 = await b.aktionen.karteEinfuegen(s.id, 3);
  const karte = (n, k) => n.lesen().karten.find((x) => x.id === k.id);
  const vorher = [karte(b, k1), karte(b, k3)];
  let gleich = null;
  const versprochen = b.aktionen.abschnittEinfuegen(s.id, 1, (a) => { gleich = a; });
  assert.ok(gleich, "die Kennung ist sofort da, noch im Tipp");
  const m = await versprochen;
  const n = await oeffnen();
  assert.deepEqual(n.lesen().stapel.find((x) => x.id === s.id).abschnitte.map((a) => a.id), [m.id, w.id]);
  assert.deepEqual([k1, k2, k3].map((k) => karte(n, k).abschnitt || null), [null, m.id, w.id]);
  assert.deepEqual([karte(b, k1), karte(b, k3)], vorher, "ohne neuen Zeitstempel");
});

test("eine Karte mitten hinein: zwischen die Nachbarn, in den Abschnitt davor", () => {
  const liste = gliederung(karten, abschnitte);    // k1 k4 #m k3 #w k2
  assert.deepEqual(einfuegeStelle(liste, 0), { abschnitt: null, order: -1 });
  assert.deepEqual(einfuegeStelle([{ art: "karte", karte: { order: 1 } },
    { art: "karte", karte: { order: 2 } }], 1), { abschnitt: null, order: 1.5 });
  assert.equal(einfuegeStelle(liste, 3).abschnitt, "m");      // gleich unter der Überschrift
  assert.equal(einfuegeStelle(liste, 2).abschnitt, null);     // direkt davor: noch oben
  assert.deepEqual(einfuegeStelle([], 0), { abschnitt: null, order: 0 });
  // Kein Platz zwischen gleichen Zahlen: neu zählen.
  assert.equal(einfuegeStelle([{ art: "karte", karte: { order: 3 } },
    { art: "karte", karte: { order: 3 } }], 1).order, null);
});

test("Einfügen speichert nur die neue Karte, auch oft an derselben Stelle", async () => {
  const b = await oeffnen();
  const s = await b.aktionen.stapelAnlegen("Mitte");
  await b.aktionen.karteAnlegen(s.id, "a", "A");
  await b.aktionen.karteAnlegen(s.id, "z", "Z");
  const stand = () => b.lesen().karten.filter((k) => k.setId === s.id)
    .sort((x, y) => x.order - y.order);
  const vorher = new Map(stand().map((k) => [k.id, k.updatedAt]));
  uhr += 1000;
  let sofort = null;
  const neu = await b.aktionen.karteEinfuegen(s.id, 1, (k) => { sofort = k; });
  assert.equal(sofort.id, neu.id);
  assert.deepEqual(stand().map((k) => k.term), ["a", "", "z"]);
  for (const k of stand()) if (k.id !== neu.id) assert.equal(k.updatedAt, vorher.get(k.id));
  // Sehr oft an dieselbe Stelle: Die Reihenfolge bleibt eindeutig.
  for (let i = 0; i < 70; i++) await b.aktionen.karteEinfuegen(s.id, 1);
  const reihe = stand();
  assert.equal(reihe.length, 73);
  assert.equal(reihe[0].term, "a");
  assert.equal(reihe[72].term, "z");
  assert.equal(new Set(reihe.map((k) => k.order)).size, 73);
  assert.equal(reihe[71].id, neu.id);                  // die erste Einfügung ist nach hinten gerückt
  // Nach dem Neustart genauso.
  const b2 = await oeffnen();
  assert.deepEqual(b2.lesen().karten.filter((k) => k.setId === s.id)
    .sort((x, y) => x.order - y.order).map((k) => k.id), reihe.map((k) => k.id));
});
