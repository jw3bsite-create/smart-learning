/*
 * Misst, wie flüssig der Wechsel zwischen den Seiten ist.
 *
 *   node test-oberflaeche/fluessig.mjs [--bremse=4] [--runden=3] [--dist=ordner] [--json=datei]
 *
 * Getippt wird mit echten Berührungen am Handymaß, der Bestand hat 51 Stapel
 * und 760 Karten. Je Wechsel, über die erste Sekunde nach dem Tipp:
 *
 *   Antwort     vom Finger bis zum ersten neuen Bild
 *   steht       bis die neue Seite zu sehen ist
 *   Bilder/s    wie viele Bilder der Browser zeichnen konnte
 *   Hänger      die längste Pause zwischen zwei Bildern
 *   Animationen wie viele zugleich liefen
 *   leer        wie lange weder die alte noch die neue Seite stand
 *
 * „zuerst“ ist der erste Besuch nach dem Öffnen, „danach“ der mittlere der
 * weiteren. Nur Zahlen vom selben Rechner gehören nebeneinander.
 */
import { writeFileSync } from "node:fs";
import { oeffnen, server, warte } from "./hilfen.mjs";
import { eigeneGroesse } from "../werkzeug/probe/groesse.js";

const angabe = (n, sonst) => process.argv.find((w) => w.startsWith("--" + n + "="))?.slice(n.length + 3) ?? sonst;
const bremse = Number(angabe("bremse", 4)), runden = Number(angabe("runden", 3));
const mitte = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];

const s = await server(angabe("dist") || undefined);
const o = await oeffnen({ bestand: eigeneGroesse(), adresse: s.adresse });
const { seite } = o;
const cdp = await o.kontext.newCDPSession(seite);
await cdp.send("Emulation.setCPUThrottlingRate", { rate: bremse });
await seite.reload();
await seite.locator(".einschaetzung button").first().waitFor({ timeout: 40000 });
await warte(6000);                                                     // was im Hintergrund lädt, ist da

/* Der Schreiber läuft in der Seite mit: jedes Bild, jede Animation, jede Antwort. */
await seite.evaluate(() => {
  const m = window.__mess = { an: false };
  const zuSehen = (el) => el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden";
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (m.an && e.startTime >= m.los - 80) m.antwort = Math.max(m.antwort || 0, e.duration); })
    .observe({ type: "event", durationThreshold: 16, buffered: false });
  m.beginne = (ziel) => {
    Object.assign(m, { an: true, los: null, bilder: [], leer: 0, steht: null, antwort: null, animationen: 0 });
    const los = () => { m.los = performance.now(); };
    addEventListener("pointerdown", los, { capture: true, once: true });
    let vorher = performance.now();
    const bild = (t) => {
      if (!m.an) return;
      const jetzt = performance.now();
      if (m.los !== null) {
        m.bilder.push(jetzt);
        if ([...document.querySelectorAll(".seite-laedt, .startbild")].some(zuSehen)) m.leer += jetzt - vorher;
        if (m.steht === null && !document.querySelector(".im-uebergang") && [...document.querySelectorAll(ziel)].some(zuSehen)) m.steht = jetzt - m.los;
        if (m.bilder.length % 4 === 2) m.animationen = Math.max(m.animationen, document.getAnimations().length);
      }
      vorher = jetzt;
      requestAnimationFrame(bild);
    };
    requestAnimationFrame(bild);
  };
  m.fertig = () => {
    m.an = false;
    const b = [m.los, ...m.bilder.filter((t) => t <= m.los + 1000)];
    let haenger = 0;
    for (let i = 1; i < b.length; i += 1) haenger = Math.max(haenger, b[i] - b[i - 1]);
    return { antwort: m.antwort, steht: m.steht, bilder: (b.length - 1) / ((b.at(-1) - m.los) / 1000), haenger, animationen: m.animationen, leer: m.leer };
  };
});

const tippen = async (was) => {
  const k = await was.boundingBox();
  await seite.touchscreen.tap(k.x + k.width / 2, k.y + k.height / 2);
};
const reiter = (i) => () => seite.locator(".hauptleiste .reiter").nth(i);
const zeile = (name) => () => seite.getByRole("button", { name }).filter({ visible: true }).first();
const zurueck = () => seite.getByRole("button", { name: /^Zurück/ }).filter({ visible: true }).first();
/* [Name, worauf getippt wird, woran man die neue Seite erkennt] */
const WEGE = [
  ["Fächer", reiter(1), ".fach-karte"],
  ["Stapel", reiter(3), ".stapel-uebersicht .stapel-zeile"],
  ["ein Stapel", () => seite.locator(".stapel-zeile", { hasText: "Differentialrechnung" }).filter({ visible: true }).first(), ".stapel-seite .linienfeld"],
  ["Stapel, zurück", zurueck, ".stapel-uebersicht .stapel-zeile"],
  ["Mehr", reiter(4), ".stand-karten"],
  ["Fortschritt", zeile(/^Fortschritt/), ".linienfeld.tage"],
  ["Mehr, zurück", zurueck, ".stand-karten"],
  ["Punkte", zeile(/^Punkte/), ".saeule"],
  ["Mehr, zurück ", zurueck, ".stand-karten"],
  ["Einstellungen", zeile(/^Einstellungen/), ".nur-kopf .listenzeile"],
  ["Mehr, zurück  ", zurueck, ".stand-karten"],
  ["Start", reiter(0), ".tagesfrage, .einschaetzung"],
];
const zahlen = new Map(WEGE.map(([n]) => [n, []]));
for (let r = 0; r < runden; r += 1) {
  for (const [name, wo, ziel] of WEGE) {
    const was = wo();
    await was.waitFor({ timeout: 8000 });
    await was.evaluate((el) => { if (el.closest(".stapel-zeile, .listenzeile, .stand-karte")) el.scrollIntoView({ block: "center" }); });
    await seite.evaluate((z) => window.__mess.beginne(z), ziel);
    await warte(60);
    await tippen(was);
    await warte(1050 + 100 * bremse);
    zahlen.get(name).push(await seite.evaluate(() => window.__mess.fertig()));
    /* Solange ein Übergang läuft, verschluckt der Browser jede Berührung. */
    await seite.waitForFunction(() => !document.querySelector(".im-uebergang"), null, { timeout: 8000 });
  }
}
/* Scrollen mit dem Finger auf der längsten Liste. */
await tippen(reiter(3)()); await warte(2500);
await seite.evaluate(() => window.__mess.beginne(".stapel-zeile"));
await cdp.send("Input.synthesizeScrollGesture", { x: 195, y: 600, yDistance: -2400, speed: 2400, gestureSourceType: "touch" });
const scrollen = await seite.evaluate(() => window.__mess.fertig());

const rund = (z) => (z === null || z === undefined ? "–" : String(Math.round(z)));
const SPALTEN = ["antwort", "steht", "bilder", "haenger", "animationen", "leer"];
const kopf = ["Antwort", "steht", "Bilder/s", "Hänger", "Animat.", "leer"];
console.log(`\n51 Stapel, 760 Karten, ${bremse}-fach gebremst (Zeiten in ms)\n`);
const reihe = (name, wann, z) => console.log(name.trim().padEnd(17) + wann.padEnd(8) + SPALTEN.map((k) => rund(z[k]).padStart(9)).join(""));
console.log("".padEnd(25) + kopf.map((k) => k.padStart(9)).join(""));
const ergebnis = {};
for (const [name, alle] of zahlen) {
  const mittel = alle.length > 1 ? Object.fromEntries(SPALTEN.map((k) => [k, mitte(alle.slice(1).map((z) => z[k] ?? 0))])) : null;
  ergebnis[name] = { zuerst: alle[0], danach: mittel };
  reihe(name, "zuerst", alle[0]);
  if (mittel) reihe("", "danach", mittel);
}
reihe("Scrollen", "", { ...scrollen, steht: null, antwort: null });
if (angabe("json")) writeFileSync(angabe("json"), JSON.stringify({ ...ergebnis, Scrollen: scrollen }, null, 1));
if (o.fehler.length) console.log("\nFehler: " + o.fehler.join("\n"));
await o.schliessen(); s.schliessen();
process.exit();
