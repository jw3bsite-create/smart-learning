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
 * Zwei Formen des Pools werden verstanden: die aus dem Prompt
 * (`reaktionenPrompt.js`: titel, links/rechts als Texte, namen) und die des
 * Pools vom 3.12.2026 (aufgabe, links/rechts als { k, formel }, hinweis,
 * erklaerung, ohne namen). Fehlende Namen kommen aus `stoffnamen.json`; der
 * Titel ist dann der Aufgabensatz.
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
const FELDER = ["id", "stufe", "titel", "links", "rechts", "loesung", "fehlt", "namen", "hinweis", "erklaerung"];
const STOFFNAMEN = JSON.parse(fs.readFileSync(new URL("./stoffnamen.json", import.meta.url), "utf8"));

/* Unicode-Ziffern und -Ladungen der Anzeige zurück in die Schreibweise der App. */
const HOCH = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁺": "+", "⁻": "-" };
const formelText = (f) => String(f).replace(/[₀-₉]/g, (z) => String(z.charCodeAt(0) - 0x2080))
  .replace(/[⁰-⁹⁺⁻¹²³]+$/, (m) => "^" + [...m].map((z) => HOCH[z]).join(""));

/** Eine Aufgabe aus dem Pool in die Form des Vorrats bringen. */
export function poolAufgabe(roh) {
  if (!roh || typeof roh !== "object") return roh;
  const seite = (liste) => Array.isArray(liste) ? liste.map((t) => formelText(typeof t === "object" && t ? t.formel : t)) : liste;
  const links = seite(roh.links), rechts = seite(roh.rechts);
  const zahlen = (liste) => (liste || []).map((t) => (typeof t === "object" && t ? t.k : undefined));
  const ausK = [...zahlen(roh.links), ...zahlen(roh.rechts)];
  const loesung = Array.isArray(roh.loesung) ? roh.loesung
    : Array.isArray(roh.koeffizienten) ? roh.koeffizienten
      : ausK.every((k) => Number.isInteger(k)) ? ausK : undefined;
  const alle = [...(links || []), ...(rechts || [])];
  const namen = Array.isArray(roh.namen) ? roh.namen
    : alle.every((f) => STOFFNAMEN[f]) ? alle.map((f) => STOFFNAMEN[f]) : undefined;
  const titel = roh.titel || (typeof roh.aufgabe === "string" ? roh.aufgabe.trim().replace(/\.$/, "") : undefined);
  return { ...roh, links, rechts, loesung, namen, titel };
}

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
  const elf = ELF.map((id) => bisher.find((a) => a.id === id)).filter(Boolean).map((a) => ({ ...a }));
  const vorrat = [...elf];
  const doppeltZuElf = [], doppeltImPool = [], mangelhaft = [];
  for (const eintrag of pool) {
    const roh = poolAufgabe(eintrag);
    const a = Object.fromEntries(FELDER.filter((k) => roh?.[k] !== undefined).map((k) => [k, roh[k]]));
    const maengel = aufgabePruefen(a);
    if (a.stufe === undefined) maengel.push("stufe fehlt");
    if (maengel.length) { mangelhaft.push({ id: roh?.id, maengel }); continue; }
    const alt = elf.find((e) => gleicheReaktion(e, a));
    if (alt) {
      // Die elf bleiben, wie sie sind; nur Hinweis und Erklärung aus dem Pool
      // kommen dazu, wenn sie noch keine haben.
      for (const feld of ["hinweis", "erklaerung"]) if (a[feld] && !alt[feld]) alt[feld] = a[feld];
      doppeltZuElf.push({ id: a.id, wie: alt.id });
      continue;
    }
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
  let text = "  { " + teile.join(", ") + ",\n    namen: " + js(a.namen);
  if (a.hinweis) text += ",\n    hinweis: " + JSON.stringify(a.hinweis);
  if (a.erklaerung) text += ",\n    erklaerung: " + JSON.stringify(a.erklaerung);
  return text + " },";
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
