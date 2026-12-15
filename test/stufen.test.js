/*
 * Die Stufen der Gestaltung (DESIGN.md, 15.12.2026).
 *
 * Wer eine neue Regel schreibt, nimmt eine Stufe. Diese Prüfung meldet feste
 * Schriftgrößen, Schatten und Dauern im Stilblatt und feste Zahlen in
 * `style={{ }}` — sonst wüchse die Zahl der Einzelwerte wieder still an, und
 * Schriftgröße, Dichte und „Ruhig“ wirkten nur noch zum Teil.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const css = readFileSync(new URL("../src/ui/stil.css", import.meta.url), "utf8")
  .replace(/\/\*[\s\S]*?\*\//g, "");
const angaben = [...css.matchAll(/([a-z-]+)\s*:\s*([^;{}]+);/g)].map((m) => [m[1], m[2].trim()]);

test("Schriftgrößen im Stilblatt nehmen eine Stufe", () => {
  const erlaubt = /^(var\(--s-(\d|zahl)\)|min\(var\(--s-\d\), \d+px\)|max\(16px, var\(--(s-\d|schriftgroesse)\)\)|var\(--schriftgroesse\)|[\d.]+em|inherit)$/;
  const fremd = angaben.filter(([p, w]) => p === "font-size" && !erlaubt.test(w));
  assert.deepEqual(fremd, []);
});

test("Schatten: zwei Ebenen, sonst nur Ringe", () => {
  const erlaubt = /^(var\(--schatten-(kachel|fenster)\)|none|(inset )?0 0 0 \d+px .+)$/;
  const fremd = angaben.filter(([p, w]) => p === "box-shadow" && !erlaubt.test(w));
  assert.deepEqual(fremd, []);
});

test("Dauern kommen aus --wechsel, außer den benannten Ausnahmen", () => {
  const fremd = angaben.filter(([p, w]) => /^(transition|animation)(-duration)?$/.test(p)
    && /\d(s|ms)\b/.test(w.replace(/var\(--[a-z0-9-]+(, 0ms)?\)/g, ""))
    && !/70ms linear|0\.001ms/.test(w));
  assert.deepEqual(fremd, []);
});

test("Die Stufen sind angelegt und rechnen aus den Einstellungen", () => {
  for (const [name, quelle] of [["--s-3", "--schriftgroesse"], ["--r-2", "--rund"],
    ["--a-4", "--dichte"], ["--dauer-2", "--wechsel"]]) {
    const zeile = new RegExp(name + ":[^;]*" + quelle);
    assert.match(css, zeile, name + " rechnet nicht aus " + quelle);
  }
  /* Auch an [data-design]: Die Vorschau unter „Aussehen“ hat eigene Werte. */
  assert.match(css, /:root, \[data-design\] \{[^}]*--s-1/);
});

test("Kein Eingabefeld unter 16 px (iPhone zoomt sonst)", () => {
  const felder = angaben.filter(([p]) => p === "font-size");
  assert.match(css, /\.feld, input, textarea, select \{ font-size: max\(16px/);
  assert.ok(felder.length > 0);
});

test("Im JSX keine festen Schriftgrößen, Rundungen oder Abstände über 2 px", () => {
  const dateien = [];
  const lauf = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, e.name);
      if (e.isDirectory()) lauf(p); else if (p.endsWith(".jsx")) dateien.push(p);
    }
  };
  lauf(new URL("../src", import.meta.url).pathname);
  const fremd = [];
  for (const d of dateien) {
    const text = readFileSync(d, "utf8");
    for (const block of text.matchAll(/style=\{\{([\s\S]*?)\}\}( \/\* Ausnahme)?/g)) {
      if (block[2]) continue;
      for (const m of block[1].matchAll(/\b(fontSize|border\w*Radius|padding\w*|margin\w*|gap|rowGap|columnGap)\s*:\s*(-?\d+(?:\.\d+)?)\b/g)) {
        const zahl = Math.abs(+m[2]);
        if (zahl === 999 && /Radius/.test(m[1])) continue;   // Pille
        if (m[1] === "fontSize" || zahl > 2) fremd.push(d.split("/src/")[1] + ": " + m[0]);
      }
    }
  }
  assert.deepEqual(fremd, []);
});
