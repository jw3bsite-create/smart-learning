/*
 * Eigene Erscheinungsbilder: speichern, erkennen, ausblenden.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  PALETTEN, STANDARD_GESTALTUNG, gestaltungAus, istAktiv, sichtbareBilder, neuesBild,
} from "../src/core/gestaltung.js";

test("gespeichert wird genau die Gestaltung, sonst nichts", () => {
  const einstellungen = { ...STANDARD_GESTALTUNG, akzent: "#ff0000", sitzungsUmfang: 30, letzteSicherung: 5 };
  const werte = gestaltungAus(einstellungen);
  assert.deepEqual(Object.keys(werte).sort(), Object.keys(STANDARD_GESTALTUNG).sort());
  assert.equal(werte.akzent, "#ff0000");
  assert.equal("sitzungsUmfang" in werte, false, "Lerneinstellungen gehören nicht dazu");
});

test("ein neues Bild trägt Namen und Werte", () => {
  const b = neuesBild("  Abends  ", { ...STANDARD_GESTALTUNG, design: "tief" }, 1000);
  assert.equal(b.name, "Abends");
  assert.equal(b.werte.design, "tief");
  assert.match(b.id, /^eb_/);
  assert.equal(neuesBild("", {}).name, "Eigenes");
});

test("das eingestellte Bild wird erkannt", () => {
  const papier = PALETTEN.find((p) => p.name === "Papier");
  assert.ok(istAktiv(papier.werte, { ...STANDARD_GESTALTUNG, ...papier.werte }));
  assert.ok(!istAktiv(papier.werte, STANDARD_GESTALTUNG));
  assert.ok(!istAktiv({}, STANDARD_GESTALTUNG), "ein leeres Bild ist nie eingestellt");
});

test("vorgegebene lassen sich ausblenden, eigene stehen dahinter", () => {
  const eigene = [{ id: "eb_1", name: "Abends", werte: { design: "tief" } }];
  const alle = sichtbareBilder(eigene, []);
  assert.equal(alle.length, PALETTEN.length + 1);
  assert.equal(alle[alle.length - 1].name, "Abends");
  assert.ok(alle[alle.length - 1].eigenes);

  const ohneNacht = sichtbareBilder(eigene, ["Nacht"]);
  assert.ok(!ohneNacht.some((b) => b.name === "Nacht"));
  assert.equal(ohneNacht.length, PALETTEN.length);
  // Die Vorgaben selbst bleiben unberührt, damit sie zurückkommen können.
  assert.ok(PALETTEN.some((p) => p.name === "Nacht"));
});

test("die Kennungen sind eindeutig", () => {
  const alle = sichtbareBilder([{ id: "eb_1", name: "A", werte: {} }, { id: "eb_2", name: "B", werte: {} }], []);
  assert.equal(new Set(alle.map((b) => b.id)).size, alle.length);
});

test("Vorgaben vom 3.12.2026: Anchor grün als Standard, dunkle vor hellen, Papier statt Heft", async () => {
  const { istHell } = await import("../src/core/gestaltung.js");
  // Seit dem 17.12.2026 steht „Tiefe“ zuerst; der erste Start bleibt „Anchor grün“.
  assert.equal(PALETTEN[0].name, "Tiefe");
  assert.equal(PALETTEN[1].name, "Anchor grün");
  assert.deepEqual(gestaltungAus(PALETTEN[1].werte), STANDARD_GESTALTUNG, "der erste Start sieht aus wie Anchor grün");
  assert.equal(STANDARD_GESTALTUNG.logoHintergrund, true, "Logo auf Grün");
  const hell = PALETTEN.map((p) => istHell(p.werte.grundton));
  assert.deepEqual(hell, [...hell].sort((a, b) => a - b), "erst dunkle, dann helle");
  assert.ok(PALETTEN.some((p) => p.name === "Papier") && !PALETTEN.some((p) => p.name === "Heft"));
  for (const p of PALETTEN) {
    assert.ok(p.beschreibung, p.name + " hat eine Beschreibung");
    assert.equal(typeof p.werte.logoHintergrund, "boolean", p.name + " legt das Logo fest");
  }
});

test("keine eigene Grundfarbe bleibt keine, auch wenn die Vorgabe eine hat", () => {
  assert.equal(gestaltungAus({ grundton: null }).grundton, null);
  assert.equal(gestaltungAus({}).grundton, STANDARD_GESTALTUNG.grundton);
});

test("eigene Bilder, die eine Vorgabe doppeln, stehen nicht zweimal da", () => {
  const papier = PALETTEN.find((p) => p.name === "Papier");
  const eigene = [
    { id: "eb_1", name: "Heft", werte: { ...papier.werte } },                 // gleiche Werte, alter Name
    { id: "eb_2", name: "Anchor grün", werte: { ...papier.werte } },          // gleicher Name
    { id: "eb_3", name: "Abends", werte: { design: "tief" } },
  ];
  const sicht = sichtbareBilder(eigene, []);
  assert.deepEqual(sicht.filter((b) => b.eigenes).map((b) => b.name), ["Abends"]);
});

test("eigene Bilder: Beschreibung und Logo beim Speichern, später umbenennen (3.12.2026)", async () => {
  const { bildAendern, logoVon, bilderAlsDatei, bilderAusDatei } = await import("../src/core/gestaltung.js");
  const b = neuesBild("Abends", { ...STANDARD_GESTALTUNG, logoHintergrund: true }, 1000,
    { beschreibung: "  ruhig  ", logo: false });
  assert.equal(b.beschreibung, "ruhig");
  assert.equal(b.werte.logoHintergrund, false, "beim Speichern umgestellt");
  assert.equal(neuesBild("X", { logoHintergrund: false }).werte.logoHintergrund, false, "sonst wie eingestellt");

  const neu = bildAendern(b, { name: " Nachts ", beschreibung: "dunkel", logo: true });
  assert.equal(neu.name, "Nachts");
  assert.equal(neu.beschreibung, "dunkel");
  assert.equal(neu.werte.logoHintergrund, true);
  assert.equal(neu.werte.akzent, b.werte.akzent, "übrige Werte bleiben");
  assert.equal(bildAendern(b, { name: "   " }).name, "Abends", "leerer Name ändert nichts");

  assert.equal(logoVon({}), STANDARD_GESTALTUNG.logoHintergrund, "ältere ohne Angabe: wie die Vorgabe");
  assert.equal(logoVon({ logoHintergrund: false }), false);

  const zurueck = bilderAusDatei(bilderAlsDatei([neu]), 2000).bilder[0];
  assert.equal(zurueck.beschreibung, "dunkel");
  assert.equal(zurueck.werte.logoHintergrund, true);
});
