/* Ein Gerät: eigener Thread, eigene Datenbank, der echte Code der App. */
import { workerData, parentPort } from "node:worker_threads";
import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";

const echt = Date.now;
let versatz = workerData.versatz || 0;
Date.now = () => echt() + versatz;
const uhr = (ms) => { versatz = ms; };

const db = await import("../../src/core/db.js");
const cloud = await import("../../src/core/cloud.js");
const { erzeugeBestand } = await import("../../src/core/bestand.js");
let b;
/** Ein leeres Gerät, angemeldet. */
const neu = async () => {
  await cloud.zugangSchreiben({ url: "http://127.0.0.1:" + workerData.port, key: "x".repeat(30) });
  await cloud.anmelden("a@example.org", "p");
  b = erzeugeBestand();
  await b.aktionen.laden();
};
/* Mit fester Saat, damit eine zufällige Folge zweimal dieselben Kennungen bekommt. */
const leeren = async (saat = 1) => {
  let z = saat;
  Math.random = () => { z = (z * 48271) % 2147483647; return z / 2147483647; };
  await db._zuruecksetzen(); globalThis.indexedDB = new IDBFactory(); await neu(); };
await neu();

const gleichAb = async () => {
  const e = await cloud.abgleichen();
  await b.aktionen.neuLaden(e.betroffen);
  return e;
};
parentPort.on("message", async ({ nummer, code, wert }) => {
  try {
    const lauf = new Function("db", "cloud", "b", "A", "uhr", "gleichAb", "leeren", "wert", "return (" + code + ")()");
    parentPort.postMessage({ nummer, ergebnis: await lauf(db, cloud, b, b.aktionen, uhr, gleichAb, leeren, wert) });
  } catch (e) { parentPort.postMessage({ nummer, fehler: String(e.stack || e) }); }
});
parentPort.postMessage({ nummer: 0 });
