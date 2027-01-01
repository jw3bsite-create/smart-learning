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

/** Als `addInitScript`: Die Uhr der Seite lässt sich vorstellen, und so bleibt sie auch nach dem Neuladen. */
export const UHR = () => {
  const Echt = Date, vor = () => Number(sessionStorage.getItem("vor") || 0);
  window.Date = class extends Echt { constructor(...a) { if (a.length) super(...a); else super(Echt.now() + vor()); } static now() { return Echt.now() + vor(); } };
};
export const vorstellen = (seite, ms) => seite.evaluate((plus) => { sessionStorage.setItem("vor", String(Number(sessionStorage.getItem("vor") || 0) + plus)); }, ms);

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
  /* Ohne `abitur: true` ist der erste Start vorbei, das Konto abgelehnt und die Cloud erklärt. Zeit 0 heißt: nichts abzugleichen. */
  if (!abitur) await kontext.addInitScript(() => { try { for (const [s, w] of [["abitur", '{"jahr":null,"tag":null,"zeit":0}'], ["kontoAngebot", '"nein"'], ["hinweis:cloud", "true"]]) localStorage.getItem("kk:" + s) ?? localStorage.setItem("kk:" + s, w); } catch { /* gesperrt */ } });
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
  await seite.waitForSelector(".hauptleiste, .seitenleiste, .erststart", { timeout: 15000 }).catch(() => {});
  if (bestand) {
    await einspielen(seite, bestand);
    await seite.reload();
    await seite.waitForSelector(".hauptleiste, .seitenleiste, .erststart", { timeout: 15000 }).catch(() => {});
  }
  await warte(700);
  return { seite, kontext, browser, fehler, adresse: wo, schliessen: async () => { await browser.close(); s?.schliessen(); } };
}

/**
 * Ein echter Finger: aufsetzen, in Schritten bewegen, loslassen. Koordinaten im Fenster.
 * `takt`: So viele Millisekunden liegen für den Browser zwischen zwei Schritten, gleich wie
 * langsam die Maschine ist. Ohne ihn wird aus einem heftigen Wisch unter Last ein zaghafter.
 */
export async function finger(kontext, seite, takt = 0) {
  const cdp = await kontext.newCDPSession(seite);
  let wo = null, zeit = 0;
  const stempel = (type) => { zeit = type === "touchStart" ? Date.now() : zeit + takt; return { timestamp: zeit / 1000 }; };
  const sende = (type, p) => cdp.send("Input.dispatchTouchEvent", { type, ...(takt ? stempel(type) : {}), touchPoints: p ? [{ x: p.x, y: p.y, radiusX: 8, radiusY: 8 }] : [] });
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

/*
 * Eine seitliche Reihe: Nach jedem Wisch steht genau eine Karte an ihrem Platz. `mittig`: in der
 * Mitte, sonst links am Seitenrand. Je Reihe ein eigener Bereich, sonst dauert es über eine Minute.
 */
export async function reihePruefen({ seite, kontext, schritt, soll, warte, gehe }, { name, weg, reiheWahl, karteWahl, mittig }) {
  const f = await finger(kontext, seite), heftig = await finger(kontext, seite, 16);
  const sichtbar = (wahl) => seite.locator(wahl).first();

  /* Wartet, bis die Reihe steht, und sagt, wie weit sie neben dem nächsten Halt liegt.
     `mittig`: Die Karte steht in der Mitte, sonst links am Seitenrand. An den Enden gilt das Ende. */
  const lage = async (reihe, mittig) => {
    let vorher = null;
    for (let gleich = 0, i = 0; gleich < 2 && i < 80; i += 1) {
      await warte(40);
      const x = await reihe.evaluate((el) => el.scrollLeft);
      gleich = x === vorher ? gleich + 1 : 0;
      vorher = x;
    }
    return reihe.evaluate((el, mitte) => {
      const r = el.getBoundingClientRect(), max = el.scrollWidth - el.clientWidth;
      const rand = parseFloat(getComputedStyle(el).paddingLeft);
      const halte = [...el.children].map((k) => {
        const b = k.getBoundingClientRect(), links = b.left - r.left + el.scrollLeft;
        return Math.min(max, Math.max(0, mitte ? links + b.width / 2 - el.clientWidth / 2 : links - rand));
      });
      const ab = halte.map((h) => Math.abs(h - el.scrollLeft));
      return { ab: Math.min(...ab), karte: ab.indexOf(Math.min(...ab)), x: el.scrollLeft, max, zahl: el.children.length };
    }, mittig);
  };

  /* Mit echtem Finger: Je kürzer die Pause zwischen den Schritten, desto mehr Schwung. */
  const wischen = async (reihe, weit, pause, hand = f) => {
    await reihe.evaluate((el) => el.scrollIntoView({ block: "center" }));
    const r = await reihe.boundingBox(), y = r.y + r.height / 2, x = weit < 0 ? r.x + r.width - 30 : r.x + 30;
    await hand.auf({ x, y });
    await hand.zu({ x: x + weit, y }, 6, pause);
    await hand.los();
  };

  /* Dreißig Wische, von zaghaft bis heftig, hin und zurück. */
  const WEITEN = [25, 60, 90, 130, 170, 220, 280, 330, 45, 110], PAUSEN = [60, 16, 4, 0, 30];
  const dreissig = async (reihe, mittig) => {
    const daneben = [], karten = new Set();
    let richtung = -1;
    for (let i = 0; i < 30; i += 1) {
      await wischen(reihe, richtung * WEITEN[i % WEITEN.length], PAUSEN[i % PAUSEN.length]);
      const l = await lage(reihe, mittig);
      karten.add(l.karte);
      if (l.ab >= 1.5) daneben.push(i + 1 + ": " + l.ab.toFixed(0));
      if (l.x >= l.max - 2) richtung = 1; else if (l.x <= 2) richtung = -1;
    }
    soll(!daneben.length, daneben.length + " von 30 Wischen enden zwischen zwei Karten (Wisch: Punkte daneben) " + daneben.slice(0, 6).join(", "));
    soll(karten.size > 2, "die Reihe hat sich kaum bewegt (" + karten.size + " Karten)");
  };

  /* Ein heftiger Wisch geht eine Karte weit, die letzte Karte lässt sich erreichen. Der Finger
     selbst bleibt kürzer als eine Karte: Was er zieht, ist gezogen, nur der Schwung soll nichts überspringen. */
  const eineNachDerAnderen = async (reihe, mittig) => {
    await reihe.evaluate((el) => { el.scrollLeft = 0; });
    let l = await lage(reihe, mittig);
    for (let i = 1; i <= 3 && l.x < l.max - 2; i += 1) {
      await wischen(reihe, -110, 0, heftig);
      l = await lage(reihe, mittig);
      soll(l.karte === i || l.x >= l.max - 2, "Wisch " + i + " landet auf Karte " + (l.karte + 1) + " statt " + (i + 1));
      soll(l.ab < 1.5, "Wisch " + i + ": " + l.ab.toFixed(0) + " Punkte daneben");
    }
    /* Ans Ende: kurz davor hinstellen, der Rest mit dem Finger. */
    await reihe.evaluate((el) => { el.scrollLeft = el.scrollWidth - el.clientWidth - 320; });
    for (let i = 0; i < 4 && l.karte < l.zahl - 1; i += 1) {
      await wischen(reihe, -220, 0, heftig);
      l = await lage(reihe, mittig);
      if (l.x >= l.max - 2) break;
    }
    soll(l.x >= l.max - 2 && l.ab < 1.5, "die letzte Karte ist nicht erreichbar");
  };

  const senkrecht = async (karte) => {
    await karte.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await warte(300);
    const vor = await karte.boundingBox();
    await f.auf({ x: vor.x + 80, y: vor.y + 180 });
    await f.zu({ x: vor.x + 80, y: vor.y + 20 }, 8);
    await f.los();
    await warte(500);
    const nach = await karte.boundingBox();
    soll(vor.y - nach.y > 60, "senkrecht auf der Karte bewegt die Seite nur um " + (vor.y - nach.y).toFixed(0) + " Punkte");
    await karte.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await warte(300);
  };

  const reihe = sichtbar(reiheWahl);
  await schritt(name + ": senkrecht rollen beginnt auch auf einer Karte", async () => {
    await gehe(weg, 900);
    await senkrecht(sichtbar(karteWahl));
  });
  await schritt(name + ": nach 30 Wischen nie zwischen zwei Karten", async () => { await dreissig(reihe, mittig); });
  await schritt(name + ": ein Wisch ist eine Karte, bis zur letzten", async () => { await eineNachDerAnderen(reihe, mittig); });
  await schritt(name + ": nach dem Drehen steht wieder eine Karte", async () => {
    await reihe.evaluate((el) => { el.scrollLeft = 0; });
    await wischen(reihe, -120, 30);
    const vor = await lage(reihe, mittig);
    for (const breite of [430, 360, 390]) {
      await seite.setViewportSize({ width: breite, height: 844 });
      await warte(300);
      const l = await lage(reihe, mittig);
      soll(l.ab < 1.5 && l.karte === vor.karte, "bei " + breite + " Punkten: Karte " + (l.karte + 1) + " statt " + (vor.karte + 1) + ", " + l.ab.toFixed(0) + " daneben");
    }
  });
}
