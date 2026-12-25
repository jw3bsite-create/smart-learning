/* Was bei einem Abbruch übrig bleibt: Abgleich, Notsicherung und der Vorrat für den Betrieb ohne Netz. */
import "fake-indexeddb/auto";
import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import * as db from "../src/core/db.js";
import { abgleichLaufen } from "../src/core/abgleichlauf.js";

test("Bricht der Abgleich ab, nennt er, was schon eingespielt ist", async () => {
  await db.setSetting("wolkeInventur", Date.now());
  const zeile = { art: "ordner", id: "o1", updated_at: 1000, geaendert: 1000, deleted: false, daten: { id: "o1", name: "Von drüben", updatedAt: 1000 } };
  let seite = 0;
  const frage = { then: (ja) => ja(seite++ ? { error: { message: "Netz weg" } } : { data: [zeile] }) };
  for (const f of ["select", "eq", "gt", "gte", "or", "order", "limit"]) frage[f] = () => frage;
  const lauf = abgleichLaufen({ k: { from: () => frage }, benutzer: { id: "u" }, tabelle: "t", eimer: "e", arten: { folders: "ordner" },
    fehlerZu: (e) => new Error(e.message), melde: () => {} });
  await assert.rejects(lauf, (e) => { assert.deepEqual(e.betroffen, { folders: ["o1"] }); return true; });
});

test("Die Notsicherung lässt weg, was sie nicht lesen kann, statt es leer zu nennen", async () => {
  const { notsicherungInhalt } = await import("../src/core/notsicherung.js");
  const daten = await notsicherungInhalt(async (ablage) => { if (ablage === "cards") throw new Error("kaputt"); return [{ id: ablage }]; });
  assert.equal("karten" in daten, false);
  assert.deepEqual(daten.fehlt, ["karten"]);
  assert.deepEqual(daten.stapel, [{ id: "sets" }]);
});

/** Der Dienst-Arbeiter mit einem Vorrat im Speicher. `fehlt` sind Dateien, die nicht ankommen. */
function einrichten(fehlt, alt = {}) {
  const lager = new Map(Object.entries(alt)), hoerer = {}, geholt = [];
  const cache = { add: async (p) => { geholt.push(p); if (fehlt.includes(p)) throw new TypeError("Netz"); }, put: async () => {} };
  const caches = { open: async (n) => { lager.set(n, lager.get(n) || {}); return cache; }, delete: async (n) => lager.delete(n), keys: async () => [...lager.keys()],
    match: async (p) => (Object.values(alt).some((x) => x[p]) ? "da" : undefined) };
  const text = readFileSync(new URL("../public/sw.js", import.meta.url), "utf8").replace('"__STAND__"', '"neu"')
    .replace('"__DATEIEN__"', '["assets/app.js", "assets/schrift.woff2"]');
  const self = { registration: { scope: "https://beispiel.de/anchor/" }, addEventListener: (n, f) => { hoerer[n] = f; }, location: { origin: "https://beispiel.de" } };
  vm.runInNewContext(text, { self, caches, URL, Promise, Array, TypeError, fetch: mock.fn() });
  let versprechen;
  hoerer.install({ waitUntil: (p) => { versprechen = p; } });
  return { versprechen, lager, geholt };
}

test("Fehlt der neuen Fassung ein Skript, bleibt die alte samt Vorrat", async () => {
  const { versprechen, lager } = einrichten(["/anchor/assets/app.js"], { "anchor-alt": {} });
  await assert.rejects(versprechen);
  assert.deepEqual([...lager.keys()], ["anchor-alt"]);
});

test("Eine fehlende Schrift hält die neue Fassung nicht auf, und Vorhandenes wird nicht neu geladen", async () => {
  const { versprechen, lager, geholt } = einrichten(["/anchor/assets/schrift.woff2"], { "anchor-alt": { "/anchor/assets/app.js": true } });
  await versprechen;
  assert.ok(lager.has("anchor-neu"));
  assert.equal(geholt.includes("/anchor/assets/app.js"), false);
});
