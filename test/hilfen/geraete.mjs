/*
 * Geräte für die Prüfungen des Abgleichs. Eine Funktion läuft dort mit
 *   db, cloud, b (Bestand), A (Aktionen), uhr(ms), gleichAb(), wert
 * und sieht nichts von hier: Sie wird als Text hinübergeschickt.
 */
import { Worker } from "node:worker_threads";
import { starteCloud } from "./cloud-nachbau.mjs";

async function geraet(port, versatz) {
  const arbeiter = new Worker(new URL("./geraet-arbeiter.mjs", import.meta.url), { workerData: { port, versatz } });
  const offen = new Map();
  let nummer = 0;
  const bereit = new Promise((gut, schlecht) => {
    offen.set(0, { gut, schlecht });
    arbeiter.on("error", schlecht);
  });
  arbeiter.on("message", (m) => {
    const p = offen.get(m.nummer);
    offen.delete(m.nummer);
    if (m.fehler) p.schlecht(new Error(m.fehler)); else p.gut(m.ergebnis);
  });
  await bereit;
  const tu = (fn, wert) => new Promise((gut, schlecht) => {
    nummer += 1;
    offen.set(nummer, { gut, schlecht });
    arbeiter.postMessage({ nummer, code: String(fn), wert });
  });
  tu.abgleich = () => tu("() => gleichAb()");
  tu.zu = () => arbeiter.terminate();
  return tu;
}

/** Führt `fn({ cloud, handy, pc, geraet })` aus und räumt danach auf. */
export async function mitGeraeten(fn, { versatzHandy = 0, cloudWahl } = {}) {
  const cloud = await starteCloud(cloudWahl);
  const alle = [];
  const neu = async (versatz = 0) => { const g = await geraet(cloud.port, versatz); alle.push(g); return g; };
  try {
    const [handy, pc] = await Promise.all([neu(versatzHandy), neu()]);
    await fn({ cloud, handy, pc, geraet: neu });
  } finally {
    await Promise.all(alle.map((g) => g.zu()));
    cloud.zu();
  }
}

/** Abgleichen, bis alle alles haben. */
export async function einig(...geraete) {
  for (let i = 0; i < 2; i++) for (const g of geraete) await g.abgleich();
}
export const warte = (ms) => new Promise((f) => setTimeout(f, ms));
