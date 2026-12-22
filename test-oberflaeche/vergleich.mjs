/*
 * Sieht die App noch genauso aus? (22.12.2026)
 *
 *   node test-oberflaeche/vergleich.mjs <dist-alt> <dist-neu> [Ausgabeordner]
 *
 * Beispieldaten entstehen in der alten Fassung und werden in beide gelegt —
 * die neue öffnet also eine Datenbank der alten, wie beim echten Wechsel.
 * Uhr und Zufall stehen fest, Bewegungen sind aus. Danach wird jede Seite am
 * Handy und am Rechner, hell und dunkel, Punkt für Punkt verglichen. Weicht
 * etwas ab, liegen beide Bilder und die Unterschiede (rot) im Ausgabeordner.
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "playwright-core";
import { preview } from "vite";

const [alt, neu, ziel = "vergleich"] = process.argv.slice(2);
if (!alt || !neu) { console.error("Aufruf: vergleich.mjs <dist-alt> <dist-neu> [Ordner]"); process.exit(1); }
const UHR = new Date("2026-12-10T18:00:00+01:00");
const warte = (ms) => new Promise((f) => setTimeout(f, ms));
const pfad = process.env.BROWSER_PFAD;
const browser = await chromium.launch(pfad ? { executablePath: pfad, args: ["--no-sandbox"] } : { channel: "msedge" });

/* Beide unter derselben Adresse, nacheinander: Kennungen und Pfade gleichen sich. */
async function mitFassung(ordner, fn) {
  const server = await preview({ preview: { port: 4188, strictPort: true }, build: { outDir: resolve(ordner) }, logLevel: "silent" });
  try { return await fn(server.resolvedUrls.local[0]); }
  finally { await new Promise((f) => { server.httpServer.close(f); server.httpServer.closeAllConnections?.(); }); }
}

async function seiteAuf(adresse, { pc = false, wuerfeln = false } = {}) {
  const kontext = await browser.newContext({
    ...(pc ? { viewport: { width: 1440, height: 900 } } : { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }),
    locale: "de-DE", timezoneId: "Europe/Berlin", reducedMotion: "reduce", serviceWorkers: "block",
  });
  const seite = await kontext.newPage();
  const fehler = [];
  seite.on("pageerror", (e) => fehler.push(String(e.message || e)));
  await seite.clock.setFixedTime(UHR);
  /* Für die Beispieldaten ein wiederholbarer Würfel. Beim Fotografieren immer
     fast dieselbe Zahl: Sonst zöge schon ein einziges Zeichnen mehr oder
     weniger eine andere Karte. Der kleine Zuwachs hält Kennungen eindeutig. */
  await seite.addInitScript((echt) => {
    let z = 42;
    Math.random = echt
      ? () => { z = (z * 1664525 + 1013904223) % 4294967296; return z / 4294967296; }
      : () => { z += 1; return 0.42 + z * 1e-9; };
    navigator.storage.estimate = async () => ({ usage: 3200000, quota: 1e9 });
  }, wuerfeln);
  await seite.route("**/leer.html", (r) => r.fulfill({ contentType: "text/html", body: "<!doctype html>" }));
  const gehe = async (weg, ms = 700) => { await seite.evaluate((w) => { location.hash = w; }, weg); await warte(ms); };
  return { kontext, seite, fehler, gehe, adresse };
}

/* Läuft im Browser: die ganze Datenbank samt Aufbau, Bilder als Text. */
const abziehen = async () => {
  const db = await new Promise((f) => { const q = indexedDB.open("karteikasten"); q.onsuccess = () => f(q.result); });
  const alsText = (b) => new Promise((f) => { const l = new FileReader(); l.onload = () => f({ daten: l.result, art: b.type }); l.readAsDataURL(b); });
  const ablagen = [];
  for (const name of db.objectStoreNames) {
    const s = db.transaction(name).objectStore(name);
    const aufbau = { name, keyPath: s.keyPath, indizes: [...s.indexNames].map((i) => { const x = s.index(i); return { name: i, keyPath: x.keyPath, unique: x.unique, multiEntry: x.multiEntry }; }) };
    const saetze = await new Promise((f) => { const g = s.getAll(); g.onsuccess = () => f(g.result); });
    for (const r of saetze) if (r.blob instanceof Blob) r.blob = { alsBlob: await alsText(r.blob) };
    ablagen.push({ ...aufbau, saetze });
  }
  return { version: db.version, ablagen };
};
const einlegen = async ({ version, ablagen }) => {
  const db = await new Promise((f, w) => {
    const q = indexedDB.open("karteikasten", version);
    q.onupgradeneeded = () => {
      for (const a of ablagen) {
        const s = q.result.createObjectStore(a.name, { keyPath: a.keyPath });
        for (const i of a.indizes) s.createIndex(i.name, i.keyPath, { unique: i.unique, multiEntry: i.multiEntry });
      }
    };
    q.onsuccess = () => f(q.result); q.onerror = () => w(q.error);
  });
  const blob = ({ daten, art }) => new Blob([Uint8Array.from(atob(daten.split(",")[1]), (c) => c.charCodeAt(0))], { type: art });
  const t = db.transaction(ablagen.map((a) => a.name), "readwrite");
  for (const a of ablagen) for (const r of a.saetze) t.objectStore(a.name).put(r.blob?.alsBlob ? { ...r, blob: blob(r.blob.alsBlob) } : r);
  await new Promise((f) => { t.oncomplete = f; });
  db.close();
};

const bestand = await mitFassung(alt, async (adresse) => {
  const { kontext, seite, gehe } = await seiteAuf(adresse, { wuerfeln: true });
  await seite.goto(adresse + "#/start"); await warte(1200);
  await gehe("/einstellungen/erweitert");
  await seite.getByRole("button", { name: "Beispieldaten anlegen" }).click();
  await warte(4000);
  const b = await seite.evaluate(abziehen);
  await kontext.close();
  return b;
});
const satz = (name) => bestand.ablagen.find((a) => a.name === name).saetze.filter((x) => !x.deleted);
const stapel = satz("sets").find((s) => s.subjectId && satz("cards").filter((k) => k.setId === s.id).length > 5);
const fach = stapel.subjectId, st = "/stapel/" + stapel.id;
const WEGE = {
  start: "/start", faecher: "/faecher", fach: "/fach/" + fach, stapelliste: "/", stapel: st, bearbeiten: st + "/bearbeiten",
  karten: st + "/karten", lernen: st + "/lernen", schreiben: st + "/schreiben", test: st + "/test", zuordnen: st + "/zuordnen",
  punkte: "/punkte", fortschritt: "/statistik", kalibrierung: "/kalibrierung", auswertung: "/auswertung", fehlerheft: "/fehler",
  fragen: "/fragen", erklaeren: "/erklaeren", pruefungen: "/pruefung", papierkorb: "/papierkorb", hilfe: "/hilfe",
  einstellungen: "/einstellungen", ...Object.fromEntries(["lernen", "stimme", "erinnerung", "aussehen", "cloud", "daten", "erweitert"]
    .map((g) => ["e-" + g, "/einstellungen/" + g])),
  abrufen: "/abrufen/" + fach,
};

async function aufnehmen(ordner) {
  return mitFassung(ordner, async (adresse) => {
    const bilder = new Map(), alleFehler = [];
    for (const pc of [false, true]) for (const farbe of ["Papier", "Anchor grün"]) {
      const { kontext, seite, fehler, gehe } = await seiteAuf(adresse, { pc });
      await seite.goto(adresse + "leer.html");
      await seite.evaluate(einlegen, bestand);
      await seite.goto(adresse + "#/einstellungen/aussehen"); await warte(1500);
      await seite.evaluate((b) => [...document.querySelectorAll(".erscheinungsbild")]
        .find((x) => x.querySelector("strong")?.textContent === b)?.click(), farbe);
      await warte(500);
      const name = (n) => (pc ? "pc" : "handy") + "-" + (farbe === "Papier" ? "hell" : "dunkel") + "-" + n;
      const bild = async (n) => bilder.set(name(n), await seite.screenshot({ animations: "disabled", caret: "hide" }));
      for (const [n, weg] of Object.entries(WEGE)) { await gehe(weg); await bild(n); }
      const wahl = seite.locator(".knopf-zone-raster .antwort:not(.note)").first();
      if (await wahl.count()) {
        await warte(600); await wahl.click(); await warte(900); await bild("abrufen-offen");
        const gut = seite.locator(".knopf-zone .note").nth(2);
        if (await gut.count()) { await gut.click(); await warte(900); await bild("abrufen-danach"); }
      }
      alleFehler.push(...fehler.map((f) => name("Fehler") + ": " + f));
      await kontext.close();
    }
    return { bilder, fehler: alleFehler };
  });
}

const a = await aufnehmen(alt), b = await aufnehmen(neu);
const rechner = await (await browser.newContext()).newPage();
mkdirSync(ziel, { recursive: true });
let gleich = 0, anders = 0;
for (const [name, bild] of a.bilder) {
  const andere = b.bilder.get(name);
  if (andere && bild.equals(andere)) { gleich += 1; continue; }
  const r = !andere ? { zahl: -1 } : await rechner.evaluate(async ([x, y]) => {
    const lade = async (d) => {
      const i = new Image(); i.src = "data:image/png;base64," + d; await i.decode();
      const c = document.createElement("canvas"); c.width = i.width; c.height = i.height;
      const g = c.getContext("2d"); g.drawImage(i, 0, 0);
      return { c, g, p: g.getImageData(0, 0, i.width, i.height) };
    };
    const m = await lade(x), n = await lade(y);
    let zahl = 0, oben = 1e9, unten = 0;
    for (let i = 0; i < m.p.data.length; i += 4) {
      const d = Math.max(...[0, 1, 2].map((k) => Math.abs(m.p.data[i + k] - (n.p.data[i + k] ?? 0))));
      if (d <= 2) continue;
      zahl += 1; const z = Math.floor(i / 4 / m.c.width); oben = Math.min(oben, z); unten = Math.max(unten, z);
      n.p.data.set([255, 0, 0, 255], i);
    }
    n.g.putImageData(n.p, 0, 0);
    return { zahl, oben, unten, bild: n.c.toDataURL().split(",")[1] };
  }, [bild.toString("base64"), andere.toString("base64")]);
  /* Unter zehn Punkten: Rundung beim Glätten von Rändern, kommt auch bei
     zweimal derselben Fassung vor. */
  if (r.zahl >= 0 && r.zahl < 10) { gleich += 1; continue; }
  anders += 1;
  console.log("✖ " + name + (r.zahl < 0 ? ": fehlt" : ": " + r.zahl + " Punkte, Zeilen " + r.oben + "–" + r.unten));
  writeFileSync(ziel + "/" + name + "-1-alt.png", bild);
  if (andere) { writeFileSync(ziel + "/" + name + "-2-neu.png", andere); writeFileSync(ziel + "/" + name + "-3-rot.png", Buffer.from(r.bild, "base64")); }
}
for (const f of b.fehler) console.log("✖ " + f);
console.log(gleich + " Bilder gleich, " + anders + " anders, " + b.fehler.length + " Fehler in der neuen Fassung (alt: " + a.fehler.length + ").");
await browser.close();
process.exit(anders || b.fehler.length ? 1 : 0);
