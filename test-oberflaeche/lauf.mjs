/*
 * Der Oberflächentest: die gebaute App in einem echten Browser.
 *
 * Die Prüfungen unter test/ sichern den rechnenden Kern und den Speicher. Was
 * sie nicht sehen: ob ein Weg wirklich von Anfang bis Ende geht, ob am Handy
 * etwas über den Rand ragt, ob die Lösung zu früh im Bild steht.
 *
 *   npm run test:oberflaeche              alles
 *   node test-oberflaeche/lauf.mjs abrufen seiten    nur diese Bereiche
 *   node test-oberflaeche/lauf.mjs --teil 2/4        ein Viertel davon (teile.mjs)
 *
 * Je Datei in wege/ ein Bereich mit eigenem Browser und erfundenem Bestand
 * (werkzeug/probe/bestand.js); bis zu drei laufen zugleich.
 *
 * Gesteuert wird ein vorhandener Browser (Edge, in der Cloud Chromium),
 * heruntergeladen wird keiner. Ein anderer: BROWSER_PFAD=…
 */

import { readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { probebestand } from "../werkzeug/probe/bestand.js";
import { ZUGLEICH, nachDauer, teilLesen } from "./teile.mjs";
import { oeffnen, server, warte, rundeSpielen } from "./hilfen.mjs";

const ordner = new URL("./wege/", import.meta.url);
const nur = process.argv.slice(2);
const alle = readdirSync(ordner).filter((d) => d.endsWith(".mjs")).map((d) => d.slice(0, -4));
const bereiche = nur[0] === "--teil" ? teilLesen(nur[1], alle) : nachDauer(alle.filter((d) => !nur.length || nur.includes(d)));
if (nur[0] === "--teil") console.log("Teil " + nur[1] + ": " + bereiche.length + " von " + alle.length + " Bereichen\n");
const dienst = await server();
let fehlgeschlagen = 0;
const gescheitert = [];

async function laufen(name) {
  const { lage = {}, pruefen } = await import(new URL(name + ".mjs", ordner));
  const zeilen = [];
  const beginn = Date.now();
  const o = await oeffnen({ ...lage, adresse: dienst.adresse, bestand: lage.leer ? null : lage.roh ? lage.roh() : probebestand(lage.bestand) });
  const { seite } = o;
  const w = {
    ...o, warte,
    /* Nach jedem Wechsel gelten Tipps auf die neuen Antworten 350 ms lang nicht (useTippSchutz). */
    schutzVorbei: () => warte(500),
    soll: (bedingung, text) => { if (!bedingung) throw new Error(text); },
    gehe: async (weg, pause = 500) => { await seite.evaluate((x) => { window.location.hash = x; }, weg); await warte(pause); },
    weg: () => seite.evaluate(() => window.location.hash.slice(1)),
    knopf: (n) => seite.getByRole("button", { name: n }).first(),
    text: (wahl) => seite.locator(wahl).first().innerText(),
    neuLaden: async () => { await seite.reload(); await warte(1300); },
    rundeSpielen: (falsch) => rundeSpielen(seite, falsch),
    ausDb: (ablage) => seite.evaluate((a) => new Promise((fertig) => {
      const q = indexedDB.open("karteikasten");
      q.onsuccess = () => {
        const r = q.result.transaction(a).objectStore(a).getAll();
        r.onsuccess = () => { q.result.close(); fertig(r.result.filter((x) => !x.deleted)); };
      };
    }), ablage),
    schritt: async (was, fn) => {
      try { await fn(); zeilen.push("  ✔ " + was); }
      catch (e) {
        fehlgeschlagen += 1;
        const bild = join(tmpdir(), "anchor-klicktest-" + name + "-" + zeilen.length + ".png");
        await seite.screenshot({ path: bild }).catch(() => {});
        zeilen.push("  ✖ " + was + "\n      " + String(e?.message || e).split("\n").slice(0, 3).join(" ") + "\n      " + bild);
      }
    },
  };
  try {
    await pruefen(w);
    const unerwartet = [...new Set(o.fehler)].filter((f) => !lage.erwartet?.test(f));
    if (!lage.fehlerErlaubt) await w.schritt("keine Fehler in der Konsole", () => w.soll(!unerwartet.length, unerwartet.slice(0, 3).join(" | ")));
  } catch (e) {
    fehlgeschlagen += 1; zeilen.push("  ✖ abgebrochen: " + String(e?.message || e).split("\n")[0]);
  } finally { await o.schliessen(); }
  gescheitert.push(...zeilen.filter((z) => z.includes("✖")).map((z) => name + ": " + z));
  console.log(name + " (" + ((Date.now() - beginn) / 1000).toFixed(0) + " s)\n" + zeilen.join("\n"));
}

const schlange = [...bereiche];
await Promise.all(Array.from({ length: ZUGLEICH }, async () => { while (schlange.length) await laufen(schlange.shift()); }));
dienst.schliessen();
/* Als Hinweis am Lauf: Die Protokolle von GitHub liest nur, wer angemeldet ist. */
if (process.env.GITHUB_ACTIONS) for (const f of gescheitert) console.log("::error::" + f.replace(/\s+/g, " ").trim());
console.log(fehlgeschlagen ? "\n" + fehlgeschlagen + " Schritt(e) fehlgeschlagen." : "\nAlles bestanden.");
process.exit(fehlgeschlagen ? 1 : 0);
