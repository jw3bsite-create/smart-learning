/*
 * Misst, was ein Finger auf Leisten und Linien kostet.
 *
 *   node test-oberflaeche/gesten.mjs [leiste auswahl zeit tage stapel zuziehen] [--bremse=4] [--gross] [--dist=ordner] [--json=datei]
 *
 * Der Finger fährt je Bedienung zwei Sekunden hin und her, am Handymaß, mit
 * 51 Stapeln und 760 Karten. Gezählt wird nur diese Bewegung, ohne Aufsetzen
 * und Loslassen:
 *
 *   Bilder/s   wie viele Bilder der Browser zeichnen konnte
 *   Hänger     die längste Pause zwischen zwei Bildern
 *   Layouts    wie oft er die Seite neu gesetzt hat
 *   Stile      wie oft er Stile neu gerechnet hat
 *   React      wie oft React die Seite nachgeführt hat
 *   Rechnen    Millisekunden Skript, Stil und Layout zusammen, je Bild
 *   Abstand    wie weit die Markierung (oder das Blatt) im Schnitt neben dem Finger steht (Punkte)
 *   springt    um wie viele Punkte sich das Bild unter dem Text verschiebt
 *
 * Nur Zahlen vom selben Rechner gehören nebeneinander.
 */
import { writeFileSync } from "node:fs";
import { finger, oeffnen, server, warte } from "./hilfen.mjs";
import { eigeneGroesse } from "../werkzeug/probe/groesse.js";

const angabe = (n, sonst) => process.argv.find((w) => w.startsWith("--" + n + "="))?.slice(n.length + 3) ?? sonst;
const bremse = Number(angabe("bremse", 4));
const nur = process.argv.slice(2).filter((w) => !w.startsWith("--")), gross = process.argv.includes("--gross");
const probe = eigeneGroesse();
if (gross) probe.settings.find((e) => e.key === "einstellungen").value.schriftstufe = "gross";
const s = await server(angabe("dist") || undefined);
const o = await oeffnen({ bestand: probe, adresse: s.adresse, vorher: (k) => k.addInitScript(() => {
  /* React meldet hier jedes Nachführen, auch in der fertigen Fassung. */
  window.__react = 0;
  window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = { supportsFiber: true, inject: () => 1, checkDCE() {}, onCommitFiberUnmount() {}, onPostCommitFiberRoot() {}, onCommitFiberRoot() { window.__react += 1; } };
}) });
const { seite, kontext } = o;
const f = await finger(kontext, seite);
const cdp = await kontext.newCDPSession(seite);
await cdp.send("Performance.enable");
await cdp.send("Emulation.setCPUThrottlingRate", { rate: bremse });
await warte(4000);                                                     // was im Hintergrund lädt, ist da

await seite.evaluate(() => {
  const m = window.__mess = { an: false };
  addEventListener("pointermove", (e) => { m.x = e.clientX; m.y = e.clientY; }, true);
  m.beginne = (marke, fest, blatt) => {
    Object.assign(m, { an: true, bilder: [], abstand: [], lagen: new Set(), erst: null });
    const nachher = new MessageChannel();
    nachher.port1.onmessage = () => {
      /* Zwei ineinander geschobene Fenster: Das erste beginnt links, das letzte endet rechts. */
      /* Die Form der Leiste steht im Umriss, nicht im Kasten: Sie beginnt mit „M links oben H rechts“. */
      const kasten = (x) => { const r = x.getBoundingClientRect(), u = x.style.clipPath.match(/^path\("M ?([\d.-]+) [\d.-]+ ?H ?([\d.-]+)/); return u ? { left: r.left + Number(u[1]), right: r.left + Number(u[2]) } : r; };
      const teile = marke ? [...document.querySelectorAll(marke)].filter((x) => x.getClientRects().length).slice(0, 2).map(kasten) : [];
      if (teile.length && m.x !== undefined) m.abstand.push(Math.abs((teile[0].left + teile.at(-1).right) / 2 - m.x));
      const b2 = blatt && [...document.querySelectorAll(blatt)].find((x) => x.getClientRects().length);
      if (b2) { const d = b2.getBoundingClientRect().top - m.y; m.erst ??= d; m.abstand.push(Math.abs(d - m.erst)); }
      const f2 = fest && [...document.querySelectorAll(fest)].find((x) => x.getClientRects().length);
      if (f2) m.lagen.add(Math.round(f2.getBoundingClientRect().y));
    };
    const bild = () => { if (!m.an) return; m.bilder.push(performance.now()); if (marke || fest || blatt) nachher.port2.postMessage(0); requestAnimationFrame(bild); };
    requestAnimationFrame(bild);
  };
  m.fertig = () => {
    m.an = false;
    const b = m.bilder; let haenger = 0;
    for (let i = 1; i < b.length; i += 1) haenger = Math.max(haenger, b[i] - b[i - 1]);
    const lagen = [...m.lagen];
    return { bilder: (b.length - 1) / ((b.at(-1) - b[0]) / 1000), zahl: b.length, haenger,
      abstand: m.abstand.length ? m.abstand.reduce((a, x) => a + x, 0) / m.abstand.length : null, springt: lagen.length ? Math.max(...lagen) - Math.min(...lagen) : null };
  };
});
const werte = async () => Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((x) => [x.name, x.value]));

const SCHRITTE = 120, KURZ = 60;
/* Hin und her zwischen zwei Stellen, wie ein Finger: an den Enden langsamer. */
async function fahren(a, b, schritte) {
  const beginn = Date.now();
  for (let i = 1; i <= schritte; i += 1) {
    const t = (1 - Math.cos((i / 60) * Math.PI * 2)) / 2;
    await f.zu({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }, 1, 0);
    const rest = beginn + i * 16.7 - Date.now();
    if (rest > 0) await warte(rest);
  }
}
/* Erst nur zählen, dann ein zweites Mal mit Nachmessen: Das Messen kostet selbst Layouts. */
async function messen(a, b, { marke, fest, blatt }) {
  const einmal = async (m, w, schritte, bl = null) => {
    if (blatt) { await f.auf({ x: a.x, y: a.y - 40 }); await f.zu(a, 5); }
    else { await f.auf(a); await f.zu({ x: a.x + (b.x > a.x ? 14 : -14), y: a.y }, 2); await f.zu(a, 2); }
    await warte(300);
    const react = await seite.evaluate(() => window.__react), vor = await werte();
    await seite.evaluate((x) => window.__mess.beginne(...x), [m, w, bl]);
    await fahren(a, b, schritte);
    const z = await seite.evaluate(() => window.__mess.fertig()), nach = await werte();
    z.react = await seite.evaluate(() => window.__react) - react;
    z.layouts = nach.LayoutCount - vor.LayoutCount; z.stile = nach.RecalcStyleCount - vor.RecalcStyleCount;
    z.rechnen = (["ScriptDuration", "LayoutDuration", "RecalcStyleDuration"].reduce((x, k) => x + nach[k] - vor[k], 0) * 1000) / z.zahl;
    await f.abbruch(); await warte(300);
    return z;
  };
  const z = await einmal(null, null, SCHRITTE), zwei = marke || fest || blatt ? await einmal(marke, fest, KURZ, blatt) : {};
  return { ...z, abstand: marke || blatt ? zwei.abstand : null, springt: fest ? zwei.springt : null };
}
const kasten = async (was) => { await was.evaluate((el) => el.scrollIntoView({ block: "center" })); await warte(300); return was.boundingBox(); };
const gehe = async (w) => { await seite.evaluate((x) => { location.hash = x; }, w); await warte(1600); };

const FAELLE = [
  ["leiste", "Leiste, ganz", "/start", async () => { const r = await seite.locator(".hauptleiste").boundingBox(); return [{ x: r.x + 45, y: r.y + 34 }, { x: r.x + r.width - 45, y: r.y + 34 }, {}]; }],
  ["leiste", "Leiste, vor dem Anker", "/start", async () => { const r = await seite.locator(".hauptleiste").boundingBox(); return [{ x: r.x + 45, y: r.y + 34 }, { x: r.x + 100, y: r.y + 34 }, { marke: ".marke-schiene, .leiste-form" }]; }],
  ["auswahl", "Auswahlleiste", "/statistik", async () => { const r = await kasten(seite.locator(".pillen").first()); return [{ x: r.x + 60, y: r.y + 26 }, { x: r.x + r.width - 60, y: r.y + 26 }, { marke: ".wahl-marke > span, .wahl-marke > span > span" }]; }],
  ["zeit", "Lernzeit", "/statistik", async () => { const r = await kasten(seite.locator(".linienfeld").nth(1)); return [{ x: r.x + 40, y: r.y + 60 }, { x: r.x + r.width - 40, y: r.y + 60 }, { fest: ".rueck-seite .linienfeld:not(.tage), .linienfeld:not(.tage)" }]; }],
  ["tage", "Lerntage", "/statistik", async () => { const r = await kasten(seite.locator(".linienfeld.tage").first()); return [{ x: r.x + 40, y: r.y + 60 }, { x: r.x + r.width - 40, y: r.y + 60 }, { fest: ".linienfeld:not(.tage)" }]; }],
  ["stapel", "Linien im Stapel", null, async () => { const r = await kasten(seite.locator(".stapel-seite .linienfeld").first()); return [{ x: r.x + 40, y: r.y + 60 }, { x: r.x + r.width - 40, y: r.y + 60 }, { fest: ".stapel-knoepfe" }]; }],
  ["zuziehen", "Fach zuziehen", "/faecher", async () => { await seite.locator(".fk-tipp").first().click(); await warte(1500); return [{ x: 200, y: 170 }, { x: 200, y: 400 }, { blatt: ".ist-offen .fk-name" }]; }],
  ["zuziehen", "Stapel zuziehen", null, async () => [{ x: 200, y: 170 }, { x: 200, y: 400 }, { blatt: ".stapel-seite .stapel-kopf" }]],
  ["zuziehen", "Blatt zuziehen", "/fach/" + probe.subjects[0].id, async () => { await seite.locator(".kopf .symbolknopf").last().click(); await warte(900); const r = await seite.locator(".dialog").boundingBox(); return [{ x: 200, y: r.y + 80 }, { x: 200, y: r.y + 300 }, { blatt: ".dialog" }]; }],
];
const SPALTEN = [["bilder", "Bilder/s"], ["haenger", "Hänger"], ["layouts", "Layouts"], ["stile", "Stile"], ["react", "React"], ["rechnen", "Rechnen"], ["abstand", "Abstand"], ["springt", "springt"]];
const zeigen = (k, v) => (v === null || v === undefined || Number.isNaN(v) ? "–" : ["rechnen", "abstand"].includes(k) ? v.toFixed(1).replace(".", ",") : String(Math.round(v)));
console.log(`\n${bremse}-fach gebremst, ${SCHRITTE} Fingerbewegungen in zwei Sekunden\n`);
console.log("".padEnd(24) + SPALTEN.map(([, n]) => n.padStart(9)).join(""));
const ergebnis = {};
for (const [art, name, weg, wo] of FAELLE) {
  if (nur.length && !nur.includes(art)) continue;
  if (weg) await gehe(weg);
  else { await gehe("/"); await seite.locator(".stapel-zeile", { hasText: "Differentialrechnung" }).first().click(); await warte(2000); }
  const [a, b, was] = await wo();
  const z = ergebnis[name] = await messen(a, b, was);
  console.log(name.padEnd(24) + SPALTEN.map(([k]) => zeigen(k, z[k]).padStart(9)).join(""));
}
if (angabe("json")) writeFileSync(angabe("json"), JSON.stringify(ergebnis, null, 1));
if (o.fehler.length) console.log("\nFehler: " + o.fehler.join("\n"));
await o.schliessen(); s.schliessen();
process.exit();
