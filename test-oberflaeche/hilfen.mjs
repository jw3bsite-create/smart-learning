/* Gemeinsames der Werkzeuge hier: der Bau über einen kleinen Server, ein
   Browser im Maß eines Handys oder PCs, auf Wunsch mit fertigem Bestand. */
import { chromium } from "playwright-core";
import { createServer } from "node:http";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { starteCloud } from "../test/hilfen/cloud-nachbau.mjs";

process.env.TZ = "Europe/Berlin";                                     // wie der Browser unten: Der Lerntag beginnt um 4 Uhr Ortszeit

/** In der Cloud gibt es kein Edge, aber ein Chromium unter festem Pfad. */
const CLOUD_BROWSER = "/opt/pw-browsers/chromium";

export const warte = (ms) => new Promise((r) => { setTimeout(r, ms); });
const ARTEN = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".wasm": "application/wasm" };

/** Der Ordner `dist` unter einer eigenen Adresse. */
export async function server(ordner = fileURLToPath(new URL("../dist", import.meta.url))) {
  const s = createServer(async (frage, antwort) => {
    const pfad = normalize(decodeURIComponent(new URL(frage.url, "http://x").pathname)).replace(/^[/\\]+/, "") || "index.html";
    try {
      const inhalt = await readFile(join(ordner, pfad));
      antwort.writeHead(200, { "content-type": ARTEN[extname(pfad)] || "application/octet-stream", "cache-control": "no-store" });
      antwort.end(inhalt);
    } catch { antwort.writeHead(404); antwort.end(); }
  });
  await new Promise((r) => { s.listen(0, "127.0.0.1", r); });
  return { adresse: "http://localhost:" + s.address().port + "/", schliessen: () => s.close() };
}

/** Schreibt einen Bestand unmittelbar in die Datenbank der offenen Seite. */
export const einspielen = (seite, bestand) => seite.evaluate((b) => new Promise((gut, schlecht) => {
  const auf = indexedDB.open("karteikasten");
  auf.onerror = () => schlecht(auf.error);
  auf.onsuccess = () => {
    const db = auf.result;
    const zug = db.transaction(Object.keys(b), "readwrite");
    for (const [ablage, saetze] of Object.entries(b)) {
      for (const satz of saetze) {
        const lager = zug.objectStore(ablage);
        if (satz.svg) { lager.put({ ...satz, svg: undefined, blob: new Blob([satz.svg], { type: "image/svg+xml" }) }); continue; }
        if (ablage !== "settings") { lager.put(satz); continue; }
        const alt = lager.get(satz.key);                              // Einstellungen ergänzen statt ersetzen
        alt.onsuccess = () => lager.put({ key: satz.key, value: { ...(alt.result?.value || {}), ...satz.value } });
      }
    }
    zug.oncomplete = () => { db.close(); gut(); };
    zug.onerror = () => schlecht(zug.error);
  };
}), bestand);

/** Eine Cloud im Arbeitsspeicher unter CLOUD_ADRESSE, nur für diese Seite. */
export const CLOUD_ADRESSE = "https://klicktest.supabase.co", CLOUD_SCHLUESSEL = "sb_publishable_klicktest";
export async function cloudAnschliessen(seite) {
  const cloud = await starteCloud();
  await seite.route(CLOUD_ADRESSE + "/**", async (weg) => {
    const a = await weg.fetch({ url: weg.request().url().replace(CLOUD_ADRESSE, "http://127.0.0.1:" + cloud.port) });
    await weg.fulfill({ response: a, headers: { ...a.headers(), "access-control-allow-origin": "*" } });
  });
  return cloud;
}

export async function oeffnen({ pc = false, dsf = 1, breite = null, hoehe = null, bestand = null, adresse = null, vorher = null } = {}) {
  const s = adresse ? null : await server();
  const wo = adresse || s.adresse;
  const pfad = process.env.BROWSER_PFAD || (existsSync(CLOUD_BROWSER) ? CLOUD_BROWSER : undefined);
  const browser = await chromium.launch({ executablePath: pfad, channel: pfad ? undefined : "msedge",
    headless: true, args: ["--no-sandbox"] });
  const kontext = await browser.newContext({
    ...(pc ? { viewport: { width: breite || 1440, height: hoehe || 900 } } : { viewport: { width: breite || 390, height: hoehe || 844 }, isMobile: true, hasTouch: true }),
    deviceScaleFactor: dsf, locale: "de-DE", timezoneId: "Europe/Berlin", serviceWorkers: "block",
  });
  await vorher?.(kontext);
  const seite = await kontext.newPage();
  seite.setDefaultTimeout(5000);
  const fehler = [];
  seite.on("pageerror", (e) => fehler.push(String(e?.message || e)));
  seite.on("console", (m) => { if (m.type() === "error") fehler.push(m.text()); });
  /* Kerbe und Balken des iPhones, damit die Maße denen der Vorlagen gleichen. */
  if (!pc) {
    const cdp = await kontext.newCDPSession(seite);
    await cdp.send("Emulation.setSafeAreaInsetsOverride", { insets: { top: 47, bottom: 18 } }).catch(() => {});
  }
  await seite.goto(wo + "#/start");
  await seite.waitForSelector(".hauptleiste", { timeout: 15000 }).catch(() => {});
  if (bestand) {
    await einspielen(seite, bestand);
    await seite.reload();
    await seite.waitForSelector(".hauptleiste", { timeout: 15000 }).catch(() => {});
  }
  await warte(700);
  return { seite, kontext, browser, fehler, adresse: wo, schliessen: async () => { await browser.close(); s?.schliessen(); } };
}

/** Spielt eine Runde im Abrufen zu Ende; jede `falsch`-te Karte beim ersten Mal falsch. */
export const rundeSpielen = (seite, falsch = 0) => seite.evaluate(async (jede) => {
  const pause = (ms) => new Promise((r) => { setTimeout(r, ms); });
  /* Wer in 0,3 Sekunden antwortet, klickt nur durch, und das zählt nicht: Die Uhr läuft vor. */
  const uhr = Date.now; let vor = 0;
  Date.now = () => uhr() + vor;
  for (let i = 0, karte = 0; i < 2000 && !document.querySelector(".abruf-ende"); i += 1) {
    const noten = document.querySelectorAll(".bewertung button");
    const knopf = [...document.querySelectorAll(".abruf-unten .knopf")].find((k) => !k.disabled);
    const wieder = document.querySelector(".abruf-lage");
    if (noten.length) { karte += 1; noten[jede && karte % jede === 0 && !wieder ? 0 : 2].click(); }
    else (document.querySelector(".einschaetzung button:nth-of-type(2)") || knopf)?.click();
    vor += 4000;
    await pause(280);
  }
}, Number(falsch) || 0);
