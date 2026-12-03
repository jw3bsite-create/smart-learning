/*
 * Auswertung einer Sicherungsdatei, ohne die App (3.12.2026).
 *
 *   node werkzeug/auswertung.mjs anchor-2026-12-03.json [--planer]
 *
 * Gibt als Markdown aus, ob die Maßnahmen der Recherche wirken
 * (core/wirkung.js), und mit --planer, ob angepasste FSRS-Parameter die
 * eigene Historie besser vorhersagen (core/optimierer.js). Dieselbe
 * Rechnung wie auf der Seite „Auswertung“ in der App — gedacht für den
 * Chat: Sicherungsdatei schicken, Bericht in den Notizen ablegen.
 *
 * Liest nur. Die Datei enthält persönliche Daten; sie gehört nicht ins Git.
 */

import { readFile } from "node:fs/promises";
import { wirkungAuswerten, wirkungAlsText } from "../src/core/wirkung.js";
import { optimieren, ergebnisInWorten } from "../src/core/optimierer.js";

const [pfad, ...schalter] = process.argv.slice(2);
if (!pfad) {
  console.error("Aufruf: node werkzeug/auswertung.mjs <sicherungsdatei.json> [--planer]");
  process.exit(1);
}

const daten = JSON.parse(await readFile(pfad, "utf8"));
const reviews = Array.isArray(daten.reviews) ? daten.reviews : [];
const einstellungen = daten.einstellungen && typeof daten.einstellungen === "object" ? daten.einstellungen : {};
const echte = reviews.filter((r) => !r.deleted && r.flag === "normal");
const datum = (ms) => new Date(ms).toLocaleDateString("de-DE");

console.log("# Auswertung " + new Date().toLocaleDateString("de-DE"));
console.log("");
console.log("Datei: " + pfad.split(/[\\/]/).pop() + " · " + reviews.length + " Antworten, davon "
  + echte.length + " echte Abrufe"
  + (echte.length ? " (" + datum(Math.min(...echte.map((r) => r.zeit))) + " bis "
    + datum(Math.max(...echte.map((r) => r.zeit))) + ")" : ""));
console.log("");
console.log("## Wirken die Maßnahmen?");
console.log("");
console.log(wirkungAlsText(wirkungAuswerten(reviews, einstellungen)));

if (schalter.includes("--planer")) {
  console.log("");
  console.log("## Passt der Planer?");
  console.log("");
  const e = await optimieren(reviews);
  console.log(ergebnisInWorten(e));
  if (e.genug) {
    const p = (x) => (x * 100).toFixed(1).replace(".", ",") + " %";
    console.log("");
    console.log("| | Vorgabe | angepasst |");
    console.log("|---|---|---|");
    console.log("| Log-Verlust (Prüfmenge, " + e.nachher.pruefen.n + ") | "
      + e.vorher.pruefen.verlust.toFixed(4) + " | " + e.nachher.pruefen.verlust.toFixed(4) + " |");
    console.log("| Vorhersagefehler (RMSE) | " + p(e.vorher.pruefen.rmse) + " | " + p(e.nachher.pruefen.rmse) + " |");
    console.log("");
    console.log("Parameter: `" + JSON.stringify(e.w) + "`");
  }
}
