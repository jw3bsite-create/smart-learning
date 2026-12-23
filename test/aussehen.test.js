import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  AKZENTE, GRUENDE, SCHRIFTFARBEN, SCHRIFTSTUFEN, STANDARD_AUSSEHEN, aussehenAus, farbenFuer, fachToene, istHell, istStandard,
} from "../src/core/aussehen.js";
import { kontrast } from "../src/core/farben.js";
import { SCHRIFTEN, SCHRIFT_GRUPPEN, schriftenZurWahl, familienVon, stapelVorhanden } from "../src/core/schriften.js";

/* Jede Wahl, auch mit ganz aufgezogenen Reglern, muss lesbar bleiben. */
test("jede Farbwahl ergibt mindestens 4,5 : 1", () => {
  let schlechtestes = 99;
  for (const hell of [false, true]) for (const grundfarbe of Object.keys(GRUENDE)) for (const akzentfarbe of Object.keys(AKZENTE))
    for (const schriftfarbe of Object.keys(SCHRIFTFARBEN)) for (const grundRegler of [-10, 0, 10]) for (const akzentRegler of [-10, 0, 10]) {
      const f = farbenFuer({ ...STANDARD_AUSSEHEN, grundfarbe, akzentfarbe, schriftfarbe, grundRegler, akzentRegler }, hell);
      const paare = [[f.text, f.grund], [f.text, f.flaeche], [f.text, f.leiste], [f.text, f.gewaehlt], [f.neben, f.grund], [f.neben, f.flaeche],
        [f.neben, f.leiste], [f.akzentText, f.grund], [f.akzentText, f.flaeche], [f.akzentText, f.leiste], [f.akzentText, f.gewaehlt], [f.aufAkzent, f.akzent],
        [f.rot, f.grund], [f.rot, f.flaeche], [f.rot, f.leiste], [f.aufRot, f.rot], [f.grund, f.text]];
      for (const [a, b] of paare) {
        const k = kontrast(a, b);
        schlechtestes = Math.min(schlechtestes, k);
        assert.ok(k >= 4.5, `${k.toFixed(2)} bei ${grundfarbe}/${akzentfarbe}/${schriftfarbe}/${grundRegler}/${akzentRegler}/${hell ? "hell" : "dunkel"}: ${a} auf ${b}`);
      }
    }
  assert.ok(schlechtestes < 99);
});

test("jede Fachfarbe trägt Schrift", () => {
  const gruende = Object.values(GRUENDE).map((g) => g.werte[0]);
  for (let h = 0; h < 360; h += 15) for (const c of [[0.95, 0.5], [0.4, 0.5], [0.05, 0.5], [0.9, 0.2], [0.9, 0.85]]) {
    const [s, l] = c; const k = (n) => (n + h / 30) % 12; const a = s * Math.min(l, 1 - l);
    const x = (n) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)))).toString(16).padStart(2, "0");
    const t = fachToene("#" + x(0) + x(8) + x(4));
    assert.ok(kontrast("#ffffff", t.flaeche) >= 7, "Weiß auf " + t.flaeche);
    assert.ok(kontrast(t.hell, t.flaeche) >= 4.5, t.hell + " auf " + t.flaeche);
    for (const g of gruende) assert.ok(kontrast(t.hell, g) >= 4.5, t.hell + " auf " + g);
    assert.ok(kontrast(t.dunkel, farbenFuer(STANDARD_AUSSEHEN, true).grund) >= 4.5, t.dunkel + " auf Hell");
  }
  assert.deepEqual(fachToene("#5b8bff"), { flaeche: "#12304f", hell: "#9cc4ff", dunkel: "#1b4d8c" }, "Mathe wie in der Vorlage");
  assert.deepEqual(fachToene("kaputt"), fachToene("#8b97a8"), "Unsinn wird Grau");
});

test("Tiefsee ist der Anfang, alte Einstellungen stören nicht", () => {
  assert.ok(istStandard({}));
  assert.ok(istStandard({ design: "hell", akzent: "#064237", schriftgroesse: 20 }), "das frühere Aussehen wirkt nicht mehr");
  assert.equal(farbenFuer(aussehenAus({})).grund, "#08222a");
  assert.equal(aussehenAus({ schriftstufe: "riesig" }).schriftstufe, "normal");
  assert.ok(istHell(aussehenAus({ helligkeit: "auto" }), false));
  assert.ok(!istHell(aussehenAus({ helligkeit: "auto" }), true));
  assert.ok(SCHRIFTSTUFEN.gross.fragen > SCHRIFTSTUFEN.klein.fragen);
});

/* Diese Schlüssel stehen in gespeicherten Einstellungen und Sicherungen. */
test("alte Schriftschlüssel wirken weiter, stehen aber nicht zur Wahl", () => {
  const zurWahl = Object.values(schriftenZurWahl()).flat().map((s) => s.schluessel);
  for (const alt of ["serifen", "humanistisch", "schmal", "schreibmaschine", "buch"]) {
    assert.ok(SCHRIFTEN[alt]?.alt, alt);
    assert.ok(!zurWahl.includes(alt), alt);
  }
});

/* Ohne Gattung am Ende stünde die Seite auf einem fremden Gerät in Times. */
test("jede Schrift endet auf eine Gattung und hat Namen und Gruppe", () => {
  for (const [k, s] of Object.entries(SCHRIFTEN)) {
    assert.match(s.stapel, /(serif|sans-serif|monospace|system-ui|cursive)$/, k);
    if (!s.alt) { assert.ok(s.name.length > 1, k); assert.ok(SCHRIFT_GRUPPEN[s.gruppe], k); }
  }
  assert.deepEqual(familienVon('system-ui, "Segoe UI", sans-serif'), ["Segoe UI"]);
  assert.equal(stapelVorhanden("Georgia, serif"), true, "ohne Browser gilt jede als vorhanden");
});

/* Safari am iPhone zoomt bei jedem Feld unter 16 Punkten die Seite heran. */
test("Felder und Lesetext nie unter 16 Punkten", () => {
  const css = ["grund", "bausteine", "mehr"].map((n) => readFileSync(new URL("../src/ui/stil/" + n + ".css", import.meta.url), "utf8")).join("\n");
  assert.match(css, /--s16: max\(16px/);
  assert.match(css, /\.feld \{[^}]*font-size: var\(--s18\)/);
  for (const [, zahl] of css.matchAll(/font-size:\s*(\d+(?:\.\d+)?)px/g)) assert.ok(Number(zahl) >= 13, zahl + "px");
});
