/* Das Erscheinungsbild „Tiefe“ (17.12.2026): eigene Farben je Stufe, ohne
   dass ältere oder eigene Bilder sich ändern. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { PALETTEN, FARBSAETZE, kontrast, werteZumAnlegen, sichtbareBilder, STANDARD_GESTALTUNG,
  gestaltungAus } from "../src/core/gestaltung.js";

test("Tiefe steht an erster Stelle und trägt ihren Farbsatz", () => {
  assert.equal(PALETTEN[0].name, "Tiefe");
  assert.equal(PALETTEN[0].werte.farbsatz, "tiefe");
  assert.equal(PALETTEN[0].werte.schriftOberflaeche, "schibsted");
  assert.equal(PALETTEN[0].werte.schriftKarten, "literata");
  assert.equal(sichtbareBilder([], [])[0].name, "Tiefe");
  // Die Vorgabe beim ersten Öffnen bleibt „Anchor grün“.
  assert.equal(STANDARD_GESTALTUNG.akzent, "#064237");
  assert.equal(STANDARD_GESTALTUNG.farbsatz, null);
});

test("die übrigen Bilder haben keinen Farbsatz und sonst dieselben Werte", () => {
  /* Seit dem 19.12.2026 hat auch „Anchor“ einen eigenen Satz. */
  for (const p of PALETTEN.slice(1).filter((x) => x.name !== "Anchor")) assert.equal(p.werte.farbsatz, null, p.name);
  assert.equal(PALETTEN.find((p) => p.name === "Anchor").werte.farbsatz, "anker");
  const gruen = PALETTEN.find((p) => p.name === "Anchor grün").werte;
  assert.equal(gruen.akzent, "#064237");
  assert.equal(gruen.schriftKarten, "tahoma");
});

test("in jeder Stufe: Text 4,5 : 1, Haupttaste 3 : 1", () => {
  for (const [stufe, f] of Object.values(FARBSAETZE).flatMap((satz) => Object.entries(satz))) {
    for (const flaeche of [f.grund, f.flaeche, f.gehoben]) {
      assert.ok(kontrast(f.schrift, flaeche) >= 4.5, stufe + " Text auf " + flaeche);
      assert.ok(kontrast(f.neben, flaeche) >= 4.5, stufe + " Nebentext auf " + flaeche);
    }
    for (const flaeche of [f.grund, f.flaeche]) {
      assert.ok(kontrast(f.akzent, flaeche) >= 3, stufe + " Haupttaste auf " + flaeche);
      assert.ok(kontrast(f.gut, flaeche) >= 3, stufe + " gut");
      assert.ok(kontrast(f.fehler, flaeche) >= 3, stufe + " Fehler");
    }
    assert.ok(kontrast(f.aufAkzent, f.akzent) >= 4.5, stufe + " Schrift auf der Haupttaste");
    if (f.faellig) for (const flaeche of [f.grund, f.flaeche])
      assert.ok(kontrast(f.faellig, flaeche) >= 3, stufe + " fällig");
  }
});

test("ein älteres Bild nimmt den Farbsatz weg, hell oder dunkel allein nicht", () => {
  const alt = { design: "hell", akzent: "#a9743f", schriftKarten: "constantia" };   // ohne farbsatz
  assert.equal(werteZumAnlegen(alt).farbsatz, null);
  assert.equal("farbsatz" in werteZumAnlegen({ design: "tief" }), false);
  // Gespeicherte Einstellungen ohne den Schlüssel laufen wie vorher.
  assert.equal(gestaltungAus({ akzent: "#123456" }).farbsatz, null);
});
