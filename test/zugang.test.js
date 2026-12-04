/*
 * Zugang per Link (4.12.2026): Ein Link darf eine schon eingetragene
 * Cloud-Adresse nicht still ersetzen — sonst lenkte ein untergeschobener
 * Verweis die App auf ein fremdes Projekt.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "fake-indexeddb/auto";

const speicher = new Map();
globalThis.window = {
  sessionStorage: {
    getItem: (k) => (speicher.has(k) ? speicher.get(k) : null),
    setItem: (k, v) => speicher.set(k, String(v)),
    removeItem: (k) => speicher.delete(k),
  },
  location: { pathname: "/", href: "https://app.example.org/" },
  history: { state: null, replaceState() {} },
  dispatchEvent() {},
};
globalThis.HashChangeEvent ??= class { constructor(t) { this.type = t; } };

const wolke = await import("../src/core/cloud.js");

const SCHLUESSEL = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.abc-_.def";
const eigen = { url: "https://eigenes.supabase.co", key: SCHLUESSEL };
const fremd = { url: "https://fremdes.supabase.co", key: SCHLUESSEL };

test("ohne eingetragene Adresse: der Link wird übernommen", async () => {
  await wolke.zugangUebernehmen(eigen);
  assert.equal((await wolke.zugangLesen()).url, eigen.url);
  assert.equal(wolke.zugangUebernahmeAbholen(), true);
  assert.equal(await wolke.zugangAusstehend(), null);
});

test("dieselbe Adresse noch einmal: kein Rückfragen", async () => {
  await wolke.zugangUebernehmen(eigen);
  assert.equal(await wolke.zugangAusstehend(), null);
  wolke.zugangUebernahmeAbholen();
});

test("eine andere Adresse: erst fragen, abgelehnt bleibt die eigene", async () => {
  await wolke.zugangUebernehmen(fremd);
  assert.equal((await wolke.zugangLesen()).url, eigen.url, "nicht still ersetzt");
  assert.equal(wolke.zugangUebernahmeAbholen(), false);
  const z = await wolke.zugangAusstehend();
  assert.equal(z.url, fremd.url);
  assert.equal(z.bisher, eigen.url);
  assert.equal(await wolke.zugangAusstehendErledigen(false), false);
  assert.equal((await wolke.zugangLesen()).url, eigen.url);
  assert.equal(await wolke.zugangAusstehend(), null);
});

test("eine andere Adresse, bestätigt: wird eingetragen", async () => {
  await wolke.zugangUebernehmen(fremd);
  assert.equal(await wolke.zugangAusstehendErledigen(true), true);
  assert.equal((await wolke.zugangLesen()).url, fremd.url);
});
