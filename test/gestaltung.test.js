/*
 * Gestaltung: die Schriftliste und ihre Zusicherungen.
 *
 * Der stille Fehler, den es hier zu verhindern gilt: Ein umbenannter oder
 * entfernter Schlüssel steckt noch in gespeicherten Einstellungen. Die App
 * stünde dann plötzlich in einer anderen Schrift da — ohne Fehlermeldung.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  SCHRIFTEN, SCHRIFT_GRUPPEN, PALETTEN, STANDARD_GESTALTUNG, DICHTEN, BREITEN,
  schriftenZurWahl, familienVon, stapelVorhanden, ersteFamilie, GATTUNGEN,
  istHell, werteZumAnlegen, istAktiv, kontrast, lesbareFarbe, GRUENDE, mischen,
} from "../src/core/gestaltung.js";

test("die alten Schlüssel wirken weiter, stehen aber nicht zur Wahl", () => {
  for (const alt of ["serifen", "humanistisch", "schmal", "schreibmaschine", "buch"]) {
    assert.ok(SCHRIFTEN[alt], alt + " fehlt, gespeicherte Einstellungen zeigen ins Leere");
    assert.equal(SCHRIFTEN[alt].alt, true);
  }
  const zurWahl = Object.values(schriftenZurWahl()).flat().map((s) => s.schluessel);
  for (const alt of ["serifen", "humanistisch", "schmal", "buch"])
    assert.ok(!zurWahl.includes(alt), alt + " sollte nicht mehr angeboten werden");
});

test("jede Schrift zur Wahl trägt ihren wirklichen Namen und eine Gruppe", () => {
  for (const [schluessel, s] of Object.entries(SCHRIFTEN)) {
    if (s.alt) continue;
    assert.ok(s.name && s.name.length > 1, schluessel);
    assert.ok(SCHRIFT_GRUPPEN[s.gruppe], schluessel + ": Gruppe " + s.gruppe + " gibt es nicht");
    // Der Name soll der Schrift entsprechen, nicht einer Stilbeschreibung.
    if (!s.name.startsWith("System"))
      assert.equal(ersteFamilie(s.stapel), s.name, schluessel);
  }
});

/* Ohne Gattung am Ende steht die Seite auf einem fremden Gerät in der
   Standardschrift des Browsers — meist Times, und das ungewollt. */
test("jeder Stapel endet mit einer Gattung", () => {
  for (const [schluessel, s] of Object.entries(SCHRIFTEN)) {
    const letzte = s.stapel.split(",").pop().trim().toLowerCase();
    assert.ok(GATTUNGEN.has(letzte), schluessel + " endet auf " + letzte);
  }
});

test("die fertigen Zusammenstellungen zeigen auf vorhandene Werte", () => {
  for (const p of PALETTEN) {
    assert.ok(SCHRIFTEN[p.werte.schriftOberflaeche], p.name);
    assert.ok(SCHRIFTEN[p.werte.schriftKarten], p.name);
    assert.ok(DICHTEN[p.werte.dichte], p.name);
    assert.match(p.werte.akzent, /^#[0-9a-f]{6}$/i, p.name);
  }
  assert.ok(SCHRIFTEN[STANDARD_GESTALTUNG.schriftOberflaeche]);
  assert.ok(SCHRIFTEN[STANDARD_GESTALTUNG.schriftKarten]);
  assert.ok(BREITEN[STANDARD_GESTALTUNG.breite]);
});

test("Gattungsnamen zählen nicht als Schrift", () => {
  assert.deepEqual(familienVon('system-ui, -apple-system, "Segoe UI", sans-serif'),
    ["Segoe UI"]);
  assert.deepEqual(familienVon("ui-monospace, monospace"), []);
  assert.deepEqual(familienVon('Georgia, "Times New Roman", serif'),
    ["Georgia", "Times New Roman"]);
});

/* Ohne Fenster kann nichts gemessen werden; dann wird angeboten statt gewarnt. */
test("ohne Browser gilt jede Schrift als vorhanden", () => {
  assert.equal(typeof document, "undefined");
  assert.equal(stapelVorhanden('Georgia, "Times New Roman", serif'), true);
  assert.equal(stapelVorhanden("ui-monospace, monospace"), true);
});

test("die Schrift auf gefüllten Knöpfen richtet sich nach der Helligkeit", () => {
  assert.equal(istHell("#e8b84b"), true);      // Gelb braucht dunkle Schrift
  assert.equal(istHell("#5b8bff"), false);
});

test("ein Design wählen nimmt die eigene Grundfarbe weg", () => {
  assert.deepEqual(werteZumAnlegen({ design: "tief" }), { design: "tief", grundton: null });
  assert.deepEqual(werteZumAnlegen({ design: "dunkel", grundton: "#1c1626" }),
    { design: "dunkel", grundton: "#1c1626" });          // gespeichertes Bild mit eigener Farbe
  assert.deepEqual(werteZumAnlegen({ akzent: "#fff000" }), { akzent: "#fff000" });
  assert.equal(istAktiv({ design: "tief" }, { design: "tief", grundton: "#1c1626" }), false);
  assert.equal(istAktiv({ design: "tief" }, { design: "tief", grundton: null }), true);
});

test("Erscheinungsbilder als Datei: hin und zurück, Fremdes fällt weg (1.12.2026)", async () => {
  const { bilderAlsDatei, bilderAusDatei } = await import("../src/core/gestaltung.js");
  const eigene = [{ id: "eb_1", name: "Abends", werte: { design: "dunkel", akzent: "#ff0000", boese: "x" } }];
  const r = bilderAusDatei(bilderAlsDatei(eigene), 1000);
  assert.equal(r.fehler, null);
  assert.equal(r.bilder[0].name, "Abends");
  assert.deepEqual(r.bilder[0].werte, { design: "dunkel", akzent: "#ff0000" });
  assert.ok(bilderAusDatei("{kaputt").fehler);
  assert.ok(bilderAusDatei(JSON.stringify({ format: "anderes", bilder: [] })).fehler);
});

/* Der Akzent als Schrift (8.12.2026): „Anchor grün“ hatte #064237 auf
   Nachtblau, 1,6 : 1 — „Gut“, „Start“, „Fortsetzen“ waren kaum zu lesen. */
test("Kontrast nach WCAG: Schwarz auf Weiß 21, gleiche Farben 1", () => {
  assert.equal(Math.round(kontrast("#000000", "#ffffff")), 21);
  assert.equal(kontrast("#336699", "#336699"), 1);
  assert.equal(kontrast("kein", "#ffffff"), null);
});

test("lesbare Farbe: jedes vorgegebene Erscheinungsbild erreicht 4,5 : 1 für Schrift und 3 : 1 für Ränder", () => {
  for (const p of PALETTEN) {
    const w = p.werte;
    const design = w.design === "system" ? "dunkel" : w.design;
    const gruende = w.grundton ? [w.grundton, mischen(w.grundton, istHell(w.grundton) ? 0.55 : 0.06)] : GRUENDE[design];
    const text = lesbareFarbe(w.akzent, gruende);
    const rand = lesbareFarbe(w.akzent, gruende, 3);
    for (const g of gruende) {
      assert.ok(kontrast(text, g) >= 4.5, p.name + ": Schrift " + text + " auf " + g);
      assert.ok(kontrast(rand, g) >= 3, p.name + ": Rand " + rand + " auf " + g);
    }
  }
});

test("lesbare Farbe: ein lesbarer Akzent bleibt unverändert, ein dunkler wird heller und behält den Ton", () => {
  assert.equal(lesbareFarbe("#5b8bff", GRUENDE.dunkel), "#5b8bff");
  const gruen = lesbareFarbe("#064237", ["#0e1725"]);
  assert.notEqual(gruen, "#064237");
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(gruen.slice(i, i + 2), 16));
  assert.ok(g > r && g > b, "bleibt grün: " + gruen);
  // Auf hellem Grund wird ein heller Akzent dunkler.
  const gelb = lesbareFarbe("#e8b84b", GRUENDE.hell);
  assert.ok(kontrast(gelb, GRUENDE.hell[0]) >= 4.5);
  assert.ok(istHell("#e8b84b") && !istHell(gelb));
});
