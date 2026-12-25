/* Die Abläufe auf GitHub: Jeder Auftrag hat nur die Rechte, die er braucht. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const ordner = new URL("../.github/workflows/", import.meta.url);
/* Kommentare weg, sonst zählte ein Wort darin mit. */
const lesen = (name) => readFileSync(new URL(name, ordner), "utf8").split(/\r?\n/).filter((z) => !/^\s*#/.test(z)).join("\n");

test("jeder Ablauf nennt oben seine Rechte, und keines davon schreibt", () => {
  for (const name of readdirSync(ordner)) {
    const oben = lesen(name).split(/^jobs:/m)[0];
    assert.match(oben, /^permissions:/m, name);
    assert.doesNotMatch(oben, /:\s*write/, name);
  }
});

test("veröffentlichen darf nur der Auftrag, der veröffentlicht", () => {
  const [bauen, hinaus] = lesen("veroeffentlichen.yml").split(/^ {2}veroeffentlichen:/m);
  assert.doesNotMatch(bauen, /:\s*write/);
  assert.match(hinaus, /permissions:\n\s+pages: write\n\s+id-token: write/);
  assert.match(hinaus, /needs: bauen/);
});
