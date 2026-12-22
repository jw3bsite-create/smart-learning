/* Ein Gerät: eigener Thread, eigene Datenbank, der echte Code der App. */
import { workerData, parentPort } from "node:worker_threads";
import "fake-indexeddb/auto";

const echt = Date.now;
let versatz = workerData.versatz || 0;
Date.now = () => echt() + versatz;
const uhr = (ms) => { versatz = ms; };

const db = await import("../../src/core/db.js");
const cloud = await import("../../src/core/cloud.js");
const { erzeugeBestand } = await import("../../src/core/bestand.js");
await cloud.zugangSchreiben({ url: "http://127.0.0.1:" + workerData.port, key: "x".repeat(30) });
await cloud.anmelden("a@example.org", "p");
const b = erzeugeBestand();
await b.aktionen.laden();

const gleichAb = async () => {
  const e = await cloud.abgleichen();
  await b.aktionen.neuLaden(e.betroffen);
  return e;
};
parentPort.on("message", async ({ nummer, code, wert }) => {
  try {
    const lauf = new Function("db", "cloud", "b", "A", "uhr", "gleichAb", "wert", "return (" + code + ")()");
    parentPort.postMessage({ nummer, ergebnis: await lauf(db, cloud, b, b.aktionen, uhr, gleichAb, wert) });
  } catch (e) { parentPort.postMessage({ nummer, fehler: String(e.stack || e) }); }
});
parentPort.postMessage({ nummer: 0 });
