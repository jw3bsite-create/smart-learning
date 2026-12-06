/* Lücken setzen im Editor (lueckeSetzen in core/model.js). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { lueckeSetzen, clozeAnzahl } from "../src/core/model.js";

test("Lücke: Markierung wird eingefasst, Leerraum am Rand bleibt draußen", () => {
  const t = "Das Ohmsche Gesetz lautet U = R · I";
  const r = lueckeSetzen(t, 4, 19);   // „Ohmsche Gesetz “ samt Leerzeichen
  assert.equal(r.text, "Das {{Ohmsche Gesetz}} lautet U = R · I");
  assert.equal(r.text.slice(r.von, r.bis), "Ohmsche Gesetz");
  assert.equal(clozeAnzahl(r.text), 1);
});

test("Lücke: ohne Markierung ein leeres Paar, Zeiger darin", () => {
  const r = lueckeSetzen("H2O → ", 7, 7);
  assert.equal(r.text, "H2O → {{}}");
  assert.equal(r.von, 8);   // hinter das Ende gesetzt: ans Ende geklemmt
  assert.equal(r.bis, 8);
});

test("Lücke: in einer Lücke noch einmal tippen löst sie auf", () => {
  const t = "2 {{H2}} + O2";
  const r = lueckeSetzen(t, 4, 6);
  assert.equal(r.text, "2 H2 + O2");
  assert.equal(r.text.slice(r.von, r.bis), "H2");
  assert.equal(lueckeSetzen(t, 5, 5).text, "2 H2 + O2");
});

test("Lücke: rückwärts markiert und mehrere Lücken", () => {
  let r = lueckeSetzen("a b c", 5, 4);
  assert.equal(r.text, "a b {{c}}");
  r = lueckeSetzen(r.text, 0, 1);
  assert.equal(r.text, "{{a}} b {{c}}");
  assert.equal(clozeAnzahl(r.text), 2);
});
