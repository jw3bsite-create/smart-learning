# Stufen zählen (Skript, 15.12.2026)

Zählt in `src/ui/stil.css` die Einzelwerte für Schrift, Rundung, Abstand,
Schatten und Bewegung, getrennt nach Stufen (`var(--…)`) und festen Werten.
Gebraucht beim Aufräumen der Gestaltung (DESIGN.md), vorher und nachher.

    node einzel.mjs src/ui/stil.css [--liste]

Vorher (Tag `sicherung-2026-12-15-vor-design-aufraeumen`):

    git show sicherung-2026-12-15-vor-design-aufraeumen:src/ui/stil.css > alt.css
    node einzel.mjs alt.css

```js
// Einzelwerte zählen: jede Längen-/Zeitangabe oder Variable für sich
import { readFileSync } from "node:fs";
const [datei, ...opt] = process.argv.slice(2);
const css = readFileSync(datei, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const decls = [...css.matchAll(/([a-z-]+)\s*:\s*([^;{}]+);/g)].map((m) => [m[1], m[2].trim()]);
const gruppen = { Schrift: (p) => p === "font-size", Rundung: (p) => /^border(-[a-z]+)*-radius$/.test(p),
  Abstand: (p) => /^(padding|margin|gap|row-gap|column-gap)(-|$)/.test(p), Schatten: (p) => p === "box-shadow",
  Bewegung: (p) => /^(transition|animation)(-duration)?$/.test(p) };
for (const [g, f] of Object.entries(gruppen)) {
  const werte = new Map();
  for (const [p, v] of decls) if (f(p)) {
    const ohneEnv = v.replace(/env\([^)]*\)/g, "");
    const toks = g === "Schatten" ? [v] : ohneEnv.match(/var\(--[a-z0-9-]+\)|-?\d*\.?\d+(px|em|rem|%|ms|s)\b/g) || [];
    for (const t of toks) { if (/^-?0(px|s|ms)?$/.test(t)) continue; werte.set(t, (werte.get(t) || 0) + 1); }
  }
  const feste = [...werte].filter(([t]) => !t.startsWith("var("));
  console.log(`${g}: ${werte.size} Einzelwerte (davon ${feste.length} fest: ${feste.map(([t, k]) => t + "×" + k).join(" ")})`);
  if (opt.includes("--liste")) console.log("   " + [...werte].filter(([t]) => t.startsWith("var(")).map(([t, k]) => t + "×" + k).join(" "));
}
```
