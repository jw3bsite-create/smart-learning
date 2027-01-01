/* Die Abläufe auf GitHub: Jeder Auftrag hat nur die Rechte, die er braucht. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { teilen, teilLesen } from "../test-oberflaeche/teile.mjs";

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

test("veröffentlichen dürfen nur die zwei Aufträge, die veröffentlichen, und nur Geprüftes", () => {
  const [davor, pages, firebase] = lesen("veroeffentlichen.yml").split(/^ {2}(?:veroeffentlichen|firebase):/m);
  assert.doesNotMatch(davor, /:\s*write|secrets\./);
  assert.match(pages, /permissions:\n\s+pages: write\n\s+id-token: write/);
  assert.doesNotMatch(pages, /\bif:|secrets\./, "sonst ginge auch Durchgefallenes hinaus");
  /* Eine Bedingung ohne always() oder failure() verlangt weiter, dass alles davor bestanden hat. */
  assert.deepEqual(firebase.match(/\bif:.*/g), ["if: github.ref == 'refs/heads/main'"]);
  assert.doesNotMatch(firebase, /:\s*write|npm (ci|install)|npx/, "neben dem Schlüssel läuft kein fremdes Paket");
  for (const hinaus of [pages, firebase]) assert.match(hinaus, /needs: \[bauen, pruefen, klicktest\]/);
  assert.match(firebase, /name: github-pages\n/, "derselbe Bau, den der Klicktest hatte");
});

test("die Teile des Klicktests ergeben zusammen jeden Bereich genau einmal", () => {
  const alle = readdirSync(new URL("../test-oberflaeche/wege/", import.meta.url)).filter((d) => d.endsWith(".mjs")).map((d) => d.slice(0, -4));
  const angaben = JSON.parse(/teil: (\[.*\])/.exec(lesen("veroeffentlichen.yml"))[1]);
  assert.equal(angaben.length, Number(angaben[0].split("/")[1]), "ein Teil fehlt im Ablauf");
  assert.deepEqual(angaben.flatMap((a) => teilLesen(a, alle)).sort(), [...alle].sort());
  assert.deepEqual(teilen([...alle, "neu"], 4).flat().sort(), [...alle, "neu"].sort(), "auch ein unbekannter Bereich kommt dran");
  for (const falsch of ["0/4", "5/4", "", undefined, "x"]) assert.throws(() => teilLesen(falsch, alle));
});
