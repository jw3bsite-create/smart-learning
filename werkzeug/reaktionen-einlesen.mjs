/*
 * Einen Aufgabenpool für die Reaktionsgleichung des Tages einlesen
 * (Wunsch des Nutzers, 4.12.2026).
 *
 *   node werkzeug/reaktionen-einlesen.mjs <reaktionen-pool.json> [--schreiben]
 *
 * Der neue Vorrat sind die elf ursprünglichen Aufgaben und der Pool. Aus dem
 * Pool fällt heraus, was eine der elf noch einmal ist (gleiche Stoffe links
 * und rechts, gleich geschrieben oder nicht), was im Pool doppelt steht und
 * was `aufgabePruefen` nicht besteht. Alle übrigen bisherigen Aufgaben werden
 * ersetzt; welche davon im Pool fehlen, wird genannt.
 *
 * Ohne --schreiben nur der Bericht; mit --schreiben wird
 * src/core/reaktionen-vorrat.js neu geschrieben, im Format der elf.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { AUFGABEN, aufgabePruefen, gleicheFormel } from "../src/core/reaktionen.js";

const ELF = ["knallgas", "rost", "methan", "propan", "aluminium", "haber", "natrium",
  "neutralisation", "ethanol", "hochofen", "silber"];
const FELDER = ["id", "stufe", "titel", "links", "rechts", "loesung", "fehlt", "namen"];

/* Gleiche Seite: dieselben Stoffe in beliebiger Reihenfolge. */
function gleicheSeite(a, b) {
  if (a.length !== b.length) return false;
  const rest = [...b];
  for (const f of a) {
    const i = rest.findIndex((g) => gleicheFormel(f, g));
    if (i < 0) return false;
    rest.splice(i, 1);
  }
  return true;
}
export const gleicheReaktion = (a, b) => gleicheSeite(a.links, b.links) && gleicheSeite(a.rechts, b.rechts);

/** Rechnet den neuen Vorrat aus. → { vorrat, doppeltZuElf, doppeltImPool, mangelhaft, ersetzt } */
export function vorratAusPool(pool, bisher = AUFGABEN) {
  const elf = ELF.map((id) => bisher.find((a) => a.id === id)).filter(Boolean);
  const vorrat = [...elf];
  const doppeltZuElf = [], doppeltImPool = [], mangelhaft = [];
  for (const roh of pool) {
    const a = Object.fromEntries(FELDER.filter((k) => roh?.[k] !== undefined).map((k) => [k, roh[k]]));
    const maengel = aufgabePruefen(a);
    if (a.stufe === undefined) maengel.push("stufe fehlt");
    if (maengel.length) { mangelhaft.push({ id: roh?.id, maengel }); continue; }
    const alt = elf.find((e) => gleicheReaktion(e, a));
    if (alt) { doppeltZuElf.push({ id: a.id, wie: alt.id }); continue; }
    const schon = vorrat.find((e) => e.id === a.id || gleicheReaktion(e, a));
    if (schon) { doppeltImPool.push({ id: a.id, wie: schon.id }); continue; }
    vorrat.push(a);
  }
  const ersetzt = bisher.filter((b) => !ELF.includes(b.id) && !vorrat.some((v) => gleicheReaktion(v, b)))
    .map((b) => b.id);
  return { vorrat, doppeltZuElf, doppeltImPool, mangelhaft, ersetzt };
}

/* Eine Aufgabe als Zeile(n) im Format der elf. */
const js = (wert) => JSON.stringify(wert).replace(/,/g, ", ");
function zeile(a) {
  const teile = ["id: " + JSON.stringify(a.id), "stufe: " + a.stufe, "titel: " + JSON.stringify(a.titel),
    "links: " + js(a.links), "rechts: " + js(a.rechts), "loesung: " + js(a.loesung)];
  if (a.fehlt !== undefined) teile.push("fehlt: " + a.fehlt);
  return "  { " + teile.join(", ") + ",\n    namen: " + js(a.namen) + " },";
}

export function vorratDatei(vorrat) {
  const nach = (s) => vorrat.filter((a) => a.stufe === s);
  const block = (name, liste) => liste.length ? "  // ------------------------------------------------ " + name
    + "\n" + liste.map(zeile).join("\n") + "\n" : "";
  return `/*
 * Der Vorrat der Reaktionsgleichung des Tages — reine Daten.
 * Prüfung und Anzeige: core/reaktionen.js. Neu geschrieben wird die Datei von
 * werkzeug/reaktionen-einlesen.mjs; jede Aufgabe prüft test/reaktionen.test.js.
 */

export const AUFGABEN = [
${[block("leicht", nach(1)), block("mittel", nach(2)), block("schwer", nach(3))].filter(Boolean).join("\n")}];
`;
}

/* ------------------------------------------------------------ Aufruf */

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const datei = process.argv[2];
  if (!datei) { console.error("Aufruf: node werkzeug/reaktionen-einlesen.mjs <pool.json> [--schreiben]"); process.exit(1); }
  const inhalt = JSON.parse(fs.readFileSync(datei, "utf8"));
  const pool = Array.isArray(inhalt) ? inhalt : inhalt.aufgaben;
  if (!Array.isArray(pool)) { console.error("Keine Liste „aufgaben“ in der Datei."); process.exit(1); }
  const e = vorratAusPool(pool);
  const stufen = [1, 2, 3].map((s) => e.vorrat.filter((a) => a.stufe === s).length);
  console.log("Im Pool: " + pool.length + " · neuer Vorrat: " + e.vorrat.length
    + " (leicht " + stufen[0] + ", mittel " + stufen[1] + ", schwer " + stufen[2] + ")");
  console.log("Doppelt zu den elf (" + e.doppeltZuElf.length + "): " + e.doppeltZuElf.map((d) => d.id + " = " + d.wie).join(", "));
  console.log("Doppelt im Pool (" + e.doppeltImPool.length + "): " + e.doppeltImPool.map((d) => d.id + " = " + d.wie).join(", "));
  console.log("Mangelhaft (" + e.mangelhaft.length + "):");
  for (const m of e.mangelhaft) console.log("  " + m.id + ": " + m.maengel.join("; "));
  console.log("Bisherige, die im neuen Vorrat fehlen (" + e.ersetzt.length + "): " + e.ersetzt.join(", "));
  if (process.argv.includes("--schreiben")) {
    const ziel = path.join(path.dirname(fileURLToPath(import.meta.url)), "../src/core/reaktionen-vorrat.js");
    fs.writeFileSync(ziel, vorratDatei(e.vorrat));
    console.log("Geschrieben: src/core/reaktionen-vorrat.js");
  }
}
