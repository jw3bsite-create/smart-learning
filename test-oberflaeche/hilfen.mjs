/* Gemeinsames der Werkzeuge hier: der Bau über einen kleinen Server, ein
   Browser im Maß eines Handys oder PCs, auf Wunsch mit fertigem Bestand. */
import { rohSchreiben } from "../werkzeug/probe/einspielen.js";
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
export const einspielen = (seite, bestand) => seite.evaluate(rohSchreiben, bestand);

/** Eine Cloud im Arbeitsspeicher unter CLOUD_ADRESSE, nur für diese Seite; mit `cloud` dieselbe wie auf einem anderen Gerät. */
export const CLOUD_ADRESSE = "https://klicktest.supabase.co", CLOUD_SCHLUESSEL = "sb_publishable_klicktest";
export async function cloudAnschliessen(seite, cloud = null) {
  cloud ??= await starteCloud();
  await seite.route(CLOUD_ADRESSE + "/**", async (weg) => {
    const a = await weg.fetch({ url: weg.request().url().replace(CLOUD_ADRESSE, "http://127.0.0.1:" + cloud.port) });
    await weg.fulfill({ response: a, headers: { ...a.headers(), "access-control-allow-origin": "*" } });
  });
  return cloud;
}

export async function oeffnen({ pc = false, dsf = 1, breite = null, hoehe = null, bestand = null, adresse = null, vorher = null, abitur = false } = {}) {
  const s = adresse ? null : await server();
  const wo = adresse || s.adresse;
  const pfad = process.env.BROWSER_PFAD || (existsSync(CLOUD_BROWSER) ? CLOUD_BROWSER : undefined);
  const browser = await chromium.launch({ executablePath: pfad, channel: pfad ? undefined : "msedge",
    headless: true, args: ["--no-sandbox"] });
  const kontext = await browser.newContext({
    ...(pc ? { viewport: { width: breite || 1440, height: hoehe || 900 } } : { viewport: { width: breite || 390, height: hoehe || 844 }, isMobile: true, hasTouch: true }),
    deviceScaleFactor: dsf, locale: "de-DE", timezoneId: "Europe/Berlin", serviceWorkers: "block",
  });
  /* Nach dem Abiturjahr fragt die App beim ersten Start; hier nur, wenn es um die Frage geht. Zeit 0 heißt: nichts abzugleichen. */
  if (!abitur) await kontext.addInitScript(() => { try { localStorage.getItem("kk:abitur") ?? localStorage.setItem("kk:abitur", '{"jahr":null,"tag":null,"zeit":0}'); } catch { /* gesperrt */ } });
  await vorher?.(kontext);
  const seite = await kontext.newPage();
  seite.setDefaultTimeout(5000);
  /* Hauptseiten bleiben verborgen im Dokument (ui/Buehne.jsx). Gesucht wird nur auf der, die zu sehen ist. */
  const zuSehen = seite.locator(':not(main[style*="display: none"], main[style*="display: none"] *)');
  for (const art of ["locator", "getByText", "getByLabel", "getByPlaceholder"]) {
    const suchen = seite[art].bind(seite);
    seite[art] = (...a) => suchen(...a).and(zuSehen);
  }
  const fehler = [];
  seite.on("pageerror", (e) => fehler.push(String(e?.message || e)));
  seite.on("console", (m) => { if (m.type() === "error") fehler.push(m.text()); });
  /* Kerbe und Balken des iPhones, damit die Maße denen der Vorlagen gleichen. */
  if (!pc) {
    const cdp = await kontext.newCDPSession(seite);
    await cdp.send("Emulation.setSafeAreaInsetsOverride", { insets: { top: 47, bottom: 18 } }).catch(() => {});
  }
  await seite.goto(wo + "#/start");
  await seite.waitForSelector(".hauptleiste, .abi-frage", { timeout: 15000 }).catch(() => {});
  if (bestand) {
    await einspielen(seite, bestand);
    await seite.reload();
    await seite.waitForSelector(".hauptleiste, .abi-frage", { timeout: 15000 }).catch(() => {});
  }
  await warte(700);
  return { seite, kontext, browser, fehler, adresse: wo, schliessen: async () => { await browser.close(); s?.schliessen(); } };
}

/** Ein echter Finger: aufsetzen, in Schritten bewegen, loslassen. Koordinaten im Fenster. */
export async function finger(kontext, seite) {
  const cdp = await kontext.newCDPSession(seite);
  let wo = null;
  const sende = (type, p) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: p ? [{ x: p.x, y: p.y, radiusX: 8, radiusY: 8 }] : [] });
  const auf = async (p) => { wo = p; await sende("touchStart", p); };
  const zu = async (p, schritte = 8, pause = 16) => {
    const von = wo;
    for (let i = 1; i <= schritte; i += 1) { wo = { x: von.x + ((p.x - von.x) * i) / schritte, y: von.y + ((p.y - von.y) * i) / schritte }; await sende("touchMove", wo); await warte(pause); }
  };
  const los = () => sende("touchEnd", null);
  return { auf, zu, los, abbruch: () => sende("touchCancel", null), tippen: async (p) => { await auf(p); await warte(40); await los(); } };
}

/** Spielt eine Runde im Abrufen zu Ende; jede `falsch`-te Karte beim ersten Mal falsch. */
export const rundeSpielen = (seite, falsch = 0) => seite.evaluate(async (jede) => {
  const pause = (ms) => new Promise((r) => { setTimeout(r, ms); });
  /* Die Startseite liegt verborgen daneben und zeigt dieselben Bausteine: nur in `.abrufen` suchen. */
  /* Wer in 0,3 Sekunden antwortet, klickt nur durch, und das zählt nicht: Die Uhr läuft vor. */
  const uhr = Date.now; let vor = 0;
  Date.now = () => uhr() + vor;
  for (let i = 0, karte = 0; i < 2000 && !document.querySelector(".abruf-ende"); i += 1) {
    const noten = document.querySelectorAll(".abrufen .bewertung button");
    const knopf = [...document.querySelectorAll(".abrufen .abruf-unten .knopf")].find((k) => !k.disabled);
    const wieder = document.querySelector(".abrufen .abruf-lage");
    if (noten.length) { karte += 1; noten[jede && karte % jede === 0 && !wieder ? 0 : 2].click(); }
    else ([...document.querySelectorAll(".abrufen .einschaetzung button:nth-of-type(2)")].find((k) => k.offsetParent) || knopf)?.click();
    vor += 4000;
    await pause(280);
  }
}, Number(falsch) || 0);
