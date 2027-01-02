/*
 * Der Umzug vom PC: Der Link bringt Zugang und Zahlen mit, und die neue
 * Fassung erkennt, ob alles angekommen ist.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { probeAusLink, probeUmgelegt, umzugAusText, umzugslage, umzugLink, umzugAusLink, umzugPruefen, umzugsziel, zaehlen, VEROEFFENTLICHT } from "../src/core/umzug.js";
import { zugangAusLink, zugangAusText } from "../src/core/cloud.js";

const zugang = { url: "https://abcdefghijklmnop.supabase.co", key: "sb_publishable_AbC123xyz_456" };

test("der Link führt in die veröffentlichte Fassung und bringt Zugang und Zahlen mit", () => {
  const link = umzugLink(zugang, { stapel: 7, karten: 64, zeit: 1700000000000 });
  const url = new URL(link);
  assert.equal(url.origin + url.pathname, VEROEFFENTLICHT);
  assert.deepEqual(umzugAusLink(url.search), { stapel: 7, karten: 64, zeit: 1700000000000 });
  assert.deepEqual(zugangAusLink(url.search), zugang, "der Zugang zur Cloud kommt heil an");
});

test("ohne Cloud: nur die Zahlen, kein Zugang", () => {
  const url = new URL(umzugLink(null, { stapel: 2, karten: 10, zeit: 5 }));
  assert.equal(zugangAusLink(url.search), null);
  assert.equal(umzugAusLink(url.search).karten, 10);
});

test("Fremdes in der Adresse wird nicht als Umzug gelesen", () => {
  assert.equal(umzugAusLink("?umzug=7-x-1"), null);
  assert.equal(umzugAusLink(""), null);
});

test("gezählt wird ohne Gelöschtes", () => {
  assert.deepEqual(zaehlen({ stapel: [{}, { deleted: true }], karten: [{}, {}, { deleted: true }] }),
    { stapel: 1, karten: 2 });
});

test("vollständig erst, wenn alle Stapel und Karten da sind; mehr ist kein Fehler", () => {
  const soll = { stapel: 7, karten: 64 };
  assert.equal(umzugPruefen(soll, { stapel: 7, karten: 63 }).vollstaendig, false);
  assert.equal(umzugPruefen(soll, { stapel: 7, karten: 64 }).vollstaendig, true);
  assert.equal(umzugPruefen(soll, { stapel: 9, karten: 80 }).vollstaendig, true);
  assert.equal(umzugPruefen(null, { stapel: 1, karten: 1 }), null);
});

test("Umzugsziel: ohne neue Adresse nur vom eigenen Rechner, mit ihr von überall sonst", () => {
  assert.equal(umzugsziel("http://localhost:5180/#/start", null), VEROEFFENTLICHT);
  assert.equal(umzugsziel("http://127.0.0.1:4173/", null), VEROEFFENTLICHT);
  assert.equal(umzugsziel(VEROEFFENTLICHT + "#/start", null), null);
  assert.equal(umzugsziel("https://localhost.beispiel.de/", null), null);
  const neu = "https://neu.beispiel.de/";
  assert.equal(umzugsziel(VEROEFFENTLICHT + "#/start", neu), neu);
  assert.equal(umzugsziel("http://localhost:5180/", neu), neu);
  assert.equal(umzugsziel(neu + "#/einstellungen/daten", neu), null, "dort angekommen");
});

test("die alte Adresse fragt einmal am Tag, nie mitten in einer Runde, und nur mit Ziel", () => {
  const u = { ziel: "https://neu.example.com/", heute: "2027-01-02" };
  assert.equal(umzugslage(u), "fragen");
  assert.equal(umzugslage({ ...u, ziel: null }), null);
  assert.equal(umzugslage({ ...u, rundeOffen: true }), null);
  assert.equal(umzugslage({ ...u, spaeter: "2027-01-02" }), null);
  assert.equal(umzugslage({ ...u, spaeter: "2027-01-01" }), "fragen");
  assert.equal(umzugslage({ ...u, leer: true }), "leer");
  assert.equal(umzugslage({ ...u, umgezogen: { zeit: 1 }, spaeter: "2027-01-02" }), "umgezogen");
});

test("der versteckte Schalter führt nur an die eigene neue Adresse", () => {
  assert.equal(probeAusLink("?umzugsprobe=an", VEROEFFENTLICHT), "https://anchor-abi.web.app/");
  assert.equal(probeAusLink("?umzugsprobe=aus", VEROEFFENTLICHT), "");
  assert.equal(probeAusLink("", VEROEFFENTLICHT), null);
  assert.equal(probeAusLink("?umzugsprobe=https://boese.example.com/", VEROEFFENTLICHT), null);
  assert.equal(probeAusLink("?umzugsprobe=http://localhost:1/", VEROEFFENTLICHT), null);
  assert.equal(probeAusLink("?umzugsprobe=http://localhost:1/", "http://localhost:2/"), "http://localhost:1/");
});

test("ein eingefügter Link gibt Zugang und Zahlen her, auch mit Worten darum", () => {
  const link = umzugLink(zugang, { stapel: 7, karten: 64, zeit: 5 }, "https://neu.beispiel.de/");
  for (const text of [link, "  " + link + "\n", "Hier: " + link + " bis gleich"]) {
    assert.deepEqual(zugangAusText(text), zugang);
    assert.deepEqual(umzugAusText(text), { stapel: 7, karten: 64, zeit: 5 });
  }
  for (const text of ["", null, zugang.url, "https://x.de/?zugang=Unfug", "zugang=abc"]) assert.equal(zugangAusText(text), null);
  assert.equal(umzugAusText(zugang.url), null);
});

test("der Schalter in der App legt um und tut an der neuen Adresse nichts", () => {
  const neu = probeUmgelegt(VEROEFFENTLICHT + "#/start", null);
  assert.equal(neu, probeAusLink("?umzugsprobe=an", VEROEFFENTLICHT));
  assert.equal(probeUmgelegt(VEROEFFENTLICHT, neu), "");
  assert.equal(probeUmgelegt(neu + "#/start", null), null);
});
