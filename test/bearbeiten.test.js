import test from "node:test";
import assert from "node:assert/strict";
import { echteAenderung, markenLage, pfeilZiel, verrueckt, kernpunktDazu, feldTexte } from "../src/core/bearbeiten.js";

test("Gespeichert wird nur, was sich geändert hat", () => {
  const karte = { term: "a", definition: "b", schritte: [{ antwort: "x" }] };
  assert.equal(echteAenderung(karte, { term: "a", hint: "", pflicht: "" }), null);
  assert.equal(echteAenderung(karte, { schritte: [{ antwort: "x" }] }), null);
  assert.deepEqual(echteAenderung(karte, { term: "a", definition: "c" }), { definition: "c" });
  assert.deepEqual(echteAenderung({ ...karte, hint: "alt" }, { hint: "" }), { hint: "" });
  assert.equal(echteAenderung(karte, { termImage: null }), null);
});

test("Pfeiltasten verlassen das Feld erst, wenn dort nichts mehr zu bewegen ist", () => {
  const lage = (value, von, bis = von) => markenLage({ value, selectionStart: von, selectionEnd: bis });
  assert.equal(pfeilZiel("ArrowRight", "vorn", lage("abc", 1)), null);
  assert.deepEqual(pfeilZiel("ArrowRight", "vorn", lage("abc", 3)), { schritt: 0, seite: "hinten", stelle: "anfang" });
  assert.deepEqual(pfeilZiel("ArrowRight", "hinten", lage("abc", 3)), { schritt: 1, seite: "vorn", stelle: "anfang" });
  assert.deepEqual(pfeilZiel("ArrowLeft", "hinten", lage("abc", 0)), { schritt: 0, seite: "vorn", stelle: "ende" });
  assert.equal(pfeilZiel("ArrowLeft", "hinten", lage("abc", 0, 2)), null, "eine Markierung wird erst aufgelöst");
  assert.equal(pfeilZiel("ArrowDown", "vorn", lage("a\nb", 0)), null);
  assert.deepEqual(pfeilZiel("ArrowDown", "vorn", lage("a\nb", 2)), { schritt: 1, seite: "vorn", stelle: "anfang" });
  assert.deepEqual(pfeilZiel("ArrowUp", "hinten", lage("a\nb", 1)), { schritt: -1, seite: "hinten", stelle: "ende" });
});

test("Eine Karte rückt um eine Stelle, auch über eine Überschrift", () => {
  const folge = ["k1", "abschnitt:a", "k2"];
  assert.deepEqual(verrueckt(folge, "k2", -1), ["k1", "k2", "abschnitt:a"]);
  assert.equal(verrueckt(folge, "k1", -1), null);
  assert.equal(verrueckt(folge, "k2", 1), null);
  assert.equal(verrueckt(folge, "fehlt", 1), null);
  assert.deepEqual(folge, ["k1", "abschnitt:a", "k2"], "die alte Folge bleibt");
});

test("Kernpunkt und Feldtexte", () => {
  assert.equal(kernpunktDazu(""), "• ");
  assert.equal(kernpunktDazu("Eins\n\n"), "Eins\n• ");
  assert.equal(feldTexte({}).vorn, "Frage");
  assert.match(feldTexte({ art: "cloze" }).vorn, /\{\{/);
});

test("Ein geteiltes Bild verschwindet erst mit der letzten Karte, die es zeigt", async () => {
  await import("fake-indexeddb/auto");
  const db = await import("../src/core/db.js");
  const { bildWegWennFrei } = await import("../src/core/media.js");
  const karte = (id, termImage) => ({ id, setId: "s", term: "a", definition: "b", termImage, updatedAt: 1, deleted: false });
  await db.put("media", { id: "b1", blob: new Blob(["x"]), updatedAt: 1 });
  await db.put("cards", karte("k1", null));
  await db.put("cards", karte("k2", "b1"));
  await bildWegWennFrei("b1");
  assert.ok(await db.get("media", "b1"), "die andere Karte braucht es noch");
  await db.put("cards", karte("k2", null));
  await bildWegWennFrei("b1");
  assert.equal(await db.get("media", "b1") ?? null, null);
});
