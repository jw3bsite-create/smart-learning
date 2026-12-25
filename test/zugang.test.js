/*
 * Zugang per Link: Was in einem Link steht, gilt erst nach einem Ja, mit der
 * Adresse im Klartext. Und kam die Anmeldung aus einem Link, fragt der erste
 * Abgleich, ob das Konto das eigene ist.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "fake-indexeddb/auto";
import { starteCloud } from "./hilfen/cloud-nachbau.mjs";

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
const db = await import("../src/core/db.js");
const { passwortVergessen } = await import("../src/core/cloudkonto.js");

const SCHLUESSEL = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.abc-_.def";
const eigen = { url: "https://eigenes.supabase.co", key: SCHLUESSEL };
const fremd = { url: "https://fremdes.supabase.co", key: SCHLUESSEL };

test("ohne eingetragene Adresse: erst fragen, abgelehnt bleibt alles leer", async () => {
  await wolke.zugangUebernehmen(eigen);
  assert.equal((await wolke.zugangLesen()).url, "", "nichts still eingetragen");
  const z = await wolke.zugangAusstehend();
  assert.deepEqual([z.url, z.bisher], [eigen.url, ""]);
  assert.equal(await wolke.zugangAusstehendErledigen(false), false);
  assert.equal((await wolke.zugangLesen()).url, "");
  assert.equal(await wolke.zugangAusstehend(), null, "nur einmal gefragt");
});

test("ohne eingetragene Adresse, bestätigt: wird eingetragen", async () => {
  await wolke.zugangUebernehmen(eigen);
  assert.equal(await wolke.zugangAusstehendErledigen(true), true);
  assert.equal((await wolke.zugangLesen()).url, eigen.url);
});

test("genau derselbe Zugang noch einmal: keine Frage", async () => {
  await wolke.zugangUebernehmen(eigen);
  assert.equal(await wolke.zugangAusstehend(), null);
  assert.equal(wolke.zugangUebernahmeAbholen(), true);
});

test("dieselbe Adresse mit anderem Schlüssel: erst fragen", async () => {
  await wolke.zugangUebernehmen({ ...eigen, key: SCHLUESSEL + "x" });
  assert.equal((await wolke.zugangLesen()).key, SCHLUESSEL);
  assert.ok(await wolke.zugangAusstehend());
  await wolke.zugangAusstehendErledigen(false);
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

test("die Frage nennt die Adresse und sagt „eintragen“ oder „ersetzen“", () => {
  const neu = wolke.zugangFrage({ url: fremd.url, bisher: "" });
  assert.match(neu.titel + neu.ja, /eintragen/i);
  assert.match(neu.text, /fremdes\.supabase\.co/);
  assert.doesNotMatch(neu.titel + neu.text + neu.nein, /ersetzen|bisher/i);
  const statt = wolke.zugangFrage({ url: fremd.url, bisher: eigen.url });
  assert.match(statt.titel, /ersetzen/);
  assert.match(statt.text, /fremdes\.supabase\.co[^]*eigenes\.supabase\.co/);
  assert.match(wolke.zugangFrage({ url: eigen.url, bisher: eigen.url }).text, /Schlüssel/);
});

/* ---------------- Der erste Abgleich nach einer Anmeldung --------------- */

const mitCloud = async (fn) => {
  const cloud = await starteCloud();
  try {
    for (const ablage of ["cards", "noten", "settings", "ausgang"]) await db.clear(ablage);
    await wolke.zugangSchreiben({ url: "http://127.0.0.1:" + cloud.port, key: SCHLUESSEL });
    await fn(cloud);
  } finally { cloud.zu(); }
};
/* Eine Anmeldung, die nicht aus dem Passwortfeld kommt. */
const perLink = async (cloud) => {
  const { access_token, refresh_token } = cloud.sitzung();
  await (await wolke.verbinde()).auth.setSession({ access_token, refresh_token });
};
const karte = () => db.put("cards", { id: "k1", setId: "s1", term: "Haus", definition: "house", updatedAt: 5 });
const frage = async () => { try { await wolke.abgleichen(); return null; } catch (f) { return f.konto || Promise.reject(f); } };

test("über einen Link angemeldet, Karten auf dem Gerät: erst fragen, nichts geht hinaus", () => mitCloud(async (cloud) => {
  await karte();
  await perLink(cloud);
  const f = await frage();
  assert.equal(f?.lage, "unklar");
  assert.equal(f.ausLink, true);
  assert.equal(cloud.zeilen.size, 0);
  assert.equal(await db.getSetting("wolkeKonto", null), null, "nicht still gebunden");
  await wolke.kontoBinden(f.aktuell);
  assert.equal(await frage(), null, "danach nie wieder");
  assert.equal(cloud.zeilen.size, 1);
}));

test("über einen Link angemeldet, das Gerät ist noch leer: auch dann fragen, die Karten kommen ja erst", () => mitCloud(async (cloud) => {
  await perLink(cloud);
  assert.equal((await frage())?.lage, "unklar");
  assert.equal(await db.getSetting("wolkeKonto", null), null);
}));

test("mit dem Passwort angemeldet: keine Frage, auch mit Karten", () => mitCloud(async (cloud) => {
  await karte();
  await wolke.anmelden("a@example.org", "nur-zur-probe");
  assert.equal(await frage(), null);
  assert.equal(cloud.zeilen.size, 1);
}));

for (const [was, tun] of [
  ["das Konto hier angelegt", () => wolke.registrieren("A@Example.org", "nur-zur-probe")],
  ["das Passwort hier zurückgesetzt", () => passwortVergessen("a@example.org")],
]) test("Link aus der Mail, " + was + ": keine Frage", () => mitCloud(async (cloud) => {
  await karte();
  await tun();
  await perLink(cloud);
  assert.equal(await frage(), null);
  assert.equal(cloud.zeilen.size, 1);
}));

test("hier mit einer anderen Adresse angelegt, dann ein Link: fragen", () => mitCloud(async (cloud) => {
  await karte();
  await wolke.registrieren("ich@example.org", "nur-zur-probe");
  await perLink(cloud);
  assert.equal((await frage())?.lage, "unklar");
}));

test("die Eingabe zählt nur für die Cloud, in der sie geschah", () => mitCloud(async () => {
  await karte();
  await wolke.registrieren("a@example.org", "nur-zur-probe");
  const zweite = await starteCloud();
  try {
    await wolke.zugangSchreiben({ url: "http://127.0.0.1:" + zweite.port, key: SCHLUESSEL });
    await perLink(zweite);
    assert.equal((await frage())?.lage, "unklar");
  } finally { zweite.zu(); }
}));

test("ein schon verbundenes Gerät merkt nichts, auch bei einem neuen Link aus der Mail", () => mitCloud(async (cloud) => {
  await karte();
  await db.setSetting("wolkeKonto", { id: "u", email: "a@example.org" });
  await db.setSetting("wolkeGesendet", 7);
  await perLink(cloud);
  assert.equal(await frage(), null);
}));

test("die Vorschau für die Erinnerung geht erst hinaus, wenn das Konto feststeht", () => mitCloud(async (cloud) => {
  const { lageSchreiben } = await import("../src/core/push.js");
  let anfragen = 0;
  cloud.haken.scheitern = (weg) => { if (weg.includes("anchor_lage")) anfragen += 1; return false; };
  await perLink(cloud);
  await lageSchreiben([{ tag: "2026-12-25", anzahl: 3 }]);
  assert.equal(anfragen, 0);
  await db.setSetting("wolkeKonto", { id: "u", email: "a@example.org" });
  await lageSchreiben([{ tag: "2026-12-25", anzahl: 3 }]);
  assert.equal(anfragen, 1);
}));

test("ein Gerät von früher, das nie vermerkte, zu wem es gehört: dieselbe Frage wie bisher", () => mitCloud(async (cloud) => {
  await db.setSetting("wolkeGesendet", 7);
  await perLink(cloud);
  const f = await frage();
  assert.deepEqual([f.lage, f.ausLink], ["unklar", false]);
}));
