/*
 * Stapeldateien prüfen, bevor sie zum Nutzer gehen (9.12.2026).
 *
 *   node werkzeug/stapeldatei-pruefen.mjs <datei.json|datei.csv> [weitere …]
 *
 * Liest jede Datei wie die App („Stapeldatei einlesen“) und prüft dazu, was
 * die App klaglos annimmt, aber kaputt zeigt: verschluckte Backslashes in
 * JSON, Formeln, die KaTeX nicht setzen kann, einzelne $, Aufgaben ohne
 * Punkte, doppelte Karten (`core/stapelpruefung.js`).
 *
 * Ausgang: 0 = gut, 1 = Fehler (die App liest die Datei nicht),
 * 2 = nur Warnungen (die App liest sie, aber etwas stimmt fast sicher nicht).
 * Gebraucht vom Skill `.claude/skills/anchor-stapel`.
 */

import fs from "node:fs";
import path from "node:path";
import katex from "katex";
import { stapelPruefen } from "../src/core/stapelpruefung.js";
import { artenZaehlen } from "../src/core/stapeldatei.js";

const NAMEN = { frei: "frei", cloze: "Lückentext", mehrschritt: "Rechenweg", aufgabe: "Aufgabe" };
const dateien = process.argv.slice(2);
if (!dateien.length) {
  console.error("Aufruf: node werkzeug/stapeldatei-pruefen.mjs <datei> [weitere …]");
  process.exit(64);
}

let ausgang = 0;
for (const datei of dateien) {
  let inhalt;
  try { inhalt = fs.readFileSync(datei, "utf8"); }
  catch (e) { console.log("✗ " + datei + ": nicht lesbar (" + e.code + ")"); ausgang = 1; continue; }
  const { stapel, fehler, hinweise, warnungen } =
    stapelPruefen(inhalt, { dateiname: path.basename(datei), katex });
  if (stapel && !warnungen.length) {
    const arten = Object.entries(artenZaehlen(stapel.karten))
      .map(([a, n]) => n + " " + (NAMEN[a] || a)).join(", ");
    const abschnitte = new Set(stapel.karten.map((k) => k.abschnitt).filter(Boolean)).size;
    console.log("✓ " + datei + ": „" + stapel.titel + "“"
      + (stapel.fach ? " (Fach " + stapel.fach + ")" : " (ohne Fach)")
      + ", " + stapel.karten.length + (stapel.karten.length === 1 ? " Karte: " : " Karten: ") + arten
      + (abschnitte ? ", " + abschnitte + (abschnitte === 1 ? " Abschnitt" : " Abschnitte") : ""));
  } else {
    console.log((stapel ? "! " : "✗ ") + datei + (stapel ? ": liest sich, aber:" : ": wird nicht eingelesen"));
    ausgang = !stapel || ausgang === 1 ? 1 : 2;
  }
  for (const f of fehler) console.log("  Fehler: " + f);
  for (const w of warnungen) console.log("  Warnung: " + w);
  for (const h of hinweise) console.log("  Hinweis: " + h);
}
process.exit(ausgang);
