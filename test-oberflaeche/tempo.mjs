/*
 * Misst an der gebauten App, was man beim Lernen spürt.
 *
 *   node test-oberflaeche/tempo.mjs [klein] [gross] [--bremse=4]
 *
 * „klein“ ist der erfundene Bestand, „gross“ dasselbe mit 10.000 Karten und
 * 50.000 Antworten aus gut einem Jahr. Zeiten in Millisekunden, der mittlere von mehreren Läufen.
 * `--bremse=4` rechnet viermal so langsam (ein älteres Telefon). Nach
 * UMBAU.md gehören nur Zahlen vom selben Rechner nebeneinander.
 */
import { oeffnen, warte } from "./hilfen.mjs";
import { probebestand } from "../werkzeug/probe/bestand.js";

const woerter = process.argv.slice(2);
const bremse = Number(woerter.find((w) => w.startsWith("--bremse="))?.slice(9)) || 1;
const groessen = woerter.filter((w) => !w.startsWith("--"));
const mitte = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];

/** Den Bestand auf 10.000 Karten und 50.000 Antworten bringen, unmittelbar in der Datenbank. */
const vergroessern = (seite) => seite.evaluate(() => new Promise((fertig, schlecht) => {
  const q = indexedDB.open("karteikasten");
  q.onsuccess = async () => {
    const d = q.result, t = d.transaction(["sets", "cards", "cardstates", "reviews"], "readwrite");
    const alle = (a) => new Promise((r) => { const g = t.objectStore(a).getAll(); g.onsuccess = () => r(g.result); });
    t.oncomplete = () => { d.close(); fertig(); };
    t.onerror = () => schlecht(t.error);
    const [stapel, karten, staende, antworten] = await Promise.all(["sets", "cards", "cardstates", "reviews"].map(alle));
    const mal = Math.floor(10000 / karten.length), mehr = Math.ceil(50000 / (antworten.length * mal));
    const lege = (a, s) => t.objectStore(a).put(s);
    for (let m = 1; m < mal; m += 1) {
      const u = (id) => id + "_" + m;
      if (m % 8 === 0) for (const s of stapel) lege("sets", { ...s, id: s.id + "_v" + m / 8, title: s.title + " " + (m / 8 + 1) });
      const setId = (id) => (m < 8 ? id : id + "_v" + Math.floor(m / 8));
      for (const k of karten) lege("cards", { ...k, id: u(k.id), setId: setId(k.setId) });
      for (const z of staende) lege("cardstates", { ...z, id: u(z.cardId) + ":" + z.richtung, cardId: u(z.cardId), setId: setId(z.setId) });
      for (const r of antworten) for (let n = 0; n < mehr; n += 1) lege("reviews", { ...r, id: u(r.id) + "_" + n, cardId: u(r.cardId), setId: setId(r.setId), zeit: r.zeit - (m % 10) * 45 * 86400000 - n * 1000 });
    }
  };
}));

/** Von `los` bis das Ziel gezeichnet ist, im Browser gestoppt. */
const bis = (seite, los, ziel) => seite.evaluate(async ([los_, ziel_]) => {
  const bild = () => new Promise((r) => { requestAnimationFrame(r); });
  const t = performance.now();
  new Function(los_)();
  const da = new Function("return (" + ziel_ + ")");
  while (!da() && performance.now() - t < 20000) await bild();
  await new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = r; requestAnimationFrame(() => c.port2.postMessage(0)); });
  return performance.now() - t;
}, [los, ziel]);
const tasten = (seite, wahl) => seite.evaluate(async (w) => {
  const f = document.querySelector(w);
  if (!f) return null;
  const setze = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(f), "value").set, zeiten = [];
  for (let i = 0; i < 9; i += 1) {
    const t = performance.now();
    setze.call(f, f.value + "a"); f.dispatchEvent(new Event("input", { bubbles: true }));
    await null; void document.body.offsetHeight;                   // React zeichnet danach, nicht darin
    zeiten.push(performance.now() - t);
    await new Promise((r) => { requestAnimationFrame(() => setTimeout(r, 0)); });
  }
  return zeiten.sort((a, b) => a - b)[4];
}, wahl);

for (const wie of groessen.length ? groessen : ["klein", "gross"]) {
  const o = await oeffnen({ bestand: probebestand({}) });
  const { seite } = o;
  if (wie === "gross") await vergroessern(seite);
  const cdp = await o.kontext.newCDPSession(seite);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: bremse });
  const e = {};
  const start = [];
  for (let i = 0; i < 3; i += 1) {
    await seite.goto("about:blank");
    const t = Date.now();
    await seite.goto(o.adresse + "#/start", { waitUntil: "commit" });
    await seite.locator(".einschaetzung button").first().waitFor({ timeout: 40000 });
    start.push(Date.now() - t);
    await warte(wie === "gross" ? 4000 : 500);        // der Rest der Historie kommt noch, sonst bremst er den nächsten Start
  }
  e["Start bis zur Frage"] = mitte(start);
  await warte(1500);
  const auf = [];
  for (let i = 0; i < 4; i += 1) {
    auf.push(await bis(seite, "location.hash='/stapel/s0_0'", "document.querySelector('.stapel-ort')"));
    await warte(500); await bis(seite, "location.hash='/start'", "document.querySelector('.weiter-karte')"); await warte(500);
  }
  e["Stapel öffnen"] = mitte(auf);
  e["Alle Stapel öffnen"] = await bis(seite, "location.hash='/'", "document.querySelector('.stapel-zeile-name')");
  await warte(400);
  await seite.evaluate(() => { window.location.hash = "/abrufen/alle"; });
  await warte(1500 * Math.min(bremse, 2));
  const bewerten = [];
  for (let i = 0; i < 4; i += 1) {
    await seite.getByRole("button", { name: "Sicher", exact: true }).click();
    await seite.getByRole("button", { name: /^Gut/ }).waitFor();
    await warte(500);
    bewerten.push(await bis(seite, "[...document.querySelectorAll('button')].find((b)=>/^Gut/.test(b.innerText)).click()",
      "![...document.querySelectorAll('button')].some((b)=>/^Gut/.test(b.innerText)) && [...document.querySelectorAll('button')].some((b)=>b.innerText.trim()==='Sicher')"));
    await warte(500);
  }
  e["Bewerten bis zur nächsten Karte"] = mitte(bewerten);
  e["… längstes"] = Math.max(...bewerten);
  await seite.evaluate(() => { window.location.hash = "/stapel/s0_0/bearbeiten"; });
  await seite.locator(".bk-feld").first().waitFor({ timeout: 20000 });
  await warte(600);
  e["Taste beim Bearbeiten"] = await tasten(seite, ".bk-feld");
  console.log("\n" + wie + (bremse > 1 ? ", " + bremse + "-fach gebremst" : ""));
  for (const [n, z] of Object.entries(e)) console.log("  " + n.padEnd(34) + (z == null ? "–" : Math.round(z) + " ms"));
  await o.schliessen();
}
process.exit();
