/*
 * Sieht die App noch genauso aus? Für Umbauten, bei denen sich nichts ändern soll.
 *
 *   npx vite build --outDir <dist-alt>      (vor dem Umbau)
 *   npx vite build --outDir <dist-neu>      (danach)
 *   node test-oberflaeche/vergleich.mjs <dist-alt> <dist-neu> [Ausgabeordner]
 *
 * Beide Fassungen bekommen denselben erfundenen Bestand, Uhr und Zufall
 * stehen fest, Bewegungen sind aus. Dann wird jede Seite am Handy und am PC,
 * dunkel und hell, Punkt für Punkt verglichen. Weicht etwas ab, liegen beide
 * Bilder und die Unterschiede (rot) im Ausgabeordner.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { probebestand } from "../werkzeug/probe/bestand.js";
import { oeffnen, server, warte } from "./hilfen.mjs";

const [alt, neu, ziel = "vergleich"] = process.argv.slice(2);
if (!alt || !neu) { console.error("Aufruf: vergleich.mjs <dist-alt> <dist-neu> [Ordner]"); process.exit(1); }
const UHR = Date.now();
const S = "/stapel/s0_0";
const WEGE = {
  start: "/start", faecher: "/faecher", fach: "/fach/f0", stapelliste: "/", stapel: S, "stapel-text": "/stapel/hart", bearbeiten: S + "/bearbeiten",
  karten: S + "/karten", lernen: S + "/lernen", schreiben: S + "/schreiben", test: S + "/test", zuordnen: S + "/zuordnen", neue: "/neu",
  punkte: "/punkte", fortschritt: "/statistik", einschaetzung: "/kalibrierung", auswertung: "/auswertung", fehlerheft: "/fehler",
  fragen: "/fragen", erklaeren: "/erklaeren", pruefungen: "/pruefung", papierkorb: "/papierkorb", hilfe: "/hilfe", mehr: "/mehr",
  ...Object.fromEntries(["", "/lernen", "/stimme", "/erinnerung", "/aussehen", "/cloud", "/daten", "/erweitert"]
    .map((g) => ["einstellungen" + g.replace("/", "-"), "/einstellungen" + g])),
  abrufen: "/abrufen/f0",
};

/* Beim Fotografieren zieht der Zufall fast immer dieselbe Zahl: Sonst nähme
   schon ein einziges Zeichnen mehr eine andere Karte. Der kleine Zuwachs hält
   Kennungen eindeutig. */
const still = async (kontext) => {
  await kontext.clock.setFixedTime(UHR);
  await kontext.addInitScript(() => {
    let z = 0;
    Math.random = () => { z += 1; return 0.42 + z * 1e-9; };
    navigator.storage.estimate = async () => ({ usage: 3200000, quota: 1e9 });
  });
};

async function aufnehmen(ordner, { pc, hell }) {
  const s = await server(resolve(ordner));
  const { seite, fehler, schliessen } = await oeffnen({ pc, adresse: s.adresse, vorher: still,
    bestand: probebestand({ schwierig: true, neue: true, einstellungen: { helligkeit: hell ? "hell" : "dunkel", ruhig: true } }) });
  await seite.emulateMedia({ reducedMotion: "reduce" });
  const bilder = new Map();
  const bild = async (n) => bilder.set((pc ? "pc-" : "handy-") + (hell ? "hell-" : "dunkel-") + n, await seite.screenshot({ animations: "disabled", caret: "hide" }));
  for (const [n, weg] of Object.entries(WEGE)) { await seite.evaluate((w) => { window.location.hash = w; }, weg); await warte(600); await bild(n); }
  /* Die Uhr rückt vor, sonst hielte der Schutz gegen Doppeltipps für immer. */
  for (const [i, [wahl, n]] of [[".einschaetzung button", "abrufen-offen"], [".bewertung button:nth-of-type(3)", "abrufen-danach"]].entries()) {
    await seite.clock.setFixedTime(UHR + 4000 * (i + 1));
    await seite.locator(wahl).first().click(); await warte(600); await bild(n);
  }
  await schliessen(); s.schliessen();
  return { bilder, fehler };
}

const lagen = [{ pc: false, hell: false }, { pc: false, hell: true }, { pc: true, hell: false }, { pc: true, hell: true }];
const beide = async (ordner) => {
  const teile = await Promise.all(lagen.map((l) => aufnehmen(ordner, l)));
  return { bilder: new Map(teile.flatMap((t) => [...t.bilder])), fehler: teile.flatMap((t) => t.fehler) };
};
const a = await beide(alt), b = await beide(neu);
const { seite: rechner, schliessen } = await oeffnen({ pc: true, adresse: "about:blank" });
mkdirSync(ziel, { recursive: true });
let gleich = 0, anders = 0;
for (const [name, bild] of a.bilder) {
  const andere = b.bilder.get(name);
  if (bild.equals(andere)) { gleich += 1; continue; }
  const r = await rechner.evaluate(async ([x, y]) => {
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
  if (r.zahl < 10) { gleich += 1; continue; }
  anders += 1;
  console.log("✖ " + name + ": " + r.zahl + " Punkte, Zeilen " + r.oben + "–" + r.unten);
  writeFileSync(ziel + "/" + name + "-1-alt.png", bild);
  writeFileSync(ziel + "/" + name + "-2-neu.png", andere);
  writeFileSync(ziel + "/" + name + "-3-rot.png", Buffer.from(r.bild, "base64"));
}
for (const f of b.fehler) console.log("✖ " + f);
console.log(gleich + " Bilder gleich, " + anders + " anders, " + b.fehler.length + " Fehler in der neuen Fassung (alt: " + a.fehler.length + ").");
await schliessen();
process.exit(anders || b.fehler.length ? 1 : 0);
