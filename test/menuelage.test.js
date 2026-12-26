/* Kleine Menüs stehen immer ganz im Bild (core/menuelage.js). */
import test from "node:test";
import assert from "node:assert/strict";
import { menueLage } from "../src/core/menuelage.js";

const fenster = { width: 1000, height: 700 }, menue = { width: 260, height: 270 };
const taste = (top, left = 600) => ({ top, bottom: top + 44, left, right: left + 44 });

test("Das Menü klappt nach unten auf, solange dort Platz ist, sonst nach oben", () => {
  assert.deepEqual(menueLage({ anker: taste(100), menue, fenster }), { left: 384, top: 150 });
  assert.deepEqual(menueLage({ anker: taste(600), menue, fenster }), { left: 384, top: 324 });
});

test("Passt es weder darüber noch darunter, rückt es ganz ins Bild", () => {
  const hoch = { width: 260, height: 520 };
  assert.equal(menueLage({ anker: taste(300), menue: hoch, fenster }).top, 172);
  assert.equal(menueLage({ anker: taste(300), menue: { width: 260, height: 684 }, fenster }).top, 8);
});

test("Seitlich bleibt es im Bild, auch an der Maus in der Ecke", () => {
  assert.equal(menueLage({ anker: taste(100, 20), menue, fenster }).left, 8);
  assert.equal(menueLage({ anker: taste(100, 900), menue, fenster, rechts: false }).left, 732);
  const maus = { top: 695, bottom: 695, left: 995, right: 995 };
  assert.deepEqual(menueLage({ anker: maus, menue, fenster, rechts: false }), { left: 732, top: 419 });
});
