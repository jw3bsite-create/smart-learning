/*
 * Zu welchem Konto die Daten eines Geräts gehören (core/konto.js, 2.12.2026).
 * Vorher gingen nach einem Kontowechsel fremde Daten ins neue Konto hinaus.
 */
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";
import * as db from "../src/core/db.js";
import { erzeugeBestand } from "../src/core/bestand.js";
import { lokalSichern } from "../src/core/tagessicherung.js";
import { kontoLage, istPersoenlicherMerker, kopieSichtbar, kontoName } from "../src/core/konto.js";

test("die Lage: passt, binden, unklar, fremd", () => {
  const a = { id: "a", email: "a@x.de" }, b = { id: "b", email: "b@x.de" };
  assert.equal(kontoLage({ gebunden: a, aktuell: a, schonAbgeglichen: true }), "passt");
  assert.equal(kontoLage({ gebunden: null, aktuell: a, schonAbgeglichen: false }), "binden", "erstes Mal: binden");
  assert.equal(kontoLage({ gebunden: null, aktuell: a, schonAbgeglichen: true }), "unklar", "Geräte von vorher: fragen");
  assert.equal(kontoLage({ gebunden: a, aktuell: b, schonAbgeglichen: true }), "fremd");
  assert.equal(kontoLage({ gebunden: a, aktuell: b, schonAbgeglichen: false }), "fremd", "auch ohne Abgleich: fremd");
  assert.equal(kontoName(a), "a@x.de");
});

test("im Gerät bleiben nur Anzeige-Vorlieben, alles andere gehört zur Person", () => {
  for (const m of ["kk:abrufRunde", "kk:karteikarten:s123", "kk:lernen:s123", "kk:vorschlagWeg:doppelt", "kk:doppelte",
    "kk:thema:s1", "kk:erklaerung:e1", "kk:abrufStapel:f1", "kk:bestzeit:s1", "kk:meteor:s1", "kk:saeulenHinweis",
    "kk:tagesfrage", "kk:letzteKarteikarten", "kk:etwasNeues", "anchor-umzug"]) assert.ok(istPersoenlicherMerker(m), m);
  for (const m of ["kk:abrufGroesse", "kk:stapelSortierung", "kk:lernenRichtung", "kk:hinweis:wischen", "anchor:stimmen",
    "anchor:aussehen", "karteikasten-anmeldung", "fremd"]) assert.ok(!istPersoenlicherMerker(m), m);
});

test("wem eine Kopie gezeigt wird", () => {
  const a = { id: "a", email: "a@x.de" }, b = { id: "b", email: "b@x.de" };
  assert.ok(kopieSichtbar(null, null) && kopieSichtbar(null, a), "ohne Angabe, solange niemand anders kam");
  assert.ok(kopieSichtbar(a, a) && !kopieSichtbar(a, b));
  assert.ok(kopieSichtbar(a, null), "ein Gerät ohne Konto: Rettung geht vor");
  assert.ok(kopieSichtbar(a, { id: "neu", email: "A@x.de" }), "Konto gelöscht und mit derselben Adresse neu angelegt");
  assert.ok(!kopieSichtbar({ id: null, ausser: b }, b) && kopieSichtbar({ id: null, ausser: b }, a), "Vorgänger unbekannt");
});

let uhr = Date.now();
beforeEach(async () => {
  await db._zuruecksetzen();
  globalThis.indexedDB = new IDBFactory();
  uhr = Date.now();
});

test("neu beginnen: Kopie in der Sicherung, Daten leer, Einstellungen bleiben", async () => {
  const b = erzeugeBestand({ jetzt: () => uhr });
  await b.aktionen.laden();
  const s = await b.aktionen.stapelAnlegen("Romantik");
  await b.aktionen.karteAnlegen(s.id, "Novalis", "Blaue Blume");
  await b.aktionen.setzeEinstellung("akzent", "#ff0000");
  await b.aktionen.datenFuerKontowechselLeeren({ neu: { id: "b", email: "b@x.de" } });
  const z = b.lesen();
  assert.equal(z.stapel.length, 0);
  assert.equal(z.karten.length, 0);
  assert.equal(z.einstellungen.akzent, "#ff0000", "Gerätevorlieben bleiben");
  const k = (await kopienRoh()).find((x) => x.grund === "kontowechsel");
  assert.ok(k, "eine Kopie liegt in der Sicherung");
  assert.equal(k.daten.cards.length, 1);
});

/* -------------------- Zwei Konten an einem Gerät -------------------- */

const ANNA = { id: "anna", email: "anna@example.org" }, BEN = { id: "ben", email: "ben@example.org" };
/* core/ki.js lädt die Anweisungen als .md, das kann Node nicht. */
const ki = { zugangLesen: async () => ({ modell: "", schluessel: "", ...(await db.getSetting("ki", null)) }), zugangSchreiben: (z) => db.setSetting("ki", z) };
const kopienRoh = () => new Promise((f) => {
  const q = indexedDB.open("karteikasten-sicherung");
  q.onsuccess = () => { const r = q.result.transaction("stand").objectStore("stand").getAll(); r.onsuccess = () => { q.result.close(); f(r.result); }; };
});
async function annasGeraet() {
  await db.setSetting("wolkeKonto", ANNA);
  await db.setSetting("wolkeGesendet", 7);
  await db.setSetting("wolke", { url: "https://probe.supabase.co", key: "CLOUDWORT" });
  await db.setSetting("kurzbefehl", { adresse: "https://probe.supabase.co/x?schluessel=KURZWORT" });
  await db.setSetting("erinnerung", { an: true, stunde: 18, push: true });
  await ki.zugangSchreiben({ anbieter: "openai", modell: "probe", schluessel: "KIWORT" });
  await db.put("kilog", { id: "p1", zeit: 1, zweck: "Annas Zweck" });
  await db.put("ueberholt", { id: "u1", ablage: "cards", satzId: "x", felder: ["term"], zeit: uhr });
  const b = erzeugeBestand({ jetzt: () => uhr });
  await b.aktionen.laden();
  const s = await b.aktionen.stapelAnlegen("Annas Stapel");
  await b.aktionen.karteAnlegen(s.id, "Annas Karte", "x");
  const n = await b.aktionen.notenfachAnlegen({ fach: "Mathe", halbjahr: "J1.1" });
  assert.ok(n || b.lesen().notenfaecher.length);
  await b.aktionen.setzeEinstellung("akzent", "#ff0000");
  await b.aktionen.setzeEinstellung("planerParameter", { w: [1, 2, 3], seit: 1 });
  await b.aktionen.setzeEinstellung("zuletztStapel", s.id);
  return b;
}
const wechsel = (b, neu, merker = {}) => b.aktionen.datenFuerKontowechselLeeren({ neu, merker });

test("anderes Konto, neu beginnen: vom Vorgänger bleibt nichts, was zur Person gehört", async () => {
  const b = await annasGeraet();
  await wechsel(b, BEN);
  const z = b.lesen();
  assert.deepEqual([z.stapel.length, z.karten.length, z.notenfaecher.length], [0, 0, 0]);
  for (const ablage of ["kilog", "ueberholt", "ausgang", "stellen", "sessions"]) assert.equal((await db.all(ablage)).length, 0, ablage);
  assert.equal((await ki.zugangLesen()).schluessel, "");
  assert.equal((await ki.zugangLesen()).modell, "");
  for (const e of ["kurzbefehl", "erinnerung", "wolkeEingabe"]) assert.equal(await db.getSetting(e, null), null, e);
  assert.deepEqual([z.einstellungen.planerParameter, z.einstellungen.zuletztStapel, z.einstellungen.akzent], [null, null, "#ff0000"]);
  assert.deepEqual((await db.getSetting("einstellungen")).planerParameter, null);
  assert.deepEqual(await db.getSetting("wolkeKonto"), BEN, "im selben Zug an das neue Konto gebunden");
  assert.equal((await db.getSetting("wolke")).key, "CLOUDWORT", "dieselbe Cloud bleibt eingetragen");
});

test("Kopien gehören zu einem Konto: das andere sieht sie nicht, und sie werden dafür nicht gelöscht", async () => {
  const b = await annasGeraet();
  await lokalSichern(uhr);
  await wechsel(b, BEN);
  assert.equal((await db.sicherungen()).length, 0, "Ben sieht keine von Annas Kopien");
  assert.equal((await kopienRoh()).length, 2, "sie sind aber noch da");
  assert.equal(await lokalSichern(uhr), true, "Ben bekommt am selben Tag seine eigene");
  for (let i = 0; i < 10; i++) { await db.sicherungAnlegen("taeglich"); await db.sicherungAnlegen("vor-ersetzen"); }
  const alle = await kopienRoh();
  assert.equal(alle.filter((k) => (k.daten.cards || []).some((c) => c.term === "Annas Karte")).length, 2, "Bens Kopien verdrängen Annas nicht");
  await wechsel(b, ANNA);
  assert.deepEqual((await db.sicherungen()).map((k) => k.grund).sort(), ["kontowechsel", "taeglich"], "Anna sieht wieder genau ihre");
});

test("kommt der Vorgänger zurück, findet er alles wieder, auch was nie in der Cloud war", async () => {
  const b = await annasGeraet();
  const vorher = b.lesen(), merker = { "kk:thema:s1": '"angefangener Text"', "kk:erklaerung:e1": '"Entwurf"' };
  assert.deepEqual(await wechsel(b, BEN, merker), {}, "Ben bekommt keine fremden Merker");
  const s = await b.aktionen.stapelAnlegen("Bens Stapel");
  await b.aktionen.karteAnlegen(s.id, "Bens Karte", "y");
  assert.deepEqual(await wechsel(b, ANNA, { "kk:thema:s2": '"Bens Text"' }), merker);
  const z = b.lesen();
  assert.deepEqual(z.karten, vorher.karten);
  assert.deepEqual(z.notenfaecher, vorher.notenfaecher);
  assert.deepEqual([z.einstellungen.planerParameter, z.einstellungen.zuletztStapel], [vorher.einstellungen.planerParameter, vorher.einstellungen.zuletztStapel]);
  assert.deepEqual([(await db.all("kilog")).map((k) => k.zweck), (await db.all("ueberholt")).map((u) => u.id)], [["Annas Zweck"], ["u1"]]);
  assert.equal((await db.all("ausgang")).length, 0, "was fehlt, findet die Inventur, ohne alles neu zu schicken");
  assert.equal(await db.getSetting("wolkeInventur"), 0);
  const zugang = await ki.zugangLesen();
  assert.deepEqual([zugang.modell, zugang.schluessel], ["probe", ""], "nur den Schlüssel trägt sie neu ein");
  const e = await db.getSetting("erinnerung");
  assert.deepEqual([e.stunde, e.push], [18, false]);
});

test("Schlüssel stehen in keiner Kopie, auch nicht mehr in alten", async () => {
  await annasGeraet();
  const q = await new Promise((f) => { const r = indexedDB.open("karteikasten-sicherung", 1); r.onupgradeneeded = () => r.result.createObjectStore("stand", { keyPath: "id" }); r.onsuccess = () => f(r.result); });
  await new Promise((f) => { const t = q.transaction("stand", "readwrite"); t.objectStore("stand").put({ id: "alt", grund: "taeglich", zeit: 5,
    daten: { cards: [], settings: [{ key: "ki", value: { modell: "m", schluessel: "KIWORT" } }, { key: "wolke", value: { key: "CLOUDWORT" } }, { key: "einstellungen", value: { a: 1 } }] } }); t.oncomplete = f; });
  q.close();
  await db.sicherungAnlegen("taeglich");
  const text = JSON.stringify(await kopienRoh());
  assert.doesNotMatch(text, /KIWORT|CLOUDWORT|KURZWORT/);
  assert.equal((await db.sicherungen()).length, 2, "die alte Kopie selbst bleibt");
});

test("eine Kopie zurückholen lässt die heutigen Schlüssel stehen", async () => {
  const b = await annasGeraet();
  await db.sicherungAnlegen("taeglich");
  await ki.zugangSchreiben({ ...(await ki.zugangLesen()), schluessel: "HEUTIGES" });
  const [k] = await db.sicherungen();
  await b.aktionen.ausSicherung(await db.kopieAlsSicherung(k.id), true);
  assert.equal((await ki.zugangLesen()).schluessel, "HEUTIGES");
  assert.equal((await db.getSetting("wolke")).key, "CLOUDWORT");
  assert.match((await db.getSetting("kurzbefehl")).adresse, /KURZWORT/);
});

test("Kopien ohne Angabe gehören dem, der vor dem Wechsel da war", async () => {
  const b = erzeugeBestand({ jetzt: () => uhr });
  await b.aktionen.laden();
  await b.aktionen.stapelAnlegen("vor der Cloud");
  await db.sicherungAnlegen("umbau");
  await db.setSetting("wolkeKonto", ANNA);
  assert.equal((await db.sicherungen()).length, 1);
  await wechsel(b, BEN);
  assert.equal((await db.sicherungen()).length, 0);
  await wechsel(b, ANNA);
  assert.equal((await db.sicherungen()).filter((k) => k.grund === "umbau").length, 1);
});

test("war der Vorgänger unbekannt, bleiben die Kopien dem neuen Konto verborgen und sonst erreichbar", async () => {
  const b = erzeugeBestand({ jetzt: () => uhr });
  await b.aktionen.laden();
  await b.aktionen.stapelAnlegen("von irgendwem");
  await db.sicherungAnlegen("taeglich");
  await wechsel(b, BEN);
  assert.equal((await db.sicherungen()).length, 0);
  await wechsel(b, ANNA);
  assert.deepEqual((await db.sicherungen()).map((k) => k.grund).sort(), ["kontowechsel", "taeglich"]);
});

test("dasselbe Konto nach dem Abmelden: nichts wird geleert, nichts gefragt", () => {
  assert.equal(kontoLage({ gebunden: ANNA, aktuell: { ...ANNA }, schonAbgeglichen: true, ausLink: true }), "passt");
});
