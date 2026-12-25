/*
 * Bildschirmfotos der gebauten App mit dem erfundenen Bestand aus
 * werkzeug/probe/bestand.js, zum Ansehen statt zum Prüfen.
 *
 *   npx vite build
 *   node test-oberflaeche/fotos.mjs <Zielordner> [--pc] [--dsf=2] [--breite=360] [--heute=5] [--schwierig] [--neue] [--gross] [--abitur] [--doppelt] [--ungesehen=300] [--kopien=2]
 *        [--set='{"helligkeit":"hell"}'] [weg …]
 *
 * Ein Weg darf Schritte tragen, mit | getrennt:
 *   "/faecher|klick:Mathe|rolle:400|warte:500|taste:Enter|js:location.reload()"
 *   "/punkte|zieh:.saeule,0,-30|los"
 *   "/abrufen/alle|runde:3"    spielt die Runde zu Ende, jede dritte Karte falsch
 * und einen Namen davor: "faecher-offen=/faecher|klick:Mathe".
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { probebestand } from "../werkzeug/probe/bestand.js";
import { oeffnen, warte, rundeSpielen } from "./hilfen.mjs";

const angaben = process.argv.slice(2);
const wahl = Object.fromEntries(angaben.filter((a) => a.startsWith("--")).map((a) => { const [k, ...w] = a.slice(2).split("="); return [k, w.join("=") || true]; }));
const [ziel = ".", ...wege] = angaben.filter((a) => !a.startsWith("--"));
mkdirSync(ziel, { recursive: true });
const { seite, fehler, schliessen } = await oeffnen({ pc: Boolean(wahl.pc), dsf: Number(wahl.dsf) || 1, breite: Number(wahl.breite) || null, hoehe: Number(wahl.hoehe) || null, abitur: Boolean(wahl.abitur),
  bestand: wahl.leer ? null : probebestand({ einstellungen: wahl.set ? JSON.parse(wahl.set) : {}, vielfach: Number(wahl.vielfach) || 1, heute: Number(wahl.heute) || 0, schwierig: Boolean(wahl.schwierig), neue: Boolean(wahl.neue), doppelt: Boolean(wahl.doppelt), ungesehen: Number(wahl.ungesehen) || 0, kopien: Number(wahl.kopien) || 0, gross: Boolean(wahl.gross) }) });

for (const angabe of wege.length ? wege : ["/start"]) {
  const gleich = /^[\w-]+=/.exec(angabe);
  const [weg, ...schritte] = (gleich ? angabe.slice(gleich[0].length) : angabe).split("|");
  if (weg) { await seite.evaluate((w) => { window.location.hash = w; }, weg); await warte(1300); }
  for (const s of schritte) {
    const i = s.indexOf(":"); const art = i < 0 ? s : s.slice(0, i); const was = i < 0 ? "" : s.slice(i + 1);
    if (art === "klick") await seite.getByRole("button", { name: was }).first().click({ timeout: 3000 }).catch((f) => console.log("Klick „" + was + "“: " + f.message.split("\n")[0]));
    else if (art === "wahl") await seite.locator(was).first().click({ timeout: 3000 }).catch((f) => console.log("Wahl " + was + ": " + f.message.split("\n")[0]));
    else if (art === "tippe") await seite.keyboard.type(was);
    else if (art === "taste") await seite.keyboard.press(was);
    else if (art === "rolle") await seite.evaluate((y) => window.scrollTo(0, y), Number(was));
    else if (art === "warte") await warte(Number(was));
    else if (art === "runde") await rundeSpielen(seite, was);
    else if (art === "zieh") {      // zieh:<Auswahl>,dx,dy — hält fest, bis „los“
      const [, was2, dx, dy] = /^(.*),(-?\d+),(-?\d+)$/.exec(was), r = await seite.locator(was2).first().boundingBox(), y = r.y + r.height * 0.7;
      await seite.mouse.move(r.x + r.width / 2, y); await seite.mouse.down(); await seite.mouse.move(r.x + r.width / 2 + Number(dx), y + Number(dy), { steps: 6 });
    } else if (art === "los") await seite.mouse.up();
    else if (art === "js") console.log(await seite.evaluate(was));
    if (art !== "warte") await warte(600);
  }
  const name = gleich ? gleich[0].slice(0, -1) : weg.replace(/[^a-z0-9]+/gi, "_").replace(/^_|_$/g, "") || "stapel";
  await seite.screenshot({ path: join(ziel, name + ".png"), fullPage: Boolean(wahl.ganz) });
}
if (fehler.length) console.log("Fehler auf der Seite:\n" + [...new Set(fehler)].join("\n"));
await schliessen();
