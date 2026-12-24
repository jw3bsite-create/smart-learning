/*
 * Stapeldatei prüfen (core/stapelpruefung.js): Was die App annimmt, aber
 * kaputt zeigt — vor allem verschluckte Backslashes in KaTeX-Formeln.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import katex from "katex";
import { stapelPruefen } from "../src/core/stapelpruefung.js";

const datei = (karten, kopf = {}) => JSON.stringify({ format: "anchor-stapel", fassung: 1, titel: "T", karten, ...kopf });

test("eine gute Datei hat weder Fehler noch Warnungen", () => {
  const r = stapelPruefen(datei([
    { vorderseite: "Ableitung von $x^n$", rueckseite: "$n \\cdot x^{n-1}$", abschnitt: "Regeln" },
    { art: "mehrschritt", vorderseite: "Leite $(2x+1)^3$ ab.",
      schritte: [{ frage: "Äußere", antwort: "$3(2x+1)^2$" }, "$6(2x+1)^2$"] },
    { art: "cloze", vorderseite: "Die {{Kettenregel}} gilt für $\\frac{a}{b}$." },
    { art: "aufgabe", operator: "erläutere", minuten: 8, vorderseite: "Erläutere …",
      rueckseite: "• (2) äußere mal innere\n• (1) Beispiel" },
    { vorderseite: "Preis", rueckseite: "5 \\$ pro Stück" },
  ]), { katex });
  assert.deepEqual(r.fehler, []);
  assert.deepEqual(r.warnungen, []);
  assert.equal(r.stapel.karten.length, 5);
});

test("$$ wird nicht angemahnt, ein offenes $$ schon, auch über eine Lücke hinweg", () => {
  const gut = stapelPruefen(datei([{ vorderseite: "Formel\n$$\n\\frac{a}{b}\n$$", rueckseite: "$$x$$ und $y$" },
    { art: "cloze", vorderseite: "Es gilt {{$$E = mc^2$$}}." },
    { vorderseite: "Preisstufe", rueckseite: "\\$\\$ heißt teuer" }]), { katex });
  assert.deepEqual(gut.warnungen, []);
  const schlecht = stapelPruefen(datei([{ vorderseite: "a $$x$", rueckseite: "$$ fehlt" },
    { art: "cloze", vorderseite: "$$E = {{mc^2}}$$" }, { vorderseite: "c", rueckseite: "$$a \neq b$$" }]), { katex });
  assert.equal(schlecht.warnungen.length, 4, schlecht.warnungen.join("\n"));
});

test("ein einfacher Backslash vor f, t, b, r wird zum Steuerzeichen und gemeldet", () => {
  // So steht es in einer Datei, die ein Sprachmodell mit einfachem Backslash schrieb:
  const roh = '{"karten":[{"vorderseite":"$\\frac{1}{2}$","rueckseite":"$\\theta$"},'
    + '{"vorderseite":"$\\beta$","rueckseite":"$\\rho$"}]}';
  const r = stapelPruefen(roh);
  assert.ok(r.stapel, "die App nähme die Datei an");
  assert.equal(r.warnungen.length, 4);
  assert.match(r.warnungen[0], /Karte 1 \(vorderseite\).*\\frac/);
  assert.match(r.warnungen[1], /\\theta/);
  assert.match(r.warnungen[2], /\\beta/);
  assert.match(r.warnungen[3], /\\rho/);
});

test("\\n in einer Formel (\\nu, \\neq) wird erkannt, ein Absatz im Text nicht", () => {
  const r = stapelPruefen('{"karten":[{"vorderseite":"$a \\neq b$","rueckseite":"Zeile 1\\nZeile 2"}]}');
  assert.equal(r.warnungen.length, 1);
  assert.match(r.warnungen[0], /vorderseite.*Zeilenumbruch in einer Formel/);
});

test("\\vec und \\cdot sind in JSON gar nicht erlaubt", () => {
  assert.equal(stapelPruefen('{"karten":[{"vorderseite":"$\\vec{v}$","rueckseite":"x"}]}').stapel, null);
});

test("ein unbekannter Backslash macht das JSON ungültig — mit Zeile und Stelle", () => {
  const r = stapelPruefen('{"karten":[\n{"vorderseite":"$a \\cdot b$","rueckseite":"x"}]}');
  assert.equal(r.stapel, null);
  assert.match(r.fehler.at(-1), /^Zeile 2: „\\cdot/);
});

test("Formeln, die KaTeX nicht setzt, und einzelne Dollarzeichen", () => {
  const r = stapelPruefen(datei([
    { vorderseite: "a", rueckseite: "$\\sqrt{x$" },
    { vorderseite: "b", rueckseite: "kostet 5 $" },
  ]), { katex });
  assert.equal(r.warnungen.length, 2);
  assert.match(r.warnungen[0], /Karte 1 \(rueckseite\).*nicht setzen/);
  assert.match(r.warnungen[1], /Karte 2 .*einzelnes \$/);
  // ohne KaTeX wird nur das Dollarzeichen bemerkt
  assert.equal(stapelPruefen(datei([{ vorderseite: "a", rueckseite: "$\\sqrt{x$" }])).warnungen.length, 0);
});

test("Aufgabe ohne Kernpunkte, ohne Punkte, ohne Operator; Rechenweg mit einem Schritt; Dubletten", () => {
  const r = stapelPruefen(datei([
    { art: "aufgabe", vorderseite: "Nenne A.", rueckseite: "irgendwas" },
    { art: "aufgabe", operator: "nenne", vorderseite: "Nenne B.", rueckseite: "• a\n• b" },
    { art: "mehrschritt", vorderseite: "Weg", schritte: ["nur einer"] },
    { vorderseite: "  nenne a. ", rueckseite: "x" },
  ]));
  const w = r.warnungen.join("\n");
  assert.match(w, /Karte 1: Erwartungshorizont ohne Zeilen/);
  assert.match(w, /Karte 1: Aufgabe ohne Operator/);
  assert.match(w, /Karte 2: Erwartungshorizont ohne Punkte/);
  assert.match(w, /Karte 3: Rechenweg mit nur einem Schritt/);
  assert.match(w, /Karte 4 hat dieselbe Vorderseite wie Karte 1/);
});

test("eine Lücke mitten in einer Formel wird gemeldet, eine Formel als ganze Lücke nicht", () => {
  const r = stapelPruefen(datei([
    { art: "cloze", vorderseite: "Energie: $E = {{mc^2}}$" },
    { art: "cloze", vorderseite: "Für $m$ gilt {{$E = mc^2$}}, kostet {{5 \\$}}." },
  ]), { katex });
  assert.equal(r.warnungen.length, 1);
  assert.match(r.warnungen[0], /^Karte 1: eine Lücke steht mitten in einer Formel/);
});

test("Tabellen gehen durch dieselbe Prüfung", () => {
  const r = stapelPruefen("Thema;Frage;Antwort\nBrüche;Was ist $\\frac{1}{2}$?;$0{,}5$\n", { katex, dateiname: "brueche.csv" });
  assert.deepEqual(r.warnungen, []);
  assert.equal(r.stapel.titel, "brueche");
  assert.equal(r.stapel.karten[0].abschnitt, "Brüche");
});

/* Der Skill bringt einen eigenen Prüfer in Python mit, für Chats ohne das
   Repository. Er muss dieselben Meldungen geben wie der Kern (ohne KaTeX). */
test("der Python-Prüfer des Skills sagt dasselbe wie der Kern", async (t) => {
  const { spawnSync } = await import("node:child_process");
  const fs = await import("node:fs");
  const os = await import("node:os");
  const path = await import("node:path");
  const python = ["python3", "python"].find((p) => spawnSync(p, ["--version"]).status === 0);
  if (!python) { t.skip("kein Python da"); return; }
  const ordner = fs.mkdtempSync(path.join(os.tmpdir(), "stapel-"));
  const faelle = {
    "gut.json": datei([
      { vorderseite: "a $x^2$", rueckseite: "b", abschnitt: "A", hinweis: "h" },
      { art: "mehrschritt", vorderseite: "W", schritte: [{ frage: "1", antwort: "$1$" }, "2", { frage: "leer" }] },
      { art: "cloze", vorderseite: "Die {{Lücke}} und {{$x^2$}}." },
      { art: "aufgabe", operator: "nenne", minuten: 5, vorderseite: "Nenne", rueckseite: "• (2) x\n• (1) y" },
    ]),
    "warnungen.json": '{"karten":[{"vorderseite":"$\\frac{1}{2}$","rueckseite":"$\\theta$"},'
      + '{"vorderseite":"$a \\neq b$","rueckseite":"5 $"},'
      + '{"art":"aufgabe","vorderseite":"Nenne","rueckseite":"• a"},'
      + '{"art":"mehrschritt","vorderseite":"$\\frac{1}{2}$","schritte":["x"]},'
      + '{"art":"cloze","vorderseite":"$E = {{mc^2}}$"}]}',
    "fehler.json": datei([{ vorderseite: "ohne" }, { art: "cloze", vorderseite: "x" },
      { art: "bild", vorderseite: "x" }, { art: "quatsch", vorderseite: "x", rueckseite: "y" }]),
    "backslash.json": '{"karten":[\n{"vorderseite":"$a \\cdot b$","rueckseite":"x"}]}',
    "format.json": JSON.stringify({ format: "anki", karten: [{}] }),
    "leer.json": JSON.stringify({ format: "anchor-stapel", fassung: 1, karten: [] }),
    "neu.json": JSON.stringify({ format: "anchor-stapel", fassung: 2, karten: [{}] }),
    "tabelle.csv": "Thema;Frage;Antwort\nA;eins;1\n;zwei;\n;{{drei}};\n",
    "luecke-ohne-art.json": JSON.stringify({ karten: [{ vorderseite: "Die {{Lücke}} $E = {{mc^2}}$" },
      { vorderseite: "Ohne {{Art}}", rueckseite: "Art" }] }),
    "luecke-tabelle.csv": "Frage;Antwort\nDie {{Lücke}} $a{{b}}$;Lücke\n",
    "ohnekopf.csv": "A\tx\ty\n\tz\tw\n",
    "abgesetzt.json": datei([{ vorderseite: "F\n$$\nx\n$$", rueckseite: "$$x$$ und $y$" },
      { vorderseite: "a $$x$", rueckseite: "$$ fehlt" }, { art: "cloze", vorderseite: "$$E = {{mc^2}}$$" }]),
    "nu.json": '{"karten":[{"vorderseite":"$$a \\neq b$$","rueckseite":"x"}]}',
  };
  for (const [name, inhalt] of Object.entries(faelle)) fs.writeFileSync(path.join(ordner, name), inhalt);
  const skript = new URL("../.claude/skills/anchor-stapel/scripts/pruefen.py", import.meta.url);
  const { fileURLToPath } = await import("node:url");
  const lauf = spawnSync(python, [fileURLToPath(skript), "--json",
    ...Object.keys(faelle).map((n) => path.join(ordner, n))], { encoding: "utf8" });
  assert.equal(lauf.status, 0, lauf.stderr);
  const py = JSON.parse(lauf.stdout);
  for (const [name, inhalt] of Object.entries(faelle)) {
    const js = stapelPruefen(inhalt, { dateiname: name });
    assert.deepEqual(py[name], { gelesen: Boolean(js.stapel), fehler: js.fehler,
      warnungen: js.warnungen, hinweise: js.hinweise }, name);
  }
  fs.rmSync(ordner, { recursive: true, force: true });
});

/* Was der Skill als Beispiel zeigt, muss die App ohne Warnung lesen. */
test("jedes JSON-Beispiel im Skill ist eine gute Stapeldatei", async () => {
  const fs = await import("node:fs");
  let zahl = 0;
  for (const datei of ["SKILL.md", "references/beispiele.md"]) {
    const text = fs.readFileSync(new URL("../.claude/skills/anchor-stapel/" + datei, import.meta.url), "utf8");
    for (const [, block] of text.matchAll(/```json\n([\s\S]*?)```/g)) {
      const inhalt = block.includes('"format"') ? block
        : '{"format":"anchor-stapel","fassung":1,"karten":[' + block + "]}";
      const r = stapelPruefen(inhalt, { katex });
      assert.deepEqual([r.fehler, r.warnungen], [[], []], datei + ":\n" + block);
      zahl += 1;
    }
  }
  assert.ok(zahl >= 10, "Beispiele gefunden: " + zahl);
});
